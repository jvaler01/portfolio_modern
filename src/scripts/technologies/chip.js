import { project as plane, lidPoint, sat, ease, mix, morph, sampleMask } from './projection.js';
import { sprite } from '../entry/galaxy.js';
import { carrierAlpha, carrierSize, inkColor, SPLIT } from '../transit/crossing.js';
import { COUNT } from '../transit/handoff.js';

// The chip draws on its canvas only kinds of draw the cover and the menu already run: additive single-segment
// strokes, additive circles and squares, and images under full opacity. The browser compiles a GPU pipeline the
// first time it meets a new kind of draw, and on a first visit those compiles stall the frames after the crossing.
// Its opaque body (the decks, their lips and the lid's glow) is painted on the CPU and laid down as an image.
const SPRITE_ALPHA = 0.996;

// From this field width up, every technology's name rests at the end of its own track, so the chip leaves them room.
export const LABELS_AROUND = 640;
// Half the length of each family's edge of track ends, and how far out that edge lies.
const SPREAD = [1.55, 1.35, 0.95],
  REACH = 1.52;

/**
 * The particle chip. select(g, i) lights one technology's track and engraves its logo on the core, select(null) lets
 * it go out; lit ([g, i]) is the one already lit as the chip forms, if any. onLayout receives where each track ends,
 * in the field's CSS pixels; names() tells how far apart two names must sit (pitch) and how much room the longest needs
 * beside its track (room), both in CSS pixels.
 */
export function createChip(canvas, c, families, masks, { onLayout, lit, names } = {}) {
  const TAU = Math.PI * 2;
  const palette = ['#76a2ff', '#a3caff', '#8d9af4'],
    ice = '#b8eeff';
  let seed = 298161;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const side = (g, r, t, z) => (g === 0 ? [-r, t, z] : g === 1 ? [t, -r, z] : [r, t, z]);
  function wire(pts) {
    const dist = [0];
    for (let i = 1; i < pts.length; i++) dist[i] = dist[i - 1] + Math.hypot(...pts[i].map((x, k) => x - pts[i - 1][k]));
    const total = dist.at(-1);
    return { pts, d: dist.map((n) => n / total) };
  }
  function at(w, t) {
    t = sat(t);
    let k = 1;
    while (k < w.d.length - 1 && t > w.d[k]) k++;
    const f = (t - w.d[k - 1]) / (w.d[k] - w.d[k - 1] || 1);
    return w.pts[k].map((x, j) => mix(w.pts[k - 1][j], x, f));
  }
  // Each family's tracks end on one straight edge, evenly spaced, so the names beside them read as a column.
  const banks = families.map(({ items: group }, g) =>
    group.map((name, i) => {
      const lane = (i / (group.length - 1)) * 2 - 1,
        h = 0.59 * lane,
        out = lane * SPREAD[g] + [0.24, 0.16, 0.1][g];
      const radius = REACH,
        f = (r, t, z) => side(g, r, t, z);
      const track = wire([
        f(radius, out, -0.108),
        f(1.37 + 0.07 * Math.cos(i * 0.8), out, -0.108),
        f(1.16, h * 0.7 + out * 0.3, -0.108),
        f(1.01, h, -0.108),
        f(0.894, h, -0.108),
      ]);
      const pin = wire([f(0.894, h, -0.108), f(0.851, h, -0.04), f(0.838, h, 0.075), f(0.74, h, 0.075)]);
      const lead = wire([f(0.715, h, 0.155), f(0.62, h, 0.155), f(0.54, h * 0.78, 0.155), f(0.42, h * 0.68, 0.155)]);
      return { g, i, name, track, pin, lead, terminal: track.pts[0], phase: rand() };
    }),
  );
  const wires = banks.flat(),
    grain = [];
  const ring = (r, z, cut = 0.1) =>
    wire([
      [-r + cut * 1.8, -r, z],
      [r - cut, -r, z],
      [r, -r + cut, z],
      [r, r - cut, z],
      [r - cut, r, z],
      [-r + cut, r, z],
      [-r, r - cut, z],
      [-r, -r + cut * 1.8, z],
      [-r + cut * 1.8, -r, z],
    ]);
  const decks = [
    { r: 0.795, z0: -0.085, z: 0.035, top: '#101e38', lip: '#547fb7' },
    { r: 0.725, z0: 0.074, z: 0.155, top: '#172b4b', lip: '#8bb9f6' },
    { r: 0.444, z0: 0.215, z: 0.318, top: '#153b61', lip: '#aee7ff' },
  ];
  const seams = [ring(0.725, 0.155), ring(0.444, 0.318)];
  function scatter(w, n, phase, tint) {
    for (let i = 0; i < n; i++) {
      const along = (i + rand()) / n,
        prev = at(w, along - 0.012),
        next = at(w, along + 0.012);
      grain.push({
        p: at(w, along),
        tangent: next.map((x, j) => x - prev[j]),
        start: phase + 0.47 * along + 0.35 * rand(),
        travel: 0.7 + 0.68 * rand(),
        a: rand(),
        b: rand(),
        tw: rand() * TAU,
        r: 0.46 + rand() ** 2 * 0.96,
        col: tint,
        dim: 0.34 + 0.58 * rand(),
      });
    }
  }
  for (const w of wires) {
    scatter(w.track, 14, 0.05, palette[w.g]);
    scatter(w.pin, 6, 0.47, ice);
    scatter(w.lead, 8, 0.77, palette[w.g]);
  }
  for (const [k, d] of decks.entries())
    scatter(ring(d.r, d.z), k === 2 ? 156 : 108, 0.49 + 0.23 * k, k === 2 ? ice : palette[0]);
  const viaPads = Array.from({ length: 12 }, (_, i) => [-0.61 + i * 0.109, 0.651, 0.156]);
  const hatch = Array.from({ length: 37 }, () => {
    const a = rand() - 0.5,
      b = rand() - 0.5;
    return [a, b, rand()];
  });
  // Grains along the circuit wires come first; the rest ride the chip's body rings.
  const wireGrains = wires.length * (14 + 6 + 8);

  const allNames = families.flatMap((family) => family.items);
  const logoCache = new Map();
  function logoArt(name) {
    if (logoCache.has(name)) return logoCache.get(name);
    const offset = allNames.indexOf(name) * 2048;
    const { points, rgba, corners } = sampleMask(masks.subarray(offset, offset + 2048));
    const tile = document.createElement('canvas');
    tile.width = tile.height = 64;
    tile.getContext('2d').putImageData(new ImageData(rgba, 64, 64), 0, 0);
    const shape = { points, corners, tile };
    logoCache.set(name, shape);
    return shape;
  }
  // current is the lit track (or none); active keeps the last engraved logo while it fades out.
  let group = lit ? lit[0] : -1,
    current = lit ? banks[lit[0]][lit[1]] : null,
    active = current ?? banks[1][0],
    art = logoArt(active.name),
    shown = current ? 1 : 0;
  let outgoing = null,
    from = art.points,
    to = from,
    change = 5;
  // The canvas may span more than the chip's field (so crossing stars stay visible anywhere on screen):
  // OX, OY place the field's origin inside it, CW x CH is its full size.
  let OX = 0,
    OY = 0,
    CW = 1,
    CH = 1,
    landing = null;
  let age = 0.12,
    clock = 0,
    W = 1,
    H = 1,
    D = 1,
    S = 1,
    X = 0,
    Y = 0,
    lift = 1;
  // The chip drifts gently as a whole; the body layers are painted without the drift and laid down shifted by it.
  let still = false;
  const driftX = () => S * 0.0045 * Math.sin(0.72 * clock),
    driftY = () => S * 0.0035 * Math.cos(0.57 * clock);
  function pos([u, v, z]) {
    const [x, y] = plane(u, v, z * lift);
    return still ? [X + S * x, Y + S * y] : [X + S * x + driftX(), Y + S * y + driftY()];
  }
  // pen is where lines and shapes go: the scene's canvas, or a body layer being painted.
  let pen = c,
    n = 0;
  const xs = new Float64Array(24),
    ys = new Float64Array(24);
  function put(p) {
    [xs[n], ys[n]] = pos(p);
    n++;
  }
  function path(w, a = 0, b = 1) {
    if (b <= a) return false;
    n = 0;
    put(at(w, a));
    for (let i = 1; i < w.d.length - 1; i++) if (w.d[i] > a && w.d[i] < b) put(w.pts[i]);
    put(at(w, b));
    return true;
  }
  // On the scene's canvas a line is a run of single-segment strokes; a body layer strokes the whole path.
  function stroke(col, alpha, width) {
    pen.strokeStyle = col;
    pen.lineWidth = width;
    pen.globalAlpha = alpha;
    if (pen !== c) {
      pen.beginPath();
      pen.moveTo(xs[0], ys[0]);
      for (let j = 1; j < n; j++) pen.lineTo(xs[j], ys[j]);
      pen.stroke();
      return;
    }
    // A lone segment keeps its round ends: nothing meets it, so nothing doubles.
    c.lineCap = n === 2 ? 'round' : 'butt';
    for (let j = 1; j < n; j++) {
      c.beginPath();
      c.moveTo(xs[j - 1], ys[j - 1]);
      c.lineTo(xs[j], ys[j]);
      c.stroke();
    }
  }
  // A line's wide glow and its core add up under additive light; these alphas add up to what painting the passes
  // one over another gave, so the core is no brighter than before.
  function glowing(passes) {
    let shown = 0;
    for (const [col, alpha, width] of passes) {
      const next = 1 - (1 - shown) * (1 - alpha);
      stroke(col, next - shown, width);
      shown = next;
    }
  }
  function trace(w, col, alpha, width, a = 0, b = 1) {
    if (path(w, sat(a), sat(b))) stroke(col, alpha, width);
  }
  const glows = new Map();
  function glow(x, y, rx, ry, rgb, intensity) {
    const alpha = Math.min(SPRITE_ALPHA, intensity);
    if (alpha <= 0) return;
    if (!glows.has(rgb))
      glows.set(
        rgb,
        sprite(96, (k, m) => {
          const g = k.createRadialGradient(m, m, 0, m, m, m);
          g.addColorStop(0, 'rgba(' + rgb + ',1)');
          g.addColorStop(0.52, 'rgba(' + rgb + ',.39)');
          g.addColorStop(1, 'rgba(' + rgb + ',0)');
          k.fillStyle = g;
          k.fillRect(0, 0, 2 * m, 2 * m);
        }),
      );
    c.globalAlpha = alpha;
    c.drawImage(glows.get(rgb), x - rx, y - ry, 2 * rx, 2 * ry);
  }
  function fog(k, x, y, rx, ry, rgb, intensity) {
    k.save();
    k.translate(x, y);
    k.scale(rx, ry);
    const g = k.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, 'rgba(' + rgb + ',' + intensity + ')');
    g.addColorStop(0.52, 'rgba(' + rgb + ',' + intensity * 0.39 + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    k.fillStyle = g;
    k.fillRect(-1, -1, 2, 2);
    k.restore();
  }
  function shape(pts) {
    pen.beginPath();
    pts.forEach((p, i) => {
      const q = pos(p);
      if (i) pen.lineTo(...q);
      else pen.moveTo(...q);
    });
    pen.closePath();
  }
  function deck(d, i, t) {
    if (!t) return;
    const w = ring(d.r, d.z),
      v = w.pts;
    for (let j = 0; j < v.length - 1; j++) {
      const a = v[j],
        b = v[j + 1];
      if (0.46 * (b[1] - a[1]) - 0.52 * (b[0] - a[0]) <= 0) continue;
      shape([a, b, [b[0], b[1], d.z0], [a[0], a[1], d.z0]]);
      pen.fillStyle = j % 3 === 0 ? '#233e60' : '#101d35';
      pen.globalAlpha = 0.96 * t;
      pen.fill();
    }
    trace(ring(d.r, d.z0), d.lip, 0.4 * t, 0.75, 0, t);
    shape(v);
    const g = pen.createLinearGradient(X - S * 0.62, Y - S * 0.48, X + S * 0.66, Y + S * 0.53);
    g.addColorStop(0, i === 2 ? '#24517a' : '#223852');
    g.addColorStop(0.52, d.top);
    g.addColorStop(1, i === 2 ? '#0b213f' : '#111b33');
    pen.globalAlpha = 0.96 * t;
    pen.fillStyle = g;
    pen.fill();
    if (path(w, 0, t)) {
      stroke(d.lip, 0.07 * t, 7);
      stroke(d.lip, (i === 2 ? 0.95 : 0.64) * t, i === 2 ? 1.38 : 0.97);
    }
    trace(ring(d.r - 0.026, d.z + 0.001), d.lip, 0.31 * t, 0.65, 0, t);
  }
  function point(p, r, col, alpha) {
    const [x, y] = pos(p);
    c.globalAlpha = alpha;
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  }
  function signal(w, col, t, portion, boost) {
    const head = (t - portion[0]) / (portion[1] - portion[0]),
      tail = (t - 0.15 - portion[0]) / (portion[1] - portion[0]);
    if (!path(w, sat(tail), sat(head))) return;
    glowing([
      [col, 0.15 * boost, 6.6],
      [col, 0.93 * boost, 1.6],
    ]);
    if (head >= 0 && head <= 1) point(at(w, head), 1.8, ice, boost);
  }
  // The body's decks (and, on the lid, its inner glow) are painted on a CPU canvas: opaque, gradient-filled shapes
  // would each need a GPU pipeline of their own. A layer is repainted only while the decks are still forming.
  const layers = [{ key: '' }, { key: '' }];
  function body(slot, list, extra) {
    const shown = list.filter(([, t]) => t > 0);
    if (!shown.length) return;
    const layer = layers[slot];
    still = true;
    // The layer covers its decks at any lift, so it is allocated once per size and only cleared while they form.
    const place = [S, X, Y, D].join();
    if (layer.place !== place) {
      const current = lift;
      let x0 = Infinity,
        y0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity;
      for (const extreme of [0.08, 1])
        for (const [i] of list)
          for (const z of [decks[i].z, decks[i].z0])
            for (const p of ring(decks[i].r, z).pts) {
              lift = extreme;
              const [x, y] = pos(p);
              x0 = Math.min(x0, x);
              y0 = Math.min(y0, y);
              x1 = Math.max(x1, x);
              y1 = Math.max(y1, y);
            }
      lift = current;
      // The lips' 7 px glow reaches past the outline.
      layer.x = Math.floor(x0 - 6);
      layer.y = Math.floor(y0 - 6);
      layer.canvas ??= document.createElement('canvas');
      layer.canvas.width = Math.max(1, Math.ceil((x1 + 6 - layer.x) * D));
      layer.canvas.height = Math.max(1, Math.ceil((y1 + 6 - layer.y) * D));
      layer.context ??= layer.canvas.getContext('2d', { willReadFrequently: true });
      layer.place = place;
      layer.key = '';
    }
    const key = [lift, ...shown.flat()].join(),
      formed = lift === 1 && shown.every(([, t]) => t === 1);
    // Each repaint is uploaded to the GPU; while the decks rise, 30 repaints a second keep pace with them.
    if (layer.key !== key && (formed || !layer.key || age - layer.at >= 1 / 30 || age < layer.at)) {
      layer.at = age;
      const k = layer.context;
      if (k) {
        k.setTransform(1, 0, 0, 1, 0, 0);
        k.globalAlpha = 1;
        k.clearRect(0, 0, layer.canvas.width, layer.canvas.height);
        k.setTransform(D, 0, 0, D, -layer.x * D, -layer.y * D);
        k.lineJoin = 'round';
        k.lineCap = 'round';
        pen = k;
        for (const [i, t] of shown) deck(decks[i], i, t);
        extra?.(k);
        pen = c;
      }
      layer.key = key;
    }
    still = false;
    if (!layer.context) return;
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = SPRITE_ALPHA;
    c.drawImage(layer.canvas, layer.x + driftX(), layer.y + driftY(), layer.canvas.width / D, layer.canvas.height / D);
    c.globalCompositeOperation = 'lighter';
  }
  const stage = (delay, span) => ease((age - delay) / span);
  const logoCloud = () => morph(from, to, (change - 0.11) / 0.66);
  function imprint(shape, light) {
    if (!shape?.tile || light < 0.006) return;
    const [o, x, y] = shape.corners.map(pos);
    c.save();
    c.globalAlpha = light;
    c.transform((x[0] - o[0]) / 64, (x[1] - o[1]) / 64, (y[0] - o[0]) / 64, (y[1] - o[1]) / 64, o[0], o[1]);
    c.drawImage(shape.tile, 0, 0);
    c.restore();
  }
  function draw() {
    if (!c || W <= 1) return;
    c.setTransform(D, 0, 0, D, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    // The night and its stars belong to the shared galaxy behind the page; the chip keeps only its own light.
    c.clearRect(0, 0, CW, CH);
    c.setTransform(D, 0, 0, D, OX * D, OY * D);
    lift = 0.08 + 0.92 * stage(0.46, 1.5);
    // Butt caps: consecutive segments of one line meet edge to edge, so additive light never doubles at a joint.
    c.lineCap = 'butt';
    c.globalCompositeOperation = 'lighter';
    const ext = stage(0.02, 1.22),
      pins = stage(0.32, 1.1),
      lid = stage(0.96, 1.22);
    const phase = current ? (change < 1.1 ? change / 1.1 : ((clock + 1.37) % 3.5) / 2.85) : 0,
      strength = ext * (change < 1.1 ? 1 : 0.76);
    // At rest every track shares one even light; lit, its family stays half bright and the rest dims.
    const level = (live, related, lit, near, far, rest) => (live ? lit : related ? near : current ? far : rest);
    for (const w of wires) {
      const live = w === current,
        related = !!current && w.g === group,
        col = palette[w.g];
      if (path(w.track, 0, ext)) {
        const core = [col, ext * level(live, related, 0.97, 0.48, 0.29, 0.42), live ? 1.38 : 0.82];
        if (live)
          glowing([
            ['#4589ff', 0.17 * ext, 7.5],
            [col, 0.3 * ext, 3.3],
            core,
          ]);
        else stroke(...core);
      }
      if (ext > 0.1) {
        const [x, y] = pos(w.terminal);
        // An oval outline is not one of the cheap shapes: it is a ring of short segments.
        const rx = live ? 4.8 : 2.7,
          ry = live ? 2.9 : 1.48;
        for (n = 0; n <= 20; n++) [xs[n], ys[n]] = [x + rx * Math.cos((TAU * n) / 20), y + ry * Math.sin((TAU * n) / 20)];
        stroke(live ? ice : col, ext * level(live, related, 0.93, 0.54, 0.38, 0.5), live ? 1.18 : 0.82);
      }
      if ((related || !current) && !live && ext === 1) {
        const t = (clock * 0.135 + w.phase) % 1;
        trace(w.track, col, related ? 0.37 : 0.24, 0.98, Math.max(0, t - 0.11), t);
      }
    }
    if (current && ext > 0.26) {
      const [x, y] = pos(current.terminal);
      glow(x, y, 15, 9, '70,137,255', ext * 0.4);
      signal(current.track, ice, phase, [0, 0.58], strength);
    }
    for (const w of wires) {
      const k = level(w === current, !!current && w.g === group, 1, 0.65, 0.38, 0.5);
      trace(w.pin, '#97b6d4', k * pins, Math.max(1.05, S * 0.018), 0, pins);
    }
    body(0, [
      [0, stage(0.36, 1.24)],
      [1, stage(0.57, 1.3)],
    ]);
    for (const w of wires) {
      const live = w === current,
        t = stage(0.69, 1.19);
      if (path(w.lead, 0, t)) {
        if (live)
          glowing([
            [ice, 0.105 * t, 5],
            [ice, t, 1.65],
          ]);
        else stroke(palette[w.g], t * level(false, !!current && w.g === group, 0, 0.56, 0.27, 0.4), 0.86);
      }
      if (t > 0.5) point(w.lead.pts[0], Math.max(0.7, S * 0.008), palette[w.g], 0.64 * t);
    }
    if (current && pins > 0.4) {
      signal(current.pin, ice, phase, [0.58, 0.72], strength);
      signal(current.lead, ice, phase, [0.72, 1], strength);
    }
    for (const p of viaPads)
      if (pins > 0.4) {
        const w = wire([
          [p[0], p[1] - 0.03, p[2]],
          [p[0], p[1] + 0.045, p[2]],
        ]);
        trace(w, '#85aaca', pins * 0.72, Math.max(1.2, S * 0.024));
      }
    body(1, [[2, lid]], (k) => {
      if (lid <= 0.1) return;
      k.save();
      shape(seams[1].pts);
      k.clip();
      const [x, y] = pos([0, 0, 0.319]);
      k.globalAlpha = 1;
      fog(k, x, y, S * 0.53, S * 0.24, '56,128,233', lid * 0.36);
      k.restore();
    });
    if (lid > 0.1) {
      seams.forEach((s, i) => {
        const h = (clock * (i ? 0.105 : 0.073) + 0.26 + i * 0.57) % 1,
          a = h - 0.18;
        if (a < 0) trace(s, palette[0], 0.48 * lid, 1.45, a + 1, 1);
        trace(s, palette[0], 0.48 * lid, 1.45, Math.max(0, a), h);
        point(at(s, h), 1.25, ice, 0.87 * lid);
      });
    }
    for (const [a, b, f] of hatch) {
      if (Math.abs(a) < 0.29 && Math.abs(b) < 0.29) continue;
      const u = a * 0.8,
        v = b * 0.8;
      if (lid > 0.2)
        trace(
          wire([
            [u, v, 0.319],
            [u + 0.022 + f * 0.044, v, 0.319],
          ]),
          '#99c9e6',
          lid * 0.3,
          0.65,
        );
    }
    grain.forEach((g, n) => {
      // A landing grain leaves its crossing star sooner, from exactly where that star was, in its color and size.
      const land = landing?.grains[n],
        m = land ? ease((age - landing.at - g.start * 0.42) / (g.travel * 0.8)) : ease((age - g.start) / g.travel),
        slide = 0.41 * Math.sin(clock * (0.63 + 0.39 * g.b) + g.tw),
        [tx, ty] = pos(g.p.map((x, i) => x + g.tangent[i] * slide)),
        bx = land ? land[0] : W * (g.a * 1.1 - 0.05),
        by = land ? land[1] : H * (0.68 - 0.35 * g.a + 0.1 * Math.sin(g.a * 8)) + (g.b - 0.5) * H * 0.42;
      const curl = Math.sin(Math.PI * m) * (1 - m),
        x = mix(bx, tx, m) + S * curl * 0.42 * Math.sin(g.tw + 2.7 * m),
        y = mix(by, ty, m) + S * curl * 0.43 * Math.cos(g.tw + 3.4 * m),
        settled = g.dim * (0.35 + 0.59 * m) * (0.85 + 0.15 * Math.sin(clock * 0.91 + g.tw)),
        size = g.r * (W < 430 ? 0.82 : 1);
      if (land) {
        c.fillStyle = m < 0.5 ? land[2] : g.col;
        c.globalAlpha = land[3] + (settled - land[3]) * m;
        const s = land[4] + (size - land[4]) * m;
        c.fillRect(x - s / 2, y - s / 2, s, s);
        return;
      }
      c.fillStyle = g.col;
      c.globalAlpha = settled;
      c.fillRect(x - size / 2, y - size / 2, size, size);
    });
    const ink = logoCloud(),
      flash = current && phase > 0.81 && phase < 1.18 ? Math.sin((Math.PI * (phase - 0.81)) / 0.37) : 0,
      cell = Math.max(0.6, Math.min(1.47, S * 0.0117));
    const fuse = stage(1.38, 0.83) * shown;
    imprint(outgoing, 0.66 * fuse * (1 - ease(change / 0.3)));
    imprint(art, (0.66 + 0.1 * flash) * fuse * ease((change - 0.44) / 0.34));
    if (shown > 0.004) ink.forEach((p, i) => {
      const t = ease((age - 1.1 - 0.59 * (i / ink.length)) / 0.68);
      if (!t) return;
      const xy = pos(p),
        s = cell;
      c.fillStyle = i % 4 ? '#a5e0ff' : '#c6caff';
      c.globalAlpha = (0.43 + 0.23 * flash) * t * shown;
      c.fillRect(xy[0] - s / 2, xy[1] - s * 0.4, s, s * 0.8);
    });
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }
  function resize(width, height, ratio, frame = { x: 0, y: 0, w: width, h: height }) {
    W = width;
    H = height;
    D = ratio;
    OX = -frame.x;
    OY = -frame.y;
    CW = frame.w;
    CH = frame.h;
    canvas.width = Math.round(CW * D);
    canvas.height = Math.round(CH * D);
    const all = [...wires.flatMap((w) => w.track.pts), ...ring(0.8, 0.33).pts].map((p) => plane(...p));
    const xs = all.map((p) => p[0]),
      ys = all.map((p) => p[1]),
      a = Math.min(...xs),
      b = Math.max(...xs),
      u = Math.min(...ys),
      v = Math.max(...ys);
    // Around the chip, each side keeps room for the longest name beside its track's end.
    const top = W < 440 ? 59 : 47,
      bot = 43,
      fit = (margin) => Math.min((W - 2 * margin) / (b - a), (H - top - bot) / (v - u));
    // Names sit around the chip only while neighbouring names on an edge stay a full line apart.
    const pitch = Math.min(...families.map(({ items }, g) => ((g === 1 ? 0.345 : 0.425) * 2 * SPREAD[g]) / (items.length - 1)));
    const need = names?.() ?? { pitch: 24, room: 84 },
      around = W >= LABELS_AROUND && pitch * fit(need.room) >= need.pitch;
    S = fit(around ? need.room : W < 440 ? 16 : 37);
    X = W / 2 - (S * (a + b)) / 2;
    Y = (H + top - bot) / 2 - (S * (u + v)) / 2;
    onLayout?.({ around, ends: ends() });
  }
  // Where each track ends once the chip has risen, without its drift: the names rest there.
  function ends() {
    const rising = lift;
    lift = 1;
    still = true;
    const out = wires.map((w) => {
      const [x, y] = pos(w.terminal);
      return { g: w.g, i: w.i, x, y };
    });
    still = false;
    lift = rising;
    return out;
  }
  // Viewport pixels <-> this scene's coordinates, through the canvas's place on screen.
  const toScene = ([x, y]) => {
    const box = canvas.getBoundingClientRect();
    return [x - box.left - OX, y - box.top - OY];
  };
  const toViewport = ([x, y]) => {
    const box = canvas.getBoundingClientRect();
    return [x + box.left + OX, y + box.top + OY];
  };

  return {
    resize,
    // Crossing stars in viewport pixels: the first SPLIT become the body rings' grains, the rest the circuit's.
    arrive(points) {
      if (points?.length !== COUNT) return;
      age = 0.12;
      clock = 0;
      const body = points.slice(0, SPLIT),
        circuit = points.slice(SPLIT);
      landing = {
        // The landing's own clock starts at the seam, whatever the intro's age.
        at: age,
        grains: grain.map((_, n) => {
          const ring = n >= wireGrains,
            list = ring ? body : circuit,
            local = ring ? n - wireGrains : n,
            k = local % list.length,
            index = (ring ? 0 : SPLIT) + k,
            [x, y] = toScene(list[k]);
          // Only the first grain of each star shows at the seam; the others emerge from it as they part.
          return [x, y, inkColor(list[k][2]), local < list.length ? carrierAlpha(index) : 0, carrierSize(index)];
        }),
      };
    },
    // Leaving: grains evenly across the body rings, then across the circuit, in viewport pixels.
    carriers() {
      const rings = grain.length - wireGrains,
        pick = (first, count, i, total) => grain[first + Math.floor(((i + 0.5) * count) / total)];
      const out = [];
      for (let i = 0; i < COUNT; i++) {
        const g = i < SPLIT ? pick(wireGrains, rings, i, SPLIT) : pick(0, wireGrains, i - SPLIT, COUNT - SPLIT);
        out.push([...toViewport(pos(g.p)), parseInt(g.col.slice(1), 16)]);
      }
      return out;
    },
    draw(dt, reduced) {
      // The engraving lights and fades in about a third of a second.
      shown = reduced ? +!!current : shown + ((current ? 1 : 0) - shown) * Math.min(1, dt * 9);
      if (reduced) {
        age = 4;
        change = 5;
      } else {
        age += dt;
        clock += dt;
        change += dt;
      }
      draw();
    },
    // One technology lit, or none (g null). From darkness its sparks stream out of its lead into the logo; from
    // another logo they rearrange; the same logo still fading out simply comes back.
    select(g, i, immediate) {
      const next = g == null ? null : banks[g][i];
      if (next === current) return;
      current = next;
      group = next ? g : -1;
      if (immediate) {
        age = 4;
        shown = +!!next;
      }
      if (!next || (next === active && shown > 0.15)) return;
      if (shown > 0.15) {
        from = logoCloud();
        outgoing = change > 0.6 ? art : null;
      } else {
        const [u, v] = next.lead.pts.at(-1);
        from = art.points.map(() => lidPoint(u, v));
        outgoing = null;
      }
      active = next;
      art = logoArt(next.name);
      to = art.points;
      change = immediate ? 5 : 0;
    },
    replay() {
      landing = null;
      age = 0.12;
      clock = 0;
      change = 5;
      from = to;
    },
  };
}
