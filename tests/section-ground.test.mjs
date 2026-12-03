import { test, expect } from "bun:test";
import { fitGround } from "../src/scripts/transit/section.js";

// A ground renderer that records what happens to it, like the galaxy's resize (which clears its canvas) and draw.
function recordingGround() {
  const calls = [];
  return { calls, resize: (w, h, r) => calls.push(["resize", w, h, r]), draw: (dt, still) => calls.push(["draw", dt, still]) };
}

test("the shared sky is never left cleared: it resizes only on a real change and is redrawn right after", () => {
  const ground = recordingGround(), sky = { clientWidth: 390, clientHeight: 844 };
  let paused = false;
  const fit = fitGround(ground, sky, () => paused);
  fit(1.5);
  expect(ground.calls).toEqual([["resize", 390, 844, 1.5], ["draw", 0, false]]);
  // A resize event with no change in size (the dish scrolled away, say) must not clear the canvas.
  ground.calls.length = 0;
  fit(1.5);
  expect(ground.calls).toEqual([]);
  // A real change (the mobile URL bar collapsing) resizes and repaints at once, whatever the dish's visibility.
  sky.clientHeight = 900;
  paused = true;
  fit(1.5);
  expect(ground.calls).toEqual([["resize", 390, 900, 1.5], ["draw", 0, true]]);
  ground.calls.length = 0;
  fit(2);
  expect(ground.calls).toEqual([["resize", 390, 900, 2], ["draw", 0, true]]);
  // No ground (the canvas is missing) is a no-op.
  expect(() => fitGround(null, sky, () => false)(1)).not.toThrow();
});

test("a section whose artwork is still loading keeps the crossing stars lit, then hands everything to the scene", async () => {
  const { deferredScene } = await import("../src/scripts/transit/section.js");
  const { COUNT } = await import("../src/scripts/transit/handoff.js");
  const fills = [];
  const ctx = new Proxy({ fillStyle: "", globalAlpha: 1,
    fillRect(x, y, w, h) { fills.push([x + w / 2, y + h / 2, ctx.fillStyle]); } }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => (o[k] = v, true) });
  const canvas = { getBoundingClientRect: () => ({ left: 10, top: -40 }) };
  const pending = deferredScene(canvas, ctx);
  const stars = Array.from({ length: COUNT }, (_, i) => [100 + i, 200 + (i % 50), 0xac95ef]);
  pending.resize(900, 400, 1.5, { x: -60, y: -90, w: 1280, h: 800 });
  // The stand-in sizes the canvas itself, as the scene would, or the stars land in a 300 x 150 default buffer.
  expect([canvas.width, canvas.height]).toEqual([1920, 1200]);
  pending.arrive(stars);
  expect(pending.waiting).toBe(true);
  pending.draw(0, false);
  // Each star stays exactly where it crossed, in the canvas's own pixels.
  expect(fills).toHaveLength(COUNT);
  expect(fills[0]).toEqual([90, 240, "#ac95ef"]);
  // Leaving before the artwork arrives hands back the same stars.
  expect(pending.carriers()).toBe(stars);
  // Settled (paused) and then attached: the scene is sized, receives the stars and settles.
  pending.draw(0, true);
  const calls = [];
  const scene = { resize: (...a) => calls.push(["resize", ...a]), arrive: (p) => calls.push(["arrive", p.length]),
    draw: (dt, still) => calls.push(["draw", dt, still]), carriers: () => "scene" };
  pending.attach(scene);
  expect(calls).toEqual([["resize", 900, 400, 1.5, { x: -60, y: -90, w: 1280, h: 800 }], ["arrive", COUNT], ["draw", 0, true]]);
  expect(pending.waiting).toBe(false);
  expect(pending.carriers()).toBe("scene");
  pending.draw(.016, false);
  expect(calls.at(-1)).toEqual(["draw", .016, false]);
});
