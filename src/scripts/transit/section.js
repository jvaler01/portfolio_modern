import { createMotion } from "../motion.ts";
import { createGalaxy, frames } from "../entry/galaxy.js";
import { arrivalPoints } from "./handoff.js";
import { galaxyArrival, landingIn, liveScenes, paintCarriers, POSES } from "./crossing.js";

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

// Stands in for a scene whose artwork is still loading, so the ground and the crossing never wait on it: the stars
// it receives stay lit exactly where they crossed, and everything it was told is replayed on the real scene.
export function deferredScene(canvas, ctx) {
  let real = null,
    sized = null,
    stars = null,
    settled = false;
  return {
    resize(...args) {
      sized = args;
      if (real) return real.resize(...args);
      const [, , ratio, spot] = args;
      canvas.width = Math.round(spot.w * ratio);
      canvas.height = Math.round(spot.h * ratio);
    },
    draw(dt, still) {
      if (real) return real.draw(dt, still);
      if (still) settled = true;
      if (!stars || !sized) return;
      const [, , ratio, spot] = sized,
        box = canvas.getBoundingClientRect();
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, spot.w, spot.h);
      // Additive, as every star the cover and the menu paint: on a clear canvas it looks the same, and it reuses
      // the GPU pipeline they already compiled instead of stalling a first visit on a new one.
      ctx.globalCompositeOperation = "lighter";
      paintCarriers(ctx, stars.map(([x, y, ink]) => [x - box.left, y - box.top, ink]));
      ctx.globalCompositeOperation = "source-over";
    },
    arrive(points) {
      if (real) real.arrive(points);
      else stars = points;
    },
    carriers() {
      return real ? real.carriers() : stars;
    },
    attach(scene) {
      real = scene;
      if (sized) scene.resize(...sized);
      if (stars) scene.arrive(stars);
      if (settled) scene.draw(0, true);
    },
    get waiting() {
      return !!stars && !real;
    },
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
  // The scene canvas spans the page's usable width, which changes when a vertical scrollbar comes or goes even though
  // neither the field nor the window resizes. Refit whenever the canvas's place changes, and only then: a resize
  // clears the canvas.
  let placed = "";
  const fieldSize = () => {
    const box = field.getBoundingClientRect();
    return [Math.round(box.width), Math.round(box.height)];
  };
  function place(width, height) {
    const spot = frame(),
      key = [spot.x, spot.y, spot.w, spot.h, width, height, ratio].join();
    if (key === placed) return false;
    placed = key;
    scene.resize(width, height, ratio, spot);
    fit(ratio);
    return true;
  }
  motion = createMotion(field, {
    pauseButton,
    fps: 60,
    resize(width, height, pixelRatio) {
      ratio = pixelRatio;
      place(width, height);
    },
    draw(dt, still) {
      ground?.draw(dt, still);
      scene.draw(dt, still);
    },
  });
  const refit = () => {
    if (place(...fieldSize())) motion.render();
    // The sky spans the viewport, which can change without the scene's field changing size.
    fit(ratio);
  };
  addEventListener("resize", refit);
  new ResizeObserver(refit).observe(document.documentElement);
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
