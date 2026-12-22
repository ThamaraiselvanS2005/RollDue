import React from "react";
import full from "./brand/horizontal.webp";
import night from "./brand/horizontal-dark.webp";
import symbol from "./brand/symbol.webp";
import symbolNight from "./brand/symbol-dark.webp";
export function Logo({ dark = false, compact = false, symbolOnly = false }) {
  if (symbolOnly)
    return (
      <img
        width="56"
        height="56"
        alt="RollDue"
        src={dark ? symbolNight : symbol}
      />
    );
  return (
    <picture className="official">
      {compact && (
        <source
          media="(max-width:359px), (min-width:821px) and (max-width:949px)"
          srcSet={dark ? symbolNight : symbol}
        />
      )}
      <img
        src={dark ? night : full}
        alt="RollDue — Before We Leave"
        width="1802"
        height="625"
        fetchPriority="high"
      />
    </picture>
  );
}
export function tone(message) {
  if (
    /cannot|invalid|unavailable|failed|could not|unable|not enough|couldn.t|denied|error|too large/i.test(
      message,
    )
  )
    return "error";
  if (
    /confirmed|restored|saved|success|verified|ready for offline|cleared|completed|granted/i.test(
      message,
    )
  )
    return "success";
  return "";
}
