import * as ort from "onnxruntime-web/wasm";
import wasm from "../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url";
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = { wasm: new URL(wasm, location.href).href };
ort.env.logLevel = "error";
let detector, encoder;
export async function reference(imageFile) {
  let { faces, image } = await detect(imageFile);
  if (
    faces.length !== 1 ||
    Math.min(faces[0].w, faces[0].h) < 75 ||
    faces[0].score < 0.9
  )
    throw Error("profile");
  let box = faces[0],
    data = image.getContext("2d").getImageData(box.x, box.y, box.w, box.h).data,
    luma = 0;
  for (let i = 0; i < data.length; i += 4)
    luma += data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
  if ((luma * 4) / data.length < 25 || (luma * 4) / data.length > 235)
    throw Error("profile");
  return embed(image, box);
}

const session = (file) =>
  ort.InferenceSession.create(file, { executionProviders: ["wasm"] });
export async function load(file) {
  if (!detector && import.meta.env.MODE === "portable") {
    const compressed = Uint8Array.from(atob("__MODEL_BINARY__"), (v) =>
      v.charCodeAt(0),
    );
    ort.env.wasm.wasmBinary = await new Response(
      new Blob([compressed])
        .stream()
        .pipeThrough(new DecompressionStream("gzip")),
    ).arrayBuffer();
    detector = await session(
      await (await fetch("__DETECTOR_URI__")).arrayBuffer(),
    );
  }
  detector ??= await session("./models/face_detection_yunet_2023mar.onnx");
  if (file && !encoder) encoder = await session(await file.arrayBuffer());
}
export async function dispose() {
  await encoder?.release();
  encoder = null;
}
function canvas(n) {
  return new OffscreenCanvas(n, n).getContext("2d", {
    willReadFrequently: true,
  });
}
async function run(model, ctx, n, bgr) {
  let pix = ctx.getImageData(0, 0, n, n).data,
    data = new Float32Array(3 * n * n);
  for (let i = 0; i < n * n; i++)
    for (let j = 0; j < 3; j++)
      data[j * n * n + i] = pix[4 * i + (bgr ? 2 - j : j)];
  return model.run({
    [model.inputNames[0]]: new ort.Tensor("float32", data, [1, 3, n, n]),
  });
}
// YuNet stride grids, followed by intersection-over-union suppression.
export async function detect(file) {
  let img = await createImageBitmap(file),
    n = 640,
    c = canvas(n),
    scale = n / Math.max(img.width, img.height);
  c.drawImage(img, 0, 0, img.width * scale, img.height * scale);
  img.close();
  let out = await run(detector, c, n, true),
    boxes = [];
  for (let stride of [8, 16, 32]) {
    let arr = (k) => out[k + "_" + stride].data,
      cls = arr("cls"),
      obj = arr("obj"),
      b = arr("bbox"),
      k = arr("kps");
    for (let i = 0; i < cls.length; i++) {
      let score = Math.sqrt(cls[i] * obj[i]);
      if (!(score > 0.82)) continue;
      let x = i % (n / stride),
        y = Math.floor(i / (n / stride)),
        w = Math.exp(b[4 * i + 2]) * stride,
        h = Math.exp(b[4 * i + 3]) * stride;
      let points = Array.from(
        k.slice(10 * i, 10 * i + 10),
        (v, j) => (v + (j % 2 ? y : x)) * stride,
      );
      boxes.push({
        x: (x + b[4 * i]) * stride - w / 2,
        y: (y + b[4 * i + 1]) * stride - h / 2,
        w,
        h,
        points,
        score,
      });
    }
  }
  let faces = [];
  for (let a of boxes.sort((a, b) => b.score - a.score)) {
    if (
      !faces.some((b) => {
        let overlap = (k) =>
          Math.max(
            0,
            Math.min(
              a[k] + a[k === "x" ? "w" : "h"],
              b[k] + b[k === "x" ? "w" : "h"],
            ) - Math.max(a[k], b[k]),
          );
        let area = overlap("x") * overlap("y");
        return area / (a.w * a.h + b.w * b.h - area) > 0.3;
      })
    )
      faces.push(a);
  }
  return { faces, image: c.canvas };
}
// Fit a similarity transform from the five detected landmarks to SFace's template.
export async function embed(image, { points: p }) {
  let q = [
    38.2946, 51.6963, 73.5318, 51.5014, 56.0252, 71.7366, 41.5493, 92.3655,
    70.7299, 92.2041,
  ];
  let mean = (arr, j) =>
    arr.filter((_, i) => i % 2 === j).reduce((a, b) => a + b) / 5;
  let x = mean(p, 0),
    y = mean(p, 1),
    u = mean(q, 0),
    v = mean(q, 1),
    a = 0,
    b = 0,
    d = 0;
  for (let i = 0; i < 10; i += 2) {
    let X = p[i] - x,
      Y = p[i + 1] - y,
      U = q[i] - u,
      V = q[i + 1] - v;
    a += X * U + Y * V;
    b += X * V - Y * U;
    d += X * X + Y * Y;
  }
  a /= d;
  b /= d;
  let c = canvas(112);
  c.setTransform(a, b, -b, a, u - a * x + b * y, v - b * x - a * y);
  c.drawImage(image, 0, 0);
  let vector = Object.values(await run(encoder, c, 112, false))[0].data,
    n = Math.hypot(...vector);
  return vector.map((x) => x / n);
}
export async function predict(file, refs) {
  let { faces, image } = await detect(file),
    ids = new Set();
  let ambiguous = 0;
  for (let face of faces) {
    let v = await embed(image, face);
    let best = new Map();
    for (let [id, r] of refs)
      best.set(
        id,
        Math.max(
          best.get(id) ?? -1,
          r.reduce((s, x, i) => s + x * v[i], 0),
        ),
      );
    let list = [...best].sort((a, b) => b[1] - a[1]);
    if (list[0]?.[1] > 0.5 && list[0][1] - (list[1]?.[1] || 0) > 0.08)
      ids.add(list[0][0]);
    else ambiguous++;
  }
  return { faces: faces.length, guesses: [...ids], ambiguous };
}
