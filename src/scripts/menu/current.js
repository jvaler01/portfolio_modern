export function streamline(u, lane, sign, extent, world) {
  const x = (u * 2 - 1) * extent,
    core = Math.exp(-((x / 0.65) ** 2)),
    wind = world * 0.33;
  const slope =
    -0.133 * x + 0.045 * Math.sin(3.1 * x + wind) + 0.018 * Math.cos(2.5 * x - wind * 0.76 + lane * 2);
  const braid = 0.032 * Math.sin(x * 5.2 + wind * 1.54 + lane * 6) * (1 - 0.7 * core);
  const y =
    slope +
    braid +
    sign * (0.028 + 0.115 * lane + core * (0.51 + 0.16 * lane) + 0.024 * Math.sin(3 * x - wind + lane * 3));
  return [x, y];
}
export function shortEnd(x) {
  const outside = Math.abs(x) - 0.8;
  return outside <= 0 ? x : Math.sign(x) * (0.8 - 0.48 * Math.expm1(-outside / 0.48));
}
