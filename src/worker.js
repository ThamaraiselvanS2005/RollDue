import { processImage } from "./process";
let known = new Set();
self.onmessage = async ({ data }) => {
  if (data.known) {
    known = new Set(data.known);
    return;
  }
  try {
    self.postMessage(await processImage(data, known));
  } catch {
    self.postMessage(null);
  }
};
