import { createMotion } from "../motion.ts";
import { createGalaxy } from "./galaxy.js";
import { bindGate } from "./navigation.js";

const field = document.querySelector('[data-scene="entry"]');
if (field) {
  const renderer = createGalaxy(field.querySelector("canvas"), field);
  if (renderer) {
    const pauseButton = document.querySelector("[data-scene-pause]");
    let finish;
    const motion = createMotion(field, {
      pauseButton,
      resize: renderer.resize,
      draw(dt, reduced) {
        renderer.draw(dt, reduced);
        if (reduced) finish?.();
      },
    });
    if (motion.paused) renderer.draw(0, true);
    finish = bindGate(field.querySelector(".gate"), field, () => motion.reduced || motion.paused);
    pauseButton?.addEventListener("click", () => {
      if (motion.paused) finish();
    });
  }
}
