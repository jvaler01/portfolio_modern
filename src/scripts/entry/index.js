import { createMotion } from "../motion.ts";
import { arrivalPoints } from "../transit/handoff.js";
import { galaxyArrival, landingIn, POSES } from "../transit/crossing.js";
import { createGalaxy, frames } from "./galaxy.js";

const field = document.querySelector('[data-scene="entry"]');
if (field) {
  const crossing = galaxyArrival();
  const renderer = createGalaxy(field.querySelector("canvas"), {
    frame: frames.entry,
    rest: POSES["/"],
    assembled: !!arrivalPoints(),
    arrival: crossing && landingIn(field, crossing),
  });
  if (renderer) {
    const motion = createMotion(field, {
      pauseButton: document.querySelector("[data-scene-pause]"),
      fps: 60,
      ...renderer,
    });
    if (motion.paused) renderer.draw(0, true);
  }
}
