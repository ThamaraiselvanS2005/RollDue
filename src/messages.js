// English is the fallback. Only expose locales after review of all strings.
const en = {
  demo: "Try a demo event",
  reset: "Reset demo",
  exit: "Exit demo",
  guide:
    "Ravi leaves soon. Try Check Before Leaving, then open Memories to see which copies are still with friends.",
};
const catalogs = { en };
export function translate(key, locale = "en") {
  return catalogs[locale]?.[key] ?? en[key] ?? key;
}
