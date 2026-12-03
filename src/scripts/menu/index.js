import { createMotion } from "../motion.ts";
import { arrivalPoints } from "../transit/handoff.js";
import { galaxyArrival, landingIn, POSES } from "../transit/crossing.js";
import { createGalaxy, frames } from "../entry/galaxy.js";
import { initialMenuTime, MENU_END } from "./arrival.js";
import { createTide } from "./tide.js";

const field = document.querySelector('[data-scene="menu"]');
if (field) {
  const navigationType = performance.getEntriesByType("navigation")[0]?.type;
  const crossing = galaxyArrival();
  const time = arrivalPoints() || crossing ? MENU_END : initialMenuTime(document.referrer, location.origin, navigationType);
  // The ground is the cover's own galaxy, face-on and dimmed; the tide draws the frame above it.
  const layers = [
    createGalaxy(field.querySelector("[data-sky]"), {
      frame: frames.menu,
      rest: POSES["/home"],
      assembled: true,
      arrival: crossing && landingIn(field, crossing),
    }),
    createTide(field, time),
  ].filter(Boolean);
  if (layers.length) {
    const motion = createMotion(field, {
      pauseButton: document.querySelector("[data-scene-pause]"),
      fps: 60,
      resize: (width, height, ratio) => layers.forEach((layer) => layer.resize(width, height, ratio)),
      draw: (dt, still) => layers.forEach((layer) => layer.draw(dt, still)),
    });
    if (motion.paused) layers.forEach((layer) => layer.draw(0, true));
  }
}
