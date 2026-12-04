import { expect, test } from "bun:test";
import { careerStages } from "../src/scripts/experience/records";
import { initialStage } from "../src/scripts/experience/stages";
import { COUNT } from "../src/scripts/transit/handoff.js";

// On a first visit the browser compiles a GPU pipeline the first time it meets a new kind of canvas draw, and that
// stalls the frames right after a crossing. Section scenes therefore draw only kinds the cover and the menu already
// run: additive single-segment strokes and full circles, additive squares, and images under full opacity.
function scene() {
  const state = { globalCompositeOperation: "source-over", globalAlpha: 1, fillStyle: "#000" };
  const found = [];
  let path = [];
  const op = (kind, detail = {}) => found.push({ kind, mode: state.globalCompositeOperation, alpha: state.globalAlpha, ...detail });
  const raw = {
    ...state,
    beginPath() { path = []; },
    moveTo() { path.push("M"); },
    lineTo() { path.push("L"); },
    arc(x, y, r, a0, a1) { path.push(Math.abs(a1 - a0) >= 2 * Math.PI - 1e-9 ? "O" : "A"); },
    ellipse() { path.push("E"); },
    quadraticCurveTo() { path.push("Q"); },
    bezierCurveTo() { path.push("B"); },
    closePath() { path.push("Z"); },
    stroke() { op("stroke", { path: path.join("") }); },
    fill() { op("fill", { path: path.join(""), gradient: typeof raw.fillStyle !== "string" }); },
    fillRect() { op("fillRect", { gradient: typeof raw.fillStyle !== "string" }); },
    drawImage() { op("drawImage"); },
    fillText() { op("fillText"); },
    strokeText() { op("strokeText"); },
    clearRect() {},
    measureText: () => ({ width: 70 }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
  };
  const ctx = new Proxy(raw, {
    get: (o, k) => (k in o ? o[k] : () => {}),
    set: (o, k, v) => ((o[k] = v), k in state && (state[k] = v), true),
  });
  return { ctx, found };
}
// Sprites and labels are painted once on their own small canvases, outside the scene's frames.
function offscreen() {
  const gradient = () => ({ addColorStop() {} });
  return new Proxy({ measureText: () => ({ width: 70 }), createRadialGradient: gradient, createLinearGradient: gradient },
    { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
}
async function withDocument(run) {
  const original = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "document", { configurable: true,
    value: { createElement: () => ({ width: 0, height: 0, getContext: () => offscreen() }) } });
  try { await run(); } finally {
    if (original) Object.defineProperty(globalThis, "document", original);
    else delete globalThis.document;
  }
}
function expectWarmVocabulary(found) {
  expect(found.length).toBeGreaterThan(100);
  const breaking = found.filter(({ kind, mode, alpha, path, gradient }) => {
    // Images under full opacity are the one kind the cover runs in both modes; everything else is additive.
    if (kind === "drawImage") return alpha >= 1 || (mode !== "lighter" && mode !== "source-over");
    if (mode !== "lighter") return true;
    if (kind === "stroke") return path !== "ML" && path !== "O";
    if (kind === "fill") return path !== "O" || gradient;
    if (kind === "fillRect") return gradient;
    return true;
  });
  expect(breaking).toEqual([]);
}

test("the dish draws only kinds of draw the cover and the menu already compiled, at every stage of its life", async () => {
  await withDocument(async () => {
    const { createDish } = await import("../src/scripts/experience/dish.js");
    const { ctx, found } = scene();
    const canvas = { width: 2200, height: 1520, getBoundingClientRect: () => ({ left: 0, top: 0 }) };
    const dish = createDish(canvas, ctx, careerStages.map((s) => s.start), initialStage);
    dish.resize(800, 400, 2, { x: -120, y: -90, w: 1100, h: 760 });
    const stars = Array.from({ length: COUNT }, (_, i) => [300 + (i % 40) * 9, 200 + Math.floor(i / 40) * 7, 0x9b95fa]);
    dish.arrive(stars);
    // Landing, growing in, settled (the lines' cached layer), turning to another beacon, then settled again.
    for (let i = 0; i < 40; i++) dish.draw(0.1, false);
    dish.select(0, false);
    for (let i = 0; i < 12; i++) dish.draw(0.1, false);
    dish.draw(0, true);
    expectWarmVocabulary(found);
  });
});

test("the chip draws only kinds of draw the cover and the menu already compiled; its opaque body arrives as an image", async () => {
  const { readFileSync } = await import("node:fs");
  const { families } = await import("../src/utils/data/technologiesData.ts");
  const original = globalThis.ImageData;
  globalThis.ImageData = class { constructor(data, w, h) { Object.assign(this, { data, width: w, height: h }); } };
  try {
    await withDocument(async () => {
      const { createChip } = await import("../src/scripts/technologies/chip.js");
      const masks = new Uint8Array(readFileSync(new URL("../public/images/scenes/technologies/marks.bin", import.meta.url)));
      const { ctx, found } = scene();
      const canvas = { width: 2200, height: 1520, getBoundingClientRect: () => ({ left: 0, top: 0 }) };
      const chip = createChip(canvas, ctx, families, masks);
      chip.resize(800, 560, 2, { x: -120, y: -90, w: 1100, h: 760 });
      chip.arrive(Array.from({ length: COUNT }, (_, i) => [300 + (i % 40) * 9, 200 + Math.floor(i / 40) * 7, 0x76a2ff]));
      // Landing and forming, settled, switching to another technology, then settled again.
      for (let i = 0; i < 40; i++) chip.draw(0.1, false);
      chip.select(0, 2, false);
      for (let i = 0; i < 12; i++) chip.draw(0.1, false);
      chip.draw(0, true);
      expectWarmVocabulary(found);
      // The decks are laid down as images over the wires they hide, never painted as shapes on this canvas.
      expect(found.some(({ kind, mode }) => kind === "drawImage" && mode === "source-over")).toBe(true);
    });
  } finally {
    if (original === undefined) delete globalThis.ImageData;
    else globalThis.ImageData = original;
  }
});

test("while the chip's atlas loads, the stand-in holds the crossing stars as additive squares", async () => {
  const { deferredScene } = await import("../src/scripts/transit/section.js");
  const { ctx, found } = scene();
  const canvas = { width: 0, height: 0, getBoundingClientRect: () => ({ left: 0, top: 0 }) };
  const pending = deferredScene(canvas, ctx);
  pending.resize(800, 560, 1, { x: 0, y: 0, w: 1100, h: 760 });
  pending.arrive(Array.from({ length: COUNT }, (_, i) => [300 + (i % 40) * 9, 200 + Math.floor(i / 40) * 7, 0x76a2ff]));
  pending.draw(0.016, false);
  expect(found.filter(({ kind }) => kind === "fillRect")).toHaveLength(COUNT);
  expectWarmVocabulary(found);
});
