import { nearestPiece, side, tilePose } from './pieces.js';

function surface(size) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    return canvas;
}

/** All three atlases share the source alpha: color returns tile by tile, never by swapping the image. */
export function makePortrait(canvas, image, width, height, dpr, center, small) {
    const ctx = canvas.getContext('2d');
    const size = Math.round(height * .9732143 * dpr);
    const unit = size / side, left = Math.round(center * dpr - size / 2), top = canvas.height - size;
    const atlas = surface(size), ink = atlas.getContext('2d', { willReadFrequently: true });
    ink.imageSmoothingEnabled = false;
    ink.drawImage(image, 0, 0, size, size);
    const fade = ink.createLinearGradient(0, .84 * size, 0, size);
    fade.addColorStop(0, 'black'); fade.addColorStop(1, 'transparent');
    ink.globalCompositeOperation = 'destination-in'; ink.fillStyle = fade; ink.fillRect(0, 0, size, size);
    const tints = ['#b7e5ff', '#c7abf2'].map(color => {
        const canvas = surface(size), tint = canvas.getContext('2d');
        tint.drawImage(atlas, 0, 0);
        tint.globalCompositeOperation = 'source-in'; tint.fillStyle = color; tint.fillRect(0, 0, size, size);
        return canvas;
    });

    const rgba = ink.getImageData(0, 0, size, size).data;
    const boundary = Array.from({length: side + 1}, (_, i) => Math.round(i * size / side));
    const tiles = [];
    for (let row = 0; row < side; row++) for (let col = 0; col < side; col++) {
        const x = boundary[col], y = boundary[row], w = boundary[col + 1] - x, h = boundary[row + 1] - y;
        let present = false;
        for (let v = y; v < y + h && !present; v++) for (let u = x; u < x + w; u++) {
            if (rgba[(v * size + u) * 4 + 3]) { present = true; break; }
        }
        if (!present) continue;
        const p = nearestPiece(col, row);
        if (!p) continue;
        const bank = p.origin < 0 ? center - width * (small ? .018 : .43) : width - 2 - center;
        const fromX = (center + Math.sign(p.origin) * bank * (.48 + .49 * (Math.abs(p.origin) - .52) / .72)) * dpr;
        const fromY = top + size * 407 / 694 + p.rise * unit / .01755;
        tiles.push({ p, x, y, w, h, dx: (fromX - left - x - w / 2) / unit, dy: (fromY - top - y - h / 2) / unit });
    }

    return time => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.imageSmoothingEnabled = false;
        for (const { p, x, y, w, h, dx, dy } of tiles) {
            const pose = tilePose(p, time, dx, dy);
            if (!pose) continue;
            const dw = Math.max(1, Math.round(w * pose.size)), dh = Math.max(1, Math.round(h * pose.size));
            const px = left + x + Math.round(pose.x * unit) + Math.round((w - dw) / 2);
            const py = top + y + Math.round(pose.y * unit) + Math.round((h - dh) / 2);
            if (pose.ink > 0) {
                ctx.globalAlpha = 1; ctx.drawImage(atlas, x, y, w, h, px, py, dw, dh);
            }
            if (pose.opacity > 0) {
                ctx.globalAlpha = pose.opacity;
                ctx.drawImage(tints[p.ice ? 0 : 1], x, y, w, h, px, py, dw, dh);
            }
        }
        ctx.globalAlpha = 1;
    };
}
