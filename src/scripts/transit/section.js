import { createMotion } from "../motion.ts";
import { createGalaxy, frames } from "../entry/galaxy.js";
import { arrivalPoints } from "./handoff.js";
import { galaxyArrival, landingIn, liveScenes, POSES } from "./crossing.js";

// Keeps a section's shared sky painted. Resizing a canvas clears it, and the sky runs on the scene's clock, which
// stops while the scene is scrolled out of view: so resize only on a real change, and repaint right after.
export function fitGround(ground, sky, still) {
  let last = "";
  return (ratio) => {
    if (!ground || !sky) return;
    const width = sky.clientWidth,
      height = sky.clientHeight,
      key = width + "x" + height + "@" + ratio;
    if (key === last) return;
    last = key;
    ground.resize(width, height, ratio);
    ground.draw(0, still());
  };
}

/**
 * Mounts a section's scene (Experience's dish, Technologies' chip) on the shared galaxy.
 * - The galaxy, found by `canvas[data-galaxy]`, is the page's ground in the section's frame, on the scene's clock
 *   so one pause stops both.
 * - The scene's canvas spans the first screen around its field, so crossing stars stay visible wherever they are.
 * - Arriving through the galaxy crossing, the menu's own stars build the scene; any other arrival shows it settled.
 * - Leaving, the scene's own stars are offered to the transit through `liveScenes`.
 * The scene implements resize(width, height, ratio, frame), draw(dt, still), arrive(points) and carriers().
 */
export function mountSection({ page, field, canvas, scene, pauseButton }) {
  const sky = document.querySelector("canvas[data-galaxy]");
  const crossing = galaxyArrival();
  const ground =
    sky &&
    createGalaxy(sky, {
      frame: frames[page],
      rest: POSES["/" + page],
      assembled: true,
      arrival: crossing && landingIn(sky, crossing),
    });
  let ratio = 1,
    motion;
  const fit = fitGround(ground, sky, () => !!motion && (motion.paused || motion.reduced));
  function frame() {
    const box = field.getBoundingClientRect();
    const x = -box.left,
      y = -(box.top + scrollY),
      w = document.documentElement.clientWidth,
      h = innerHeight;
    Object.assign(canvas.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
    return { x, y, w, h };
  }
  motion = createMotion(field, {
    pauseButton,
    fps: 60,
    resize(width, height, pixelRatio) {
      ratio = pixelRatio;
      scene.resize(width, height, pixelRatio, frame());
      fit(ratio);
    },
    draw(dt, still) {
      ground?.draw(dt, still);
      scene.draw(dt, still);
    },
  });
  // The sky spans the viewport, which can change without the scene's field changing size.
  addEventListener("resize", () => {
    scene.resize(field.clientWidth, field.clientHeight, ratio, frame());
    fit(ratio);
    motion.render();
  });
  const stars = arrivalPoints();
  if (crossing && stars) {
    scene.arrive(stars.map(([x, y, ink]) => [x * innerWidth, y * innerHeight, ink]));
    motion.render();
  } else if (motion.paused || stars) {
    ground?.draw(0, true);
    scene.draw(0, true);
  }
  liveScenes.set(field, { carriers: () => scene.carriers() });
  return motion;
}
