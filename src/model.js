import { digest } from "./process";
import { model } from "./storage";
export const source =
  "https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/face_recognition_sface/face_recognition_sface_2021dec.onnx";
export async function install(file, signal) {
  if (
    file.size !== 38696353 ||
    (await digest(file)) !==
      "0ba9fbfa01b5270c96627c4ef784da859931e02f04419c829e83484087c34e79"
  )
    throw Error("This model file could not be verified.");
  signal?.throwIfAborted();
  await model(file, signal);
}
export async function getModel(signal, progress) {
  let res = await fetch(source, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
    cache: "no-store",
    signal,
  });
  if (!res.ok) throw Error("Download unavailable");
  let reader = res.body.getReader(),
    chunks = [],
    bytes = 0;
  while (true) {
    let { done, value } = await reader.read();
    if (done) break;
    if ((bytes += value.byteLength) > 38696353) {
      await reader.cancel();
      throw Error("Invalid file");
    }
    chunks.push(value);
    progress(Math.floor(bytes / 386963.53));
  }
  signal.throwIfAborted();
  await install(new Blob(chunks), signal);
}
