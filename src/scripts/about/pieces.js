import mask from './portrait-mask.json';

export const side = mask.length;
export const start = .43, finish = 2.55, study = 1.56;
export const clamp = n => Math.max(0, Math.min(1, n));
function ease(value) {
    const n = clamp(value);
    return n * n * (3 - 2 * n);
}
export function seeded(seed) {
    return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

const random = seeded(2901777890);
// Only occupied source cells consume a seed, so the gathering order is stable at every size.
export const layout = Array.from(mask.join(''), (cell, index) => {
    if (cell === '.') return null;
    const row = Math.floor(index / side) - 9;
    const sign = random() < .5 ? -1 : 1;
    return {
        origin: sign * (.52 + random() * .72), rise: (random() - .5) * .24 + .11,
        at: .14 + .73 * (1 - row / 42) + .47 * random(), duration: .65 + .52 * random(),
        ice: random() > .54,
    };
});

const settled = Object.freeze({ x: 0, y: 0, size: 1, ink: 1, opacity: 0 });
export function tilePose(piece, time, dx, dy) {
    const k = clamp((time - piece.at) / piece.duration);
    if (!k) return null;
    if (k === 1) return settled;
    const ink = ease((k - .69) / .19);
    return {
        x: Math.round(dx * (1 - ease(k / .88))),
        y: Math.round(dy * (1 - ease((k - .18) / .82)) - 4.45 * Math.sin(k * Math.PI)),
        size: .68 + .32 * ease(k / .93), ink, opacity: Math.min(1, k * 5) * (1 - ink),
    };
}

// A scaled, antialiased edge can land one device pixel outside its original logical cell.
export function nearestPiece(x, y) {
    if (layout[y * side + x]) return layout[y * side + x];
    let best = null, distance = Infinity;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const col = x + dx, row = y + dy, d = dx * dx + dy * dy;
        if (row < 0 || col < 0 || row >= side || col >= side || d >= distance) continue;
        const candidate = layout[row * side + col];
        if (candidate) { best = candidate; distance = d; }
    }
    return best;
}
