import { createMotion } from "../motion.ts";
import { arrivalPoints } from "../transit/handoff.js";
import { initialMenuTime, MENU_END } from "./arrival.js";
import { createTide } from "./tide.js";

const field = document.querySelector('[data-scene="menu"]');
if (field) {
  const navigationType = performance.getEntriesByType("navigation")[0]?.type;
  const time = arrivalPoints() ? MENU_END : initialMenuTime(document.referrer, location.origin, navigationType);
  const renderer = createTide(field, time);
  if (renderer) {
    const motion = createMotion(field, {
      pauseButton: document.querySelector("[data-scene-pause]"),
      ...renderer,
    });
    if (motion.paused) renderer.draw(0, true);
  }
}
