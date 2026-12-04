export const COUNT = 620;
const key = "portfolio.orbit.v1", historyKey = "portfolio.orbit.departure.v1", galaxyKey = "portfolio.galaxy.v1";
export { key as HANDOFF_KEY, galaxyKey as GALAXY_KEY };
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
// The cover, the menu and the sections share one live galaxy; only its pose and clock cross between them.
const galaxyPages = new Set(["/", "/experience", "/technologies", "/about"]);
export function isGalaxyCrossing(from, to) {
  return isSceneEdge(from, to) && (galaxyPages.has(route(from)) || galaxyPages.has(route(to)));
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
function store(storage, slot, packet) {
  try {
    const raw = JSON.stringify(packet);
    storage.setItem(slot, raw);
    return raw;
  } catch { return false; }
}
export function saveHandoff(storage, from, to, points, at = Date.now()) {
  return !!store(storage, key, {from, to, at, points});
}
export function saveDeparture(storage, from, to, points, at = Date.now()) {
  return !!store(storage, historyKey, {from, to, at, points});
}
export function saveGalaxy(storage, from, to, galaxy, at = Date.now()) {
  return !!store(storage, galaxyKey, {from, to, at, galaxy});
}
// Revocation is bound to this exact write, never a later traversal's packet.
export function stageDeparture(storage, from, to, points) {
  const raw = store(storage, historyKey, {from, to, at: Date.now(), points});
  if (!raw) return;
  return () => {
    try { if (storage.getItem(historyKey) === raw) storage.removeItem(historyKey); } catch { /* Optional state. */ }
  };
}
export function discardHandoff() {
  try { sessionStorage.removeItem(key); sessionStorage.removeItem(galaxyKey); } catch { /* Optional, single-use state. */ }
}
const same = (a, b) => new URL(a).origin === new URL(b).origin && route(a) === route(b);
const orbit = ({points}) => points?.length === COUNT && points.every(p =>
  Array.isArray(p) && p.length === 3 && p.slice(0, 2).every(n => Number.isFinite(n) && n >= 0 && n <= 1) &&
  Number.isInteger(p[2]) && p[2] >= 0 && p[2] <= 0xffffff);
const within = (n, lo, hi) => Number.isFinite(n) && n >= lo && n <= hi;
// A pose, a clock and the disk's frame in viewport units: nothing else crosses.
const galaxy = ({galaxy: g}) => !!g && within(g.pose, 0, 2) && within(g.time, 0, 1e6) && within(g.formed, 0, 60) &&
  !!g.frame && ["x", "y", "cx", "cy"].every(k => within(g.frame[k], -4, 4)) &&
  ["w", "h", "R"].every(k => within(g.frame[k], 1e-3, 4));
function take(storage, slot, maxAge, now, valid = orbit) {
  try {
    const raw = storage.getItem(slot);
    if (!raw) return null;
    storage.removeItem(slot);
    if (raw.length > 48000) return null;
    const packet = JSON.parse(raw);
    if (!Number.isFinite(packet.at) || now < packet.at || now - packet.at > maxAge || !valid(packet)) return null;
    return packet;
  } catch { return null; }
}
export function consumeHandoff(storage, from, to, type, now = Date.now()) {
  const p = take(storage, key, 6000, now);
  return p && type === "navigate" && isSceneEdge(from, to) && isSceneEdge(p.from, p.to) &&
    same(from, p.from) && same(to, p.to) ? p.points : null;
}
export function consumeGalaxy(storage, from, to, type, now = Date.now()) {
  const p = take(storage, galaxyKey, 6000, now, galaxy);
  return p && type === "navigate" && isGalaxyCrossing(from, to) && isGalaxyCrossing(p.from, p.to) &&
    same(from, p.from) && same(to, p.to) ? p.galaxy : null;
}
export function consumeDeparture(storage, to, type, previous, now = Date.now()) {
  const p = take(storage, historyKey, 2000, now);
  return p && type === "back_forward" && isSceneEdge(p.from, to) &&
    (!p.to || (isSceneEdge(p.from, p.to) && same(p.to, to))) &&
    (!previous || (isSceneEdge(previous, to) && same(p.from, previous))) ? p.points : null;
}

let arrival, source = null;
export function arrivalPoints(restored = false) {
  if (arrival === undefined || restored) {
    try {
      const type = restored ? "back_forward" : performance.getEntriesByType("navigation")[0]?.type;
      const click = consumeHandoff(sessionStorage, document.referrer, location.href, type);
      // A restored document's referrer is historical, not the page we just left.
      const previous = window.navigation?.activation?.from?.url;
      const departure = consumeDeparture(sessionStorage, location.href, type, previous);
      arrival = click || departure;
      source = click ? route(document.referrer) : departure && previous ? route(previous) : null;
    } catch { arrival = null; source = null; }
  }
  return arrival;
}
// The route the arriving stars left from, when it is known.
export function arrivalSource() {
  arrivalPoints();
  return source;
}
