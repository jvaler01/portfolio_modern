import { seeded } from "./random.js";
import { chosenPortrait, FRAME, portraitPixels, SIDE } from "../portraits/index.js";
// Every bust is 574 frame pixels tall and drawn 0.755 times the menu's radius tall.
export const sourceScale = 0.755 / 574,
  cell = (FRAME / SIDE) * sourceScale;

// The chosen portrait's logical pixels, in the menu's radius units around the bust's centre, each with where it sets
// off from and when, for the menu's formation.
export function cellsFor(portrait) {
  const rng = seeded(2901777890),
    unit = FRAME / SIDE,
    cx = portrait.box.x + portrait.box.w / 2,
    cy = portrait.box.y + portrait.box.h / 2;
  return portraitPixels(portrait).map(({ row, col, color }) => {
    const sign = rng() < 0.5 ? -1 : 1,
      ox = sign * (0.52 + rng() * 0.72),
      oy = (rng() - 0.5) * 0.24 + 0.11;
    return {
      x: ((col + 0.5) * unit - cx) * sourceScale,
      y: ((row + 0.5) * unit - cy) * sourceScale,
      color,
      ox,
      oy,
      start: 0.14 + 0.73 * (1 - (row - portrait.top) / 42) + 0.47 * rng(),
      span: 0.65 + 0.52 * rng(),
      seed: rng(),
    };
  });
}
// A live binding: whoever reads cells always gets the portrait in use.
export let cells = cellsFor(chosenPortrait());
export function useCells(portrait) {
  cells = cellsFor(portrait);
  return cells;
}
