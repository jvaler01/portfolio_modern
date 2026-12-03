import { createMotion } from "../motion.ts";
import { arrivalPoints } from "../transit/handoff.js";
import { createGalaxy } from "./galaxy.js";

const field = document.querySelector('[data-scene="entry"]');
if (field) {
  const renderer = createGalaxy(field.querySelector("canvas"), !!arrivalPoints());
  if (renderer) {
    const motion = createMotion(field, {
      pauseButton: document.querySelector("[data-scene-pause]"),
      fps: 60,
      ...renderer,
    });
    if (motion.paused) renderer.draw(0, true);
  }
}
