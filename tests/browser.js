import { chromium } from "playwright";
export const launch = () =>
  chromium.launch({
    executablePath: process.env.CHROME || undefined,
    ...(process.env.TEST_PROXY
      ? {
          proxy: {
            server: process.env.TEST_PROXY,
            bypass: "127.0.0.1,localhost",
          },
        }
      : {}),
    args: [
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
      "--enable-precise-memory-info",
    ],
  });
