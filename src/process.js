import exifr from "exifr";
export async function digest(file) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", await file.arrayBuffer()),
    ),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
}
export async function resize(file, size = 1280) {
  let image = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    let scale = Math.min(1, size / Math.max(image.width, image.height)),
      c = new OffscreenCanvas(
        Math.max(1, Math.round(image.width * scale)),
        Math.max(1, Math.round(image.height * scale)),
      );
    let ctx = c.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(image, 0, 0, c.width, c.height);
    return await c.convertToBlob({ type: "image/jpeg", quality: 0.88 });
  } finally {
    image.close();
  }
}
function scaled(image, max) {
  const scale = Math.min(1, max / Math.max(image.width, image.height)),
    canvas = new OffscreenCanvas(
      Math.max(1, Math.round(image.width * scale)),
      Math.max(1, Math.round(image.height * scale)),
    );
  let c = canvas.getContext("2d");
  c.fillStyle = "white";
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}
function features(image) {
  const n = 144,
    c = new OffscreenCanvas(n, n).getContext("2d");
  c.imageSmoothingQuality = "high";
  c.drawImage(image, 0, 0, n, n);
  const pix = c.getImageData(0, 0, n, n).data,
    g = new Uint8Array(n * n);
  let dark = 0,
    bright = 0,
    total = 0,
    energy = 0,
    gradient = 0;
  for (let i = 0; i < g.length; i++) {
    let v = (g[i] =
      (77 * pix[4 * i] + 150 * pix[4 * i + 1] + 29 * pix[4 * i + 2]) >> 8);
    dark += v < 12;
    bright += v > 244;
    total += v;
  }
  for (let i = n + 1; i < g.length - n - 1; i++)
    if (i % n && i % n !== n - 1) {
      let d = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - n] - g[i + n];
      energy += Math.min(9000, d * d);
      gradient += Math.abs(g[i + 1] - g[i - 1]) + Math.abs(g[i + n] - g[i - n]);
    }
  const grid = (cols, rows) => {
    let values = Array(cols * rows).fill(0);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++)
        values[
          Math.floor((y * rows) / n) * cols + Math.floor((x * cols) / n)
        ] += g[y * n + x];
    return values.map((v) => Math.round((v * cols * rows) / g.length));
  };
  let v = grid(9, 8),
    hash = "";
  for (let i = 0; i < v.length; i++)
    if (i % 9 !== 8) hash += Number(v[i] > v[i + 1] + 2);
  let detail = Math.sqrt(energy / g.length),
    contrast = gradient / g.length,
    light = total / g.length,
    clipped = (bright + dark) / g.length;
  return {
    hash,
    color: grid(4, 4),
    signature: grid(12, 12),
    light,
    score:
      detail * 0.7 + contrast * 0.3 - 14 * clipped - Math.abs(light - 128) / 24,
    quality: [
      bright > g.length * 0.17
        ? "Bright areas may lose detail"
        : dark > g.length * 0.22
          ? "Deep shadows may hide detail"
          : "",
      detail < 5 ? "Low detail · check focus" : "",
    ]
      .filter(Boolean)
      .join(" · "),
  };
}
export async function processImage(file, known) {
  if (file.size > 100 * 1024 ** 2 || file.type.includes("svg"))
    throw Error("Unsupported image or over 100 MB");
  let id = await digest(file);
  if (known?.has(id)) return { id, duplicate: true };
  const meta = exifr.parse(file, ["DateTimeOriginal"]).catch(() => null);
  const image = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  let large;
  const width = image.width,
    height = image.height;
  try {
    large = scaled(image, 1280);
  } finally {
    image.close();
  }
  let small = scaled(large, 320),
    details = features(small);
  const jpeg = (canvas, quality) =>
    canvas.convertToBlob({ type: "image/jpeg", quality });
  let [preview, thumb, info] = await Promise.all([
    jpeg(large, 0.88),
    jpeg(small, 0.79),
    meta,
  ]);
  known?.add(id);
  return {
    id,
    preview,
    thumb,
    ...details,
    width,
    height,
    name: file.name,
    captured: info?.DateTimeOriginal?.toISOString?.(),
    tags: [],
    sources: [],
    added: Date.now(),
  };
}
