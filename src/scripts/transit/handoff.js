export const COUNT = 620;
const key = "portfolio.orbit.v1", historyKey = "portfolio.orbit.departure.v1";
export { key as HANDOFF_KEY };
const profiles = {
  "/": [0.50, 0.39, 0.83, -0.27],
  "/experience": [0.42, 0.36, 0.66, -0.54],
  "/technologies": [0.52, 0.37, 0.72, 0.24],
  "/about": [0.57, 0.39, 0.47, -0.88],
};
export const route = url => new URL(url).pathname.replace(/\/$/, "") || "/";
export function isSceneEdge(from, to) {
  try {
    const a = new URL(from), b = new URL(to), x = route(from), y = route(to);
    return a.origin === b.origin && !a.hash && !b.hash && !a.search && !b.search &&
      ((x === "/home" && Object.hasOwn(profiles, y)) || (y === "/home" && Object.hasOwn(profiles, x)));
  } catch { return false; }
}

// Array index is particle identity. Only the small mid-flight constellation crosses documents.
export function bridge(points, leaf, w, h) {
  const [cx, center, span, tilt] = profiles[leaf];
  const cy = w < 600 ? .25 : center;
  const r = Math.min(w * .47, h * .49) * span;
  return points.map(([, , ink], i) => {
    const a = (i / points.length * 2 + (i % 3) * .026) * Math.PI;
    const lane = 1 + .10 * Math.sin(i * 19.17) + .040 * Math.sin(i * 3.11);
    const x = r * lane * Math.cos(a), y = r * (.22 + .065 * Math.cos(i * 2.71)) * Math.sin(a);
    return [+(cx + (x * Math.cos(tilt) - y * Math.sin(tilt)) / w).toFixed(5),
            +(cy + (x * Math.sin(tilt) + y * Math.cos(tilt)) / h).toFixed(5), ink];
  });
}
function store(storage, slot, from, to, points, at) {
  try {
    const raw = JSON.stringify({from, to, at, points});
    storage.setItem(slot, raw);
    return raw;
  } catch { return false; }
}
export function saveHandoff(storage, from, to, points, at = Date.now()) {
  return !!store(storage, key, from, to, points, at);
}
export function saveDeparture(storage, from, to, points, at = Date.now()) {
  return !!store(storage, historyKey, from, to, points, at);
}
// Revocation is bound to this exact write, never a later traversal's packet.
export function stageDeparture(storage, from, to, points) {
  const raw = store(storage, historyKey, from, to, points, Date.now());
  if (!raw) return;
  return () => {
    try { if (storage.getItem(historyKey) === raw) storage.removeItem(historyKey); } catch { /* Optional state. */ }
  };
}
export function discardHandoff() {
  try { sessionStorage.removeItem(key); } catch { /* Optional, single-use state. */ }
}
const same = (a, b) => new URL(a).origin === new URL(b).origin && route(a) === route(b);
function take(storage, slot, maxAge, now) {
  try {
    const raw = storage.getItem(slot);
    if (!raw) return null;
    storage.removeItem(slot);
    if (raw.length > 48000) return null;
    const packet = JSON.parse(raw);
    if (!Number.isFinite(packet.at) || now < packet.at || now - packet.at > maxAge ||
        packet.points?.length !== COUNT || !packet.points.every(p =>
          Array.isArray(p) && p.length === 3 && p.slice(0, 2).every(n => Number.isFinite(n) && n >= 0 && n <= 1) &&
          Number.isInteger(p[2]) && p[2] >= 0 && p[2] <= 0xffffff)) return null;
    return packet;
  } catch { return null; }
}
export function consumeHandoff(storage, from, to, type, now = Date.now()) {
  const p = take(storage, key, 6000, now);
  return p && type === "navigate" && isSceneEdge(from, to) && isSceneEdge(p.from, p.to) &&
    same(from, p.from) && same(to, p.to) ? p.points : null;
}
export function consumeDeparture(storage, to, type, previous, now = Date.now()) {
  const p = take(storage, historyKey, 2000, now);
  return p && type === "back_forward" && isSceneEdge(p.from, to) &&
    (!p.to || (isSceneEdge(p.from, p.to) && same(p.to, to))) &&
    (!previous || (isSceneEdge(previous, to) && same(p.from, previous))) ? p.points : null;
}

let arrival;
export function arrivalPoints(restored = false) {
  if (arrival === undefined || restored) {
    try {
      const type = restored ? "back_forward" : performance.getEntriesByType("navigation")[0]?.type;
      const click = consumeHandoff(sessionStorage, document.referrer, location.href, type);
      // A restored document's referrer is historical, not the page we just left.
      const departure = consumeDeparture(sessionStorage, location.href, type, window.navigation?.activation?.from?.url);
      arrival = click || departure;
    } catch { arrival = null; }
  }
  return arrival;
}
