import { seeded } from "../menu/random.js";
import { COUNT } from "../transit/handoff.js";

// The entry galaxy as data. Renderers, the crossing and the first paint all read this same seeded sky.
export const TAU = Math.PI * 2;
export const DURATION = 2.3;
export const inks = ["#6687b6", "#839dd4", "#92b9e8", "#b1d5f4", "#d9e8ff", "#c2b9e5", "#eef7ff"];
export const gas = ["75,115,187", "81,143,212", "111,143,204", "119,109,184", "180,205,235"];
// Only these first stars are drawn on narrow screens, so every crossing star exists on every device.
export const COMPACT_STARS = 3060;

// Deterministic and read-only, so one sky serves every renderer on the page.
let sky;
export function population() {
  return (sky ??= build());
}
function build() {
  const rnd = seeded(903719),
    bell = () => rnd() + rnd() + rnd() - 1.5;
  const anchors = [0.14, 0.28, 0.34, 0.46, 0.58, 0.69, 0.79, 0.89, 0.95],
    stars = [];
  for (let i = 0; i < 6100; i++) {
    const raw = rnd(),
      u =
        i % 5
          ? Math.pow(raw, 0.81)
          : Math.max(0.015, Math.min(0.988, anchors[i % anchors.length] + 0.034 * bell()));
    const arm = i % 3,
      wing = rnd(),
      v =
        wing < 0.46
          ? bell() * 0.105
          : wing < 0.64
            ? 0.19 + bell() * 0.055
            : bell() * (wing > 0.92 ? 0.89 : 0.39),
      k = rnd();
    const ink = k > 0.957 ? 6 : wing > 0.82 ? (i % 4 ? 0 : 5) : k > 0.78 ? 4 : k > 0.42 ? 3 : i % 3;
    stars.push({
      u,
      arm,
      v,
      z: bell() * (wing > 0.79 ? 0.062 : 0.02),
      j: bell(),
      phase: TAU * rnd(),
      speed: 0.003 + rnd() * 0.011,
      size: k > 0.982 ? 1.52 : k > 0.91 ? 1.15 : 0.45 + 0.51 * rnd(),
      shine: 0.33 + 0.62 * rnd(),
      halo: k > 0.971,
      ink,
    });
  }
  const clouds = Array.from({ length: 155 }, (_, i) => ({
    arm: i % 3,
    u: rnd(),
    v: bell() * 0.34,
    j: bell(),
    z: bell() * 0.034,
    phase: rnd() * TAU,
    r: 0.08 + 0.21 * rnd(),
    ink: i % 5,
    alpha: 0.1 + 0.14 * rnd(),
  }));
  const filaments = Array.from({ length: 49 }, (_, i) => ({
    arm: i % 3,
    u: rnd(),
    v: bell() * 0.28,
    z: bell() * 0.011,
    j: bell(),
    phase: rnd() * TAU,
    len: 0.065 + 0.154 * rnd(),
    speed: 0.009 + 0.016 * rnd(),
    ink: i % 8 === 0 ? 5 : i % 4 === 0 ? 4 : 2,
  }));
  const fieldStars = Array.from({ length: 165 }, () => ({
    x: rnd(),
    y: rnd(),
    z: 0.2 + 0.8 * rnd(),
    p: rnd() * TAU,
  }));
  // Later layers draw from their own streams so the historical arms above keep their exact shape.
  const deep = seeded(51853),
    deepBell = () => deep() + deep() + deep() - 1.5;
  // A dark lane hugs the inner edge of each arm and gives the gas its depth.
  const lanes = Array.from({ length: 84 }, (_, i) => ({
    arm: i % 3,
    u: 0.16 + 0.78 * deep(),
    v: -0.15 + deepBell() * 0.035,
    j: deepBell() * 0.4,
    z: 0,
    phase: deep() * TAU,
    r: 0.05 + 0.08 * deep(),
    alpha: 0.32 + 0.3 * deep(),
  }));
  // The bulge: a dense, slowly differential core that sits behind the gate.
  const bulge = Array.from({ length: 760 }, () => {
    const k = deep();
    return {
      r: Math.abs(deepBell()) * 0.24 + 0.006,
      a: deep() * TAU,
      lift: deepBell() * 0.05,
      size: k > 0.97 ? 1.35 : 0.42 + 0.5 * deep(),
      shine: 0.3 + 0.6 * deep(),
      ink: k > 0.9 ? 6 : k > 0.55 ? 4 : k > 0.25 ? 3 : 5,
      phase: deep() * TAU,
    };
  });
  return { stars, clouds, filaments, fieldStars, lanes, bulge };
}

// The brightest visible stars cross documents, grouped by ink so a packet carries a checkable signature.
function chooseCarriers() {
  const { stars } = population();
  const ranked = stars
    .slice(0, COMPACT_STARS)
    .map((star, index) => ({ index, ink: star.ink, weight: star.shine * (0.6 + star.size) }))
    .sort((a, b) => b.weight - a.weight || a.index - b.index)
    .slice(0, COUNT)
    .sort((a, b) => a.ink - b.ink || a.index - b.index);
  const groups = [];
  ranked.forEach(({ ink }, i) => {
    const value = parseInt(inks[ink].slice(1), 16), last = groups.at(-1);
    if (last?.ink === value) last.end = i + 1;
    else groups.push({ first: i, end: i + 1, ink: value, color: inks[ink] });
  });
  return { carriers: ranked.map(r => r.index), groups };
}
export const { carriers, groups } = chooseCarriers();
