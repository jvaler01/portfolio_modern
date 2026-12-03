// Keeps Experience's shared sky painted. Resizing a canvas clears it, and the sky runs on the dish's clock, which
// stops while the dish is scrolled out of view: so resize only on a real change, and repaint right after.
export function fitGround(ground, sky, still) {
  let last = "";
  return (ratio) => {
    if (!ground || !sky) return;
    const width = sky.clientWidth,
      height = sky.clientHeight,
      key = width + "x" + height + "@" + ratio;
    if (key === last) return;
    last = key;
    ground.resize(width, height, ratio);
    ground.draw(0, still());
  };
}
