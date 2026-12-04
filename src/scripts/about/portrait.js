import { COUNT } from '../transit/handoff.js';
import { paintCarriers } from '../transit/crossing.js';
import { finish, nearestPiece, side, start, study, tilePose } from './pieces.js';

// The two inks a flying tile carries, and the inks its stars hand back to the menu.
const ICE = 0xb7e5ff, LILAC = 0xc7abf2;
const TINTS = ['#b7e5ff', '#c7abf2'];
// Crossing stars fade out while the tiles they release fly to the portrait; arriving, every tile sets off within that
// time, so the portrait reads as one picture travelling rather than one built anew.
const STAR_FADE = .5, LAUNCH = .35;

function surface(size) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    return canvas;
}

/**
 * The pixel portrait, built tile by tile on the shared galaxy. Arriving through the galaxy crossing, every tile leaves
 * from one of the menu's stars; otherwise from two banks of dust on either side. All three atlases share the source
 * alpha: colour returns tile by tile, never by swapping the image.
 * Implements the section scene interface of `mountSection`: resize, draw, arrive and carriers.
 */
export function createPortrait(canvas, ctx, image) {
    let W = 0, H = 0, dpr = 1, ox = 0, oy = 0, center = 0, small = false;
    let size = 0, unit = 1, left = 0, top = 0, atlas = null, tints = [], tiles = [];
    let time = start, painted = null, stars = null, travel = false, studying = false;

    function build() {
        small = W <= 600;
        center = W * (small ? .5 : .68);
        size = Math.round(H * .9732143 * dpr);
        unit = size / side;
        left = Math.round((ox + center) * dpr - size / 2);
        top = Math.round((oy + H) * dpr) - size;
        atlas = surface(size);
        const ink = atlas.getContext('2d', { willReadFrequently: true });
        ink.imageSmoothingEnabled = false;
        ink.drawImage(image, 0, 0, size, size);
        const fade = ink.createLinearGradient(0, .84 * size, 0, size);
        fade.addColorStop(0, 'black'); fade.addColorStop(1, 'transparent');
        ink.globalCompositeOperation = 'destination-in'; ink.fillStyle = fade; ink.fillRect(0, 0, size, size);
        tints = TINTS.map(color => {
            const layer = surface(size), tint = layer.getContext('2d');
            tint.drawImage(atlas, 0, 0);
            tint.globalCompositeOperation = 'source-in'; tint.fillStyle = color; tint.fillRect(0, 0, size, size);
            return layer;
        });

        const rgba = ink.getImageData(0, 0, size, size).data;
        const boundary = Array.from({length: side + 1}, (_, i) => Math.round(i * size / side));
        tiles = [];
        for (let row = 0; row < side; row++) for (let col = 0; col < side; col++) {
            const x = boundary[col], y = boundary[row], w = boundary[col + 1] - x, h = boundary[row + 1] - y;
            let present = false;
            for (let v = y; v < y + h && !present; v++) for (let u = x; u < x + w; u++) {
                if (rgba[(v * size + u) * 4 + 3]) { present = true; break; }
            }
            if (!present) continue;
            const p = nearestPiece(col, row);
            if (!p) continue;
            const bank = p.origin < 0 ? center - W * (small ? .018 : .43) : W - 2 - center;
            const fromX = (ox + center + Math.sign(p.origin) * bank * (.48 + .49 * (Math.abs(p.origin) - .52) / .72)) * dpr;
            const fromY = top + size * 407 / 694 + p.rise * unit / .01755;
            const bx = (fromX - left - x - w / 2) / unit, by = (fromY - top - y - h / 2) / unit;
            tiles.push({ p, x, y, w, h, bx, by, dx: bx, dy: by });
        }
        aim();
    }
    // Device pixels on this canvas, from viewport pixels.
    function toCanvas([x, y]) {
        const box = canvas.getBoundingClientRect();
        return [(x - box.left) * dpr, (y - box.top) * dpr];
    }
    // Each tile leaves from its crossing star while the crossing lasts, from its bank of dust otherwise. Both lists run
    // top to bottom, so each tile leaves from the same part of the picture it lands in.
    function aim() {
        tiles.forEach((tile, i) => {
            if (!stars) { tile.dx = tile.bx; tile.dy = tile.by; return; }
            const [sx, sy] = toCanvas(stars[Math.floor(i * COUNT / tiles.length)]);
            tile.dx = (sx - left - tile.x - tile.w / 2) / unit;
            tile.dy = (sy - top - tile.y - tile.h / 2) / unit;
        });
    }
    function place(tile) {
        const piece = travel ? { at: tile.p.at * LAUNCH, duration: tile.p.duration } : tile.p;
        const pose = tilePose(piece, time, tile.dx, tile.dy);
        if (!pose) return null;
        const dw = Math.max(1, Math.round(tile.w * pose.size)), dh = Math.max(1, Math.round(tile.h * pose.size));
        return { pose, dw, dh,
            px: left + tile.x + Math.round(pose.x * unit) + Math.round((tile.w - dw) / 2),
            py: top + tile.y + Math.round(pose.y * unit) + Math.round((tile.h - dh) / 2) };
    }
    function paint() {
        const fade = stars ? 1 - Math.min(1, time / STAR_FADE) : 0;
        if (painted === time && !fade) return;
        painted = time;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.imageSmoothingEnabled = false;
        for (const tile of tiles) {
            const spot = place(tile);
            if (!spot) continue;
            const { pose, px, py, dw, dh } = spot;
            if (pose.ink > 0) {
                ctx.globalAlpha = 1;
                ctx.drawImage(atlas, tile.x, tile.y, tile.w, tile.h, px, py, dw, dh);
            }
            if (pose.opacity > 0) {
                ctx.globalAlpha = pose.opacity;
                ctx.drawImage(tints[tile.p.ice ? 0 : 1], tile.x, tile.y, tile.w, tile.h, px, py, dw, dh);
            }
        }
        if (fade > 0) {
            // Additive and in CSS pixels, as every page paints a crossing star.
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.globalCompositeOperation = 'lighter';
            paintCarriers(ctx, stars.map(star => {
                const [x, y] = toCanvas(star);
                return [x / dpr, y / dpr, star[2]];
            }), fade);
            ctx.globalCompositeOperation = 'source-over';
            ctx.setTransform(1, 0, 0, 1, 0, 0);
        }
        ctx.globalAlpha = 1;
    }

    return {
        resize(width, height, density, frame = { x: 0, y: 0, w: width, h: height }) {
            W = width; H = height;
            if (W <= 1 || H <= 1 || !image.naturalWidth) return;
            dpr = density; ox = -frame.x; oy = -frame.y;
            canvas.width = Math.round(frame.w * dpr);
            canvas.height = Math.round(frame.h * dpr);
            painted = null;
            build();
        },
        // Crossing stars in viewport pixels: the portrait starts from nothing and each tile leaves from one of them.
        arrive(points) {
            if (points?.length !== COUNT) return;
            stars = points;
            travel = true;
            time = 0;
            painted = null;
            aim();
        },
        // Leaving: points spread evenly over the tiles, where they are now, in viewport pixels.
        carriers() {
            if (!tiles.length) return null;
            const box = canvas.getBoundingClientRect();
            return Array.from({length: COUNT}, (_, i) => {
                const tile = tiles[Math.floor((i + .5) * tiles.length / COUNT)], spot = place(tile);
                const px = spot ? spot.px + spot.dw / 2 : left + tile.x + tile.w / 2;
                const py = spot ? spot.py + spot.dh / 2 : top + tile.y + tile.h / 2;
                return [box.left + px / dpr, box.top + py / dpr, tile.p.ice ? ICE : LILAC];
            });
        },
        // From the banks again, as on a direct visit.
        replay() {
            stars = null;
            travel = false;
            studying = false;
            time = start;
            painted = null;
            aim();
        },
        // Reduced motion shows the finished portrait, or the half-built study on request.
        study(value) {
            studying = value;
            painted = null;
        },
        draw(dt, still) {
            if (!tiles.length) return;
            time = still ? (studying ? study : finish) : Math.min(finish, time + dt / 1.2);
            if (time >= finish && stars) { stars = null; aim(); }
            paint();
        },
    };
}
