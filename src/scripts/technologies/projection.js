export const project = (u, v, z) => [0.9 * u - 0.76 * v, 0.345 * u + 0.425 * v - 0.9 * z];
export const lidPoint = (u, v) => [u, v, 0.319];
export const sat = (n) => Math.max(0, Math.min(1, n));
export const ease = (n) => ((n = sat(n)), n * n * (3 - 2 * n));
export const mix = (a, b, t) => a + (b - a) * t;

export function morph(from, to, phase) {
  if (phase <= 0) return from;
  if (phase >= 1) return to;
  return to.map(([u, v], i) => {
    const t = ease((phase - (0.12 * i) / Math.max(1, to.length - 1)) / 0.88);
    return lidPoint(mix(from[i][0], u, t), mix(from[i][1], v, t));
  });
}

// One 64 × 64 four-bit coverage mask per technology, in family inventory order.
export function sampleMask(bytes) {
  const samples = [],
    rgba = new Uint8ClampedArray(64 * 64 * 4);
  let fit = 1.28,
    total = 0;
  for (let n = 0; n < 4096; n++) {
    const alpha = n & 1 ? bytes[n >> 1] & 15 : bytes[n >> 1] >> 4;
    if (!alpha) continue;
    const x = n % 64,
      y = n >> 6,
      u = (x + 0.5) / 64 - 0.5,
      v = (y + 0.5) / 64 - 0.5;
    rgba.set([151, 211, 255, alpha * 17], 4 * n);
    if (alpha >= 3)
      fit = Math.min(
        fit,
        0.399 / Math.max(0.0001, Math.abs(u), Math.abs(v)),
        0.715 / Math.max(0.0001, Math.abs(u) + Math.abs(v)),
      );
    // Morton order pairs nearby sparks during a change of engraving.
    let order = 0;
    for (let bit = 0; bit < 6; bit++) order |= (((x >> bit) & 1) << (2 * bit)) | (((y >> bit) & 1) << (2 * bit + 1));
    samples.push({ x, y, alpha, order });
    total += alpha;
  }
  const local = (u, v) => lidPoint(u * fit, v * fit);
  samples.sort((a, b) => a.order - b.order);
  let i = 0,
    sum = samples[0].alpha;
  const points = Array.from({ length: 448 }, (_, n) => {
    while (sum < ((n + 0.5) * total) / 448 && i + 1 < samples.length) sum += samples[++i].alpha;
    const { x, y } = samples[i],
      jx = ((n * 103) % 127) / 127 - 0.5,
      jy = ((n * 89) % 131) / 131 - 0.5;
    return local((x + 0.5 + jx * 0.48) / 64 - 0.5, (y + 0.5 + jy * 0.48) / 64 - 0.5);
  });
  return { points, rgba, corners: [local(-0.5, -0.5), local(0.5, -0.5), local(-0.5, 0.5)] };
}
