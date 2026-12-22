// Portable review build. Keep one source tree, inline worker, vision and WASM assets.
import { build } from "vite";
import fs from "node:fs";
await build({
  mode: "portable",
  base: "./",
  build: {
    outDir: ".portable",
    assetsInlineLimit: 500000,
    rollupOptions: { output: { codeSplitting: false } },
  },
});
