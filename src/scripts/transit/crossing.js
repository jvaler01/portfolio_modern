import { isMotionPaused } from "../motion.ts";
import { consumeGalaxy, COUNT } from "./handoff.js";

// One galaxy, three states: inclined and bright on the cover, face-on and dim behind the menu, dimmer behind the sections.
export const POSES = { "/": 0, "/home": 1, "/experience": 2, "/technologies": 2, "/about": 2 };
// The leaving page covers this share of the pose; the arriving page finishes the rest.
export const REACH = 0.35;
export const EXIT_SPAN = 300, ARRIVE_SPAN = 850;
// Canvas -> live controller, registered by every galaxy renderer.
export const liveGalaxies = new WeakMap();
// Transit field -> the scene's crossing stars, for scenes that hand particles to the next page.
export const liveScenes = new WeakMap();
// The crossing stars: the first SPLIT ride the menu's lower (violet) current and build the dish; the rest ride the
// upper (blue) current and trace the beacons' arc. Every page paints a crossing star the same way.
export const SPLIT = COUNT / 2;
export const carrierSize = (i) => (i % 5 ? 1.6 : 2.6);
export const carrierAlpha = (i) => (i % 3 ? 0.8 : 1);
export const inkColor = (ink) => "#" + ink.toString(16).padStart(6, "0");
export function paintCarriers(ctx, points, strength = 1) {
  points.forEach(([x, y, ink], i) => {
    const s = carrierSize(i);
    ctx.fillStyle = inkColor(ink);
    ctx.globalAlpha = strength * carrierAlpha(i);
    ctx.fillRect(x - s / 2, y - s / 2, s, s);
  });
  ctx.globalAlpha = 1;
}

const clamp = (n) => Math.max(0, Math.min(1, n));
// Exact at both ends: mix(a, b, 0) === a and mix(a, b, 1) === b.
const mix = (a, b, k) => a * (1 - k) + b * k;

// Leaving accelerates away from rest; arriving leaves the seam at that same pace and decelerates.
export const exitPose = (from, to, p) => mix(from, mix(from, to, REACH), clamp(p) ** 2);
export const arrivalPose = (start, to, p) => mix(start, to, arrivalBlend(p));
export const arrivalBlend = (p) => 1 - (1 - clamp(p)) ** 3;

// Each frame key: its viewport axis (0 = x, 1 = y) and whether it is a position, shifted by the field's box.
const FRAME = { x: [0, 1], y: [1, 1], w: [0, 0], h: [1, 0], cx: [0, 1], cy: [1, 1], R: [0, 0] };
function convert(frame, box, vw, vh, outward) {
  return Object.fromEntries(Object.entries(FRAME).map(([k, [axis, place]]) => {
    const size = axis ? vh : vw, offset = place ? (axis ? box.top : box.left) : 0;
    return [k, outward ? (frame[k] + offset) / size : frame[k] * size - offset];
  }));
}
// A field-space frame in viewport units, so the next document can place the disk on the same pixels.
export const seal = (frame, box, vw, vh) => convert(frame, box, vw, vh, true);
export const landing = ({ pose, time, formed, frame }, box, vw, vh) =>
  ({ pose, time, formed, anchor: convert(frame, box, vw, vh, false) });

let arrival;
// The single-use crossing for this document, only when motion is welcome.
export function galaxyArrival() {
  if (arrival === undefined) {
    try {
      const type = performance.getEntriesByType("navigation")[0]?.type;
      const packet = consumeGalaxy(sessionStorage, document.referrer, location.href, type);
      arrival = packet && !document.hidden && !isMotionPaused() &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches ? packet : null;
    } catch { arrival = null; }
  }
  return arrival;
}
export const landingIn = (field, packet) => landing(packet, field.getBoundingClientRect(), innerWidth, innerHeight);

// End the arriving document's view-transition hold (`galaxy-unveil` in transit.css) at once:
// the live galaxy already draws the old snapshot's exact frame, so the swap is invisible.
// Skipping a view transition rejects its `ready` promise; mark it handled so a page restored from the
// back/forward cache never reports an uncaught AbortError.
export function declineTransition(transition) {
  if (!transition) return;
  transition.ready.catch(() => {});
  transition.skipTransition();
}

export function revealArrival(doc = document) {
  try {
    for (const animation of doc.getAnimations()) {
      if (animation.effect?.pseudoElement === "::view-transition-new(root)") animation.finish();
    }
  } catch { /* The hold ends on its own. */ }
}
