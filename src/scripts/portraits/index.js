import { classicPixel } from "./classic-pixel.js";
import { neonHoodie } from "./neon-hoodie.js";

// The portraits a visitor can choose between, in the order About offers them; the first is the default.
export const portraits = [neonHoodie, classicPixel];
// The shared logical grid every portrait sits on, and the frame it is drawn in.
export const SIDE = 52,
  FRAME = 694;
const KEY = "portfolio.portrait";
const KEYS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export const portraitById = (id) => portraits.find((portrait) => portrait.id === id) ?? portraits[0];

// The visitor's choice, kept across pages and visits; storage that is unavailable falls back to the default.
export function chosenPortrait() {
  try {
    return portraitById(globalThis.localStorage?.getItem(KEY));
  } catch {
    return portraits[0];
  }
}
export function choosePortrait(id) {
  try {
    globalThis.localStorage?.setItem(KEY, portraitById(id).id);
  } catch {
    /* The choice still applies to this page. */
  }
  return portraitById(id);
}

// Each occupied logical pixel: its grid row and column, and its colour.
export function portraitPixels(portrait) {
  const pixels = [];
  portrait.grid.forEach((line, j) => {
    for (let i = 0; i < line.length; i++)
      if (line[i] !== ".") pixels.push({ row: portrait.top + j, col: portrait.left + i, color: portrait.swatches[KEYS.indexOf(line[i])] });
  });
  return pixels;
}
// The SIDE x SIDE occupancy mask: "#" where the portrait has a pixel.
export function portraitMask(portrait) {
  const rows = Array.from({ length: SIDE }, () => Array(SIDE).fill("."));
  for (const { row, col } of portraitPixels(portrait)) rows[row][col] = "#";
  return rows.map((row) => row.join(""));
}
