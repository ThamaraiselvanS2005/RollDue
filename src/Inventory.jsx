import React from "react";
import { inventory } from "./summary.js";
export function Inventory({ event }) {
  const s = inventory(event);
  if (!event.requests.length) return null;
  return (
    <p className="inventory">
      {s.waiting} to collect · {s.outside} received outside RollDue ·{" "}
      {s.attached} attached
      {s.removed ? " · " + s.removed + " removed after receipt" : ""}
      <small>
        {s.stored} photos here · {s.originals} originals ·{" "}
        {s.stored - s.originals} preview only
      </small>
    </p>
  );
}
