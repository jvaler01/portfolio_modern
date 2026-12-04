import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { createGalaxy, frames, poseOf } from "../src/scripts/entry/galaxy.js";
import { consumeGalaxy, consumeHandoff, GALAXY_KEY, isGalaxyCrossing, saveGalaxy } from "../src/scripts/transit/handoff.js";
import { arrivalBlend, arrivalPose, exitPose, landing, liveGalaxies, POSES, REACH, seal } from "../src/scripts/transit/crossing.js";

const entry = "https://portfolio.test/", home = "https://portfolio.test/home";

// A 2D context that records every call that reaches the screen, with the paint state it used.
function recorder() {
  const raw = {ops: [], fillStyle: "", strokeStyle: "", globalAlpha: 1, lineWidth: 1, globalCompositeOperation: "",
    createLinearGradient: () => ({addColorStop() {}}), createRadialGradient: () => ({addColorStop() {}})};
  return new Proxy(raw, {get(o, k) {
    if (k in o) return o[k];
    const paint = {fillRect: "fillStyle", stroke: "strokeStyle"}[k];
    return (...args) => { o.ops.push([k, paint ? o[paint] : "", o.globalAlpha, ...args.filter(a => typeof a !== "object")]); };
  }});
}
// Every offscreen canvas the renderer creates (sprites, then its haze layer last) keeps its recorder here.
const made = [];
function withDocument(run) {
  const original = globalThis.document;
  try {
    globalThis.document = {createElement: () => { const ctx = recorder(); made.push(ctx); return {getContext: () => ctx}; }};
    return run();
  } finally { if (original === undefined) delete globalThis.document; else globalThis.document = original; }
}
function galaxy(w, h, options) {
  const ctx = recorder(), canvas = {getContext: () => ctx};
  const renderer = createGalaxy(canvas, options), haze = made.at(-1);
  renderer.resize(w, h, 1);
  return {renderer, ctx, haze, live: liveGalaxies.get(canvas)};
}
const round = ops => ops.map(op => op.map(v => typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v));
function storage() {
  const store = new Map();
  return {setItem: (k, v) => store.set(k, v), getItem: k => store.get(k) ?? null, removeItem: k => store.delete(k), store};
}

test("the pose runs from the cover's inclined, bright disk to the menu's face-on, dim ground with exact ends", () => {
  const cover = poseOf(0), menu = poseOf(1), half = poseOf(.5);
  expect(cover.lean).toBe(.58);
  expect(cover.light).toBe(1);
  expect(menu.lean).toBe(.93);
  expect(menu.light).toBeLessThan(.5);
  for (const key of Object.keys(cover)) {
    expect(Math.min(cover[key], menu[key]) <= half[key] && half[key] <= Math.max(cover[key], menu[key])).toBe(true);
  }
  expect(poseOf(-1)).toEqual(cover);
  // Pose 2 is Experience's ground: the same face-on disk, dimmer still so the dish leads.
  const far = poseOf(2), between = poseOf(1.5);
  expect(far.lean).toBe(menu.lean);
  expect(far.light).toBeLessThan(menu.light);
  expect(far.glow).toBeLessThan(menu.glow);
  for (const key of Object.keys(menu)) {
    expect(Math.min(menu[key], far[key]) <= between[key] && between[key] <= Math.max(menu[key], far[key])).toBe(true);
  }
  expect(poseOf(3)).toEqual(far);
  expect(POSES["/experience"]).toBe(2);
  // Every section rests on the same dim ground; only its frame differs.
  expect(POSES["/technologies"]).toBe(2);
  expect(POSES["/about"]).toBe(2);
});

test("the leaving page covers its share of the pose and the arriving page finishes it, in both directions", () => {
  const [cover, menu] = [POSES["/"], POSES["/home"]];
  expect([cover, menu]).toEqual([0, 1]);
  expect(exitPose(cover, menu, 0)).toBe(0);
  expect(exitPose(cover, menu, 1)).toBe(REACH);
  expect(arrivalPose(REACH, menu, 0)).toBe(REACH);
  expect(arrivalPose(REACH, menu, 1)).toBe(1);
  expect(exitPose(menu, cover, 0)).toBe(1);
  expect(exitPose(menu, cover, 1)).toBe(1 - REACH);
  expect(arrivalPose(1 - REACH, cover, 1)).toBe(0);
  expect([arrivalBlend(0), arrivalBlend(1)]).toEqual([0, 1]);
  // The exit accelerates into the seam and the arrival leaves it at the same pace.
  const exitPace = (exitPose(cover, menu, 1) - exitPose(cover, menu, .999)) / (.001 * .3);
  const arrivalPace = (arrivalPose(REACH, menu, .001) - REACH) / (.001 * .85);
  expect(Math.abs(exitPace - arrivalPace) / exitPace).toBeLessThan(.05);
  for (let p = .1; p <= 1; p += .1) {
    expect(exitPose(cover, menu, p)).toBeGreaterThan(exitPose(cover, menu, p - .1));
    expect(arrivalPose(1 - REACH, cover, p)).toBeLessThan(arrivalPose(1 - REACH, cover, p - .1));
  }
});

test("only a click between the cover and the menu carries a fresh, well-formed galaxy packet, once", () => {
  const packet = {pose: REACH, time: 12.5, formed: 2.3, frame: {x: 0, y: 0, w: 1, h: .87, cx: .5, cy: .43, R: .48}};
  const experience = entry + "experience";
  expect(isGalaxyCrossing(entry, home)).toBe(true);
  expect(isGalaxyCrossing(home, entry)).toBe(true);
  // The galaxy is also Experience's ground, so the menu hands it over there and back.
  expect(isGalaxyCrossing(home, experience)).toBe(true);
  expect(isGalaxyCrossing(experience, home)).toBe(true);
  expect(isGalaxyCrossing(home, entry + "technologies")).toBe(true);
  expect(isGalaxyCrossing(entry + "technologies", home)).toBe(true);
  // About rests on the same ground: its portrait is built from the menu's stars and gives them back.
  expect(isGalaxyCrossing(home, entry + "about")).toBe(true);
  expect(isGalaxyCrossing(entry + "about", home)).toBe(true);
  for (const [from, to] of [[entry, entry + "about"], [entry, experience], [entry, entry + "technologies"], [entry, entry],
    [entry, home + "#x"], [entry, "https://elsewhere.test/home"]])
    expect(isGalaxyCrossing(from, to)).toBe(false);
  const s = storage();
  expect(saveGalaxy(s, entry, home, packet, 1000)).toBe(true);
  // The particle orbit slot is untouched by a galaxy crossing.
  expect(consumeHandoff(s, entry, home, "navigate", 1001)).toBeNull();
  expect(consumeGalaxy(s, entry, home, "navigate", 1001)).toEqual(packet);
  expect(consumeGalaxy(s, entry, home, "navigate", 1001)).toBeNull();
  for (const args of [[entry, home, "reload", 1001], [entry, home, "back_forward", 1001], [home, entry, "navigate", 1001],
    [entry, entry + "about", "navigate", 1001], [entry, home, "navigate", 9000], [entry, home, "navigate", 999]]) {
    const t = storage();
    saveGalaxy(t, entry, home, packet, 1000);
    expect(consumeGalaxy(t, ...args)).toBeNull();
    expect(t.store.has(GALAXY_KEY)).toBe(false);
  }
  const toward = {...packet, pose: 1.35};
  const u = storage();
  expect(saveGalaxy(u, home, experience, toward, 1000)).toBe(true);
  expect(consumeGalaxy(u, home, experience, "navigate", 1001)).toEqual(toward);
  for (const type of ["reload", "back_forward"]) {
    const v = storage();
    saveGalaxy(v, home, experience, toward, 1000);
    expect(consumeGalaxy(v, home, experience, type, 1001)).toBeNull();
  }
  for (const broken of [{...packet, pose: 2.2}, {...packet, pose: -.1}, {...packet, time: NaN}, {...packet, frame: {...packet.frame, R: 0}},
    {...packet, frame: undefined}, {...packet, formed: -1}]) {
    const t = storage();
    saveGalaxy(t, entry, home, broken, 1000);
    expect(consumeGalaxy(t, entry, home, "navigate", 1001)).toBeNull();
  }
});

test("a frame sealed in one document lands on the same viewport pixels in another", () => {
  const frame = {x: 0, y: 0, w: 1200, h: 700, cx: 600, cy: 343, R: 576};
  const sealed = seal(frame, {left: 0, top: 30}, 1200, 800);
  const landed = landing({pose: REACH, time: 1, formed: 2.3, frame: sealed}, {left: 0, top: 0}, 1200, 800).anchor;
  for (const [k, v] of Object.entries({x: 0, y: 30, w: 1200, h: 700, cx: 600, cy: 373, R: 576})) expect(landed[k]).toBeCloseTo(v, 9);
});

test("the arriving page's first frame is the leaving page's last frame, both ways, on desktop and mobile", () => withDocument(() => {
  for (const [w, h] of [[1200, 700], [390, 640]]) for (const [from, to, rest, other] of [["/", "/home", frames.entry, frames.menu], ["/home", "/", frames.menu, frames.entry]]) {
    const box = {left: 0, top: 0};
    const leaving = galaxy(w, h, {frame: rest, rest: POSES[from], assembled: true});
    leaving.renderer.draw(1.7, false);
    // The crossing freezes the clock, then lifts the disk part-way toward the next pose.
    leaving.live.hold();
    const s = storage();
    expect(saveGalaxy(s, entry, home, {pose: exitPose(POSES[from], POSES[to], 1), time: leaving.live.time,
      formed: leaving.live.formed, frame: seal(leaving.live.frame(), box, w, h + 100)}, 1)).toBe(true);
    for (let p = 0; p <= 1; p += .25) leaving.live.steer(exitPose(POSES[from], POSES[to], p));
    leaving.ctx.ops.length = leaving.haze.ops.length = 0;
    leaving.renderer.draw(.2, false);
    const last = round(leaving.ctx.ops), lastHaze = round(leaving.haze.ops);
    const arriving = galaxy(w, h, {frame: other, rest: POSES[to], arrival: landing(consumeGalaxy(s, entry, home, "navigate", 2), box, w, h + 100)});
    arriving.renderer.draw(0, false);
    const first = round(arriving.ctx.ops), firstHaze = round(arriving.haze.ops);
    expect(first.length).toBeGreaterThan(1000);
    expect(first).toEqual(last);
    // The soft layer (night, glow, gas, dust lanes) is repainted for the crossing pose and matches too.
    expect(firstHaze.length).toBeGreaterThan(100);
    expect(firstHaze).toEqual(lastHaze);
    // The ground is the cover's own night, never a lighter wash.
    expect(firstHaze.find(op => op[0] === "fillRect")).toEqual(["fillRect", "#080d18", 1, 0, 0, w, h]);
  }
}));

test("settling snaps to the page's own pose at once, even while the clock is stopped", () => withDocument(() => {
  const crossing = galaxy(1200, 700, {frame: frames.menu, rest: 1, assembled: true});
  const resting = galaxy(1200, 700, {frame: frames.menu, rest: 1, assembled: true});
  crossing.live.hold();
  crossing.live.steer(.4);
  crossing.renderer.draw(.1, false);
  crossing.ctx.ops.length = 0;
  crossing.live.settle();
  resting.renderer.draw(0, false);
  expect(round(crossing.ctx.ops)).toEqual(round(resting.ctx.ops));
}));

function prime({type = "navigate", referrer = entry, href = home, reduced = false, paused = false, age = 10, packet = true} = {}) {
  const boot = readFileSync(new URL("../src/scripts/transit/prime-galaxy.js", import.meta.url), "utf8");
  const dataset = {}, now = 50000;
  let expire;
  const raw = packet && JSON.stringify({from: entry, to: home, at: now - age, galaxy: {}});
  runInNewContext(boot, {
    document: {documentElement: {dataset, hasAttribute: k => k === "data-galaxy-primed" && "galaxyPrimed" in dataset},
      referrer, currentScript: {dataset: {key: GALAXY_KEY}}},
    performance: {getEntriesByType: () => [{type}]}, location: {href}, Date: {now: () => now}, URL,
    sessionStorage: {getItem: k => k === GALAXY_KEY ? raw : paused ? "1" : null},
    matchMedia: () => ({matches: reduced}), setTimeout: fn => { expire = fn; },
  });
  return {dataset, expire};
}

test("before any module loads, a fresh crossing hides the page's chrome until the galaxy takes over", () => {
  const primed = prime();
  expect(primed.dataset).toEqual({transitShape: "galaxy", transit: "hold", galaxyPrimed: ""});
  // A stalled module still leaves the ordinary page.
  primed.expire();
  expect(primed.dataset).toEqual({});
  for (const options of [{type: "reload"}, {type: "back_forward"}, {reduced: true}, {paused: true}, {age: 7000},
    {packet: false}, {referrer: ""}, {referrer: entry + "about"}, {href: entry}])
    expect(prime(options).dataset).toEqual({});
});

test("declining a page-swap view transition handles its rejected ready promise", async () => {
  const { declineTransition } = await import("../src/scripts/transit/crossing.js");
  const unhandled = [];
  const count = reason => unhandled.push(reason);
  process.on("unhandledRejection", count);
  try {
    let skipped = false, reject;
    const ready = new Promise((_, no) => { reject = no; });
    declineTransition({ ready, skipTransition() { skipped = true; reject(new Error("AbortError: Transition was skipped")); } });
    declineTransition(null);
    await new Promise(r => setTimeout(r, 10));
    expect(skipped).toBe(true);
    expect(unhandled).toEqual([]);
  } finally { process.off("unhandledRejection", count); }
});
