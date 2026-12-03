import { test, expect } from "bun:test";
import { fitGround } from "../src/scripts/experience/ground.js";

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
