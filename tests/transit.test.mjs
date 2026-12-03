import { test, expect } from "bun:test";
import { bridge, COUNT, saveHandoff, consumeHandoff } from "../src/scripts/transit/handoff.js";
const origin = "https://portfolio.test";
const from = origin + "/home/", to = origin + "/about";
const particles = Array.from({length: COUNT}, (_, i) => [i / COUNT, .4, 0x9bd2ee + i]);

function fixture() {
  let slot;
  return { setItem(_, value) { slot = value; }, getItem: () => slot, removeItem: () => { slot = null; } };
}

test("each round trip shares its own orbital geometry and preserves particle order and ink", () => {
  const edges = ["/", "/experience", "/technologies", "/about"];
  const signatures = new Set();
  for (const leaf of edges) {
    const outgoing = bridge(particles, leaf, 900, 600);
    const store = fixture();
    expect(saveHandoff(store, from, origin + leaf, outgoing, 1000)).toBe(true);
    expect(consumeHandoff(store, from, origin + leaf, "navigate", 1100)).toEqual(outgoing);
    expect(outgoing.map(p => p[2])).toEqual(particles.map(p => p[2]));
    signatures.add(JSON.stringify(outgoing));
    expect(consumeHandoff(store, from, origin + leaf, "navigate", 1100)).toBeNull();
  }
  expect(signatures.size).toBe(4);
});

test("reload, traversal, source/target mismatch, stale or corrupt packets never animate", () => {
  for (const args of [[from, to, "reload", 1001], [from, to, "back_forward", 1001],
    [origin + "/", to, "navigate", 1001], [from, origin + "/experience", "navigate", 1001],
    ["", to, "navigate", 1001], [from, to, "navigate", 15000]]) {
    const store = fixture();
    saveHandoff(store, from, to, particles, 1000);
    expect(consumeHandoff(store, ...args)).toBeNull();
  }
  const store = fixture();
  store.setItem("", "[");
  expect(consumeHandoff(store, from, to, "navigate", 1000)).toBeNull();
  expect(saveHandoff({setItem() {throw Error();}}, from, to, particles, 1000)).toBe(false);
});

test("a cold image fallback is framed inside the actual art box on desktop and mobile", async () => {
  const { coldScene } = await import("../src/scripts/transit/sample.js");
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const field = {left: 12, top: 78, width: w - 24, height: h * .41};
    const outputs = [];
    for (const route of ["/", "/home", "/about", "/technologies", "/experience"]) {
      const points = coldScene(route, field, w, h);
      expect(points).toHaveLength(COUNT);
      expect(points.every(([x, y, ink]) => x >= field.left/w && x <= (field.left + field.width)/w &&
        y >= field.top/h && y <= (field.top + field.height)/h && Number.isInteger(ink))).toBe(true);
      outputs.push(JSON.stringify(points));
    }
    expect(new Set(outputs).size).toBe(5);
  }
});

test("samples luminous artwork at its displayed location, not the gallery background", async () => {
  const { sampleScene } = await import("../src/scripts/transit/sample.js");
  const box = {left:20, top:50, width:256, height:96, bottom:146};
  const source = {hidden:false, tagName:"CANVAS", getBoundingClientRect: () => box};
  const data = new Uint8ClampedArray(256*96*4);
  for (let i=0; i<data.length; i+=4) data.set([8, 13, 24, 255], i);
  for (let y=24; y<36; y++) for (let x=96; x<116; x++) data.set([191, 157, 241, 255], (y*256+x)*4);
  const old = globalThis.document;
  try {
    let draws = 0;
    globalThis.document = {createElement: () => ({getContext: () => ({scale() {}, drawImage(image) {
      expect(image).toBe(source); draws++;
    }, getImageData: () => ({data})})})};
    const field = {getBoundingClientRect: () => box, querySelector: () => source};
    const points = sampleScene(field, "/experience", 480, 320);
    expect(points).toHaveLength(COUNT); expect(draws).toBe(1);
    expect(points.every(([x, y, ink]) => x*480 >= 116 && x*480 < 136 &&
      y*320 >= 74 && y*320 < 86 && ink === 0xbf9df1)).toBe(true);
  } finally { if (old) globalThis.document = old; else delete globalThis.document; }
});

test("native traversals accept the immediate previous scene once, not the click token or document referrer", async () => {
  const { saveDeparture, consumeDeparture } = await import("../src/scripts/transit/handoff.js");
  const values = new Map(), storage = {
    getItem: key => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key),
  };
  saveHandoff(storage, from, to, particles, 1000);
  expect(consumeDeparture(storage, to, "back_forward", from, 1100)).toBeNull();
  for (const destination of [to, null]) {
    expect(saveDeparture(storage, from, destination, particles, 1000)).toBe(true);
    expect(consumeDeparture(storage, to, "back_forward", from, 1100)).toEqual(particles);
    expect(consumeDeparture(storage, to, "back_forward", from, 1100)).toBeNull();
  }
  for (const args of [[to, "reload", from, 1100], [to, "navigate", from, 1100],
    [to, "back_forward", origin + "/experience", 1100], [origin + "/technologies", "back_forward", from, 1100],
    [to, "back_forward", from, 4000], [origin + "/home", "back_forward", from, 1100]]) {
    saveDeparture(storage, from, to, particles, 1000);
    expect(consumeDeparture(storage, ...args)).toBeNull();
  }
});

test("on narrow viewports every midpoint orbit sits above the section title and playback band", () => {
  for (const leaf of ["/", "/about", "/technologies", "/experience"]) {
    const mid = bridge(particles, leaf, 320, 700);
    const cy = mid.reduce((sum, p) => sum + p[1], 0)/mid.length;
    expect(cy).toBeGreaterThanOrEqual(.23);
    expect(cy).toBeLessThanOrEqual(.27);
  }
});

function historyWindow(url, storage, withNavigation) {
  let timer;
  return Object.assign(new EventTarget(), {
    location: {href: url}, sessionStorage: storage, document: {hidden: false},
    navigation: withNavigation ? new EventTarget() : undefined,
    setTimeout: fn => { timer = fn; return 1; }, clearTimeout: () => { timer = null; },
    tick() { const fn = timer; timer = null; fn?.(); },
  });
}

test("a BFCache destination can claim the source before pagehide; late pagehide cannot rewrite it", async () => {
  const { bindHistory } = await import("../src/scripts/transit/history.js");
  const { consumeDeparture } = await import("../src/scripts/transit/handoff.js");
  const storage = fixture(), source = historyWindow(from, storage, true);
  let samples = 0;
  bindHistory(source, {still: () => false, crossing: () => false, snapshot() { samples++; return particles; }});
  const go = () => {
    const controller = new AbortController();
    source.navigation.dispatchEvent(Object.assign(new Event("navigate"), {
      navigationType:"traverse", destination:{url:to, sameDocument:false}, signal:controller.signal,
    }));
    return controller;
  };
  go();
  expect(consumeDeparture(storage, to, "back_forward", from)).toEqual(particles);
  source.dispatchEvent(new Event("pagehide"));
  expect(consumeDeparture(storage, to, "back_forward", from)).toBeNull();
  expect(samples).toBe(1);
  go().abort();
  expect(consumeDeparture(storage, to, "back_forward", from)).toBeNull();
});

test("legacy restoration checks only history after source pagehide and cancels on another trip or pause", async () => {
  const { bindHistory } = await import("../src/scripts/transit/history.js");
  const values = new Map(), storage = {
    getItem: key => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key),
  };
  const old = historyWindow(from, storage, false), next = historyWindow(to, storage, false);
  let passes = 0, paused = false;
  const options = {still: () => paused, crossing: () => false, snapshot: () => particles,
    arrive: points => { expect(points).toEqual(particles); passes++; }};
  bindHistory(old, options);
  const target = bindHistory(next, options);
  target.retry("back_forward");
  saveHandoff(storage, from, to, particles);
  old.dispatchEvent(new Event("pagehide"));
  next.tick(); next.tick();
  expect(passes).toBe(1);
  expect(consumeHandoff(storage, from, to, "navigate")).toEqual(particles);
  for (const type of ["reload", "navigate"]) { target.retry(type); old.dispatchEvent(new Event("pagehide")); next.tick(); }
  target.retry("back_forward"); target.cancel(); next.tick();
  target.retry("back_forward"); paused = true; next.tick();
  expect(passes).toBe(1);
});
