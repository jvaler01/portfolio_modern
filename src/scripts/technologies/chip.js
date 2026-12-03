import { project as plane, sat, ease, mix, morph, sampleMask } from './projection.js';

export function createChip(canvas, c, families, masks) {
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
  const banks = families.map(({ items: group }, g) =>
    group.map((name, i) => {
      const lane = (i / (group.length - 1)) * 2 - 1,
        h = 0.59 * lane,
        out = lane * 1.04 + [0.06, -0.12, 0.1][g];
      const radius = 1.51 + 0.16 * Math.cos(i * 0.81 + g) + 0.24 * Math.abs(lane),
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
    grain = [],
    sky = document.createElement('canvas'),
    stars = [];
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
  const hatch = Array.from({ length: 37 }, (_, i) => {
    const a = rand() - 0.5,
      b = rand() - 0.5;
    return [a, b, rand()];
  });
  for (let i = 0; i < 620; i++) stars.push([rand(), rand(), rand(), rand(), rand()]);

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
  let group = 1,
    active = banks[group][0],
    art = logoArt(active.name);
  let outgoing = null,
    from = art.points,
    to = from,
    change = 5;
  let age = 0.12,
    clock = 0,
    W = 1,
    H = 1,
    D = 1,
    S = 1,
    X = 0,
    Y = 0,
    lift = 1;
  function pos([u, v, z]) {
    const [x, y] = plane(u, v, z * lift);
    return [X + S * (x + 0.0045 * Math.sin(0.72 * clock)), Y + S * (y + 0.0035 * Math.cos(0.57 * clock))];
  }
  function path(w, a = 0, b = 1) {
    if (b <= a) return false;
    c.beginPath();
    c.moveTo(...pos(at(w, a)));
    for (let i = 1; i < w.d.length - 1; i++) if (w.d[i] > a && w.d[i] < b) c.lineTo(...pos(w.pts[i]));
    c.lineTo(...pos(at(w, b)));
    return true;
  }
  function stroke(col, alpha, width) {
    c.strokeStyle = col;
    c.lineWidth = width;
    c.globalAlpha = alpha;
    c.stroke();
  }
  function trace(w, col, alpha, width, a = 0, b = 1) {
    if (path(w, sat(a), sat(b))) stroke(col, alpha, width);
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
  function plate() {
    sky.width = canvas.width;
    sky.height = canvas.height;
    const k = sky.getContext('2d');
    k.scale(D, D);
    k.fillStyle = '#080d1a';
    k.fillRect(0, 0, W, H);
    fog(k, X, Y, W * 0.6, H * 0.64, '35,61,107', 0.55);
    fog(k, X - S * 0.89, Y + S * 0.16, S * 1.15, S * 0.62, '63,47,107', 0.23);
    k.globalAlpha = 1;
  }
  function shape(pts) {
    c.beginPath();
    pts.forEach((p, i) => {
      const q = pos(p);
      if (i) c.lineTo(...q);
      else c.moveTo(...q);
    });
    c.closePath();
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
      c.fillStyle = j % 3 === 0 ? '#233e60' : '#101d35';
      c.globalAlpha = 0.96 * t;
      c.fill();
    }
    trace(ring(d.r, d.z0), d.lip, 0.4 * t, 0.75, 0, t);
    shape(v);
    const g = c.createLinearGradient(X - S * 0.62, Y - S * 0.48, X + S * 0.66, Y + S * 0.53);
    g.addColorStop(0, i === 2 ? '#24517a' : '#223852');
    g.addColorStop(0.52, d.top);
    g.addColorStop(1, i === 2 ? '#0b213f' : '#111b33');
    c.globalAlpha = 0.96 * t;
    c.fillStyle = g;
    c.fill();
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
    stroke(col, 0.15 * boost, 6.6);
    stroke(col, 0.93 * boost, 1.6);
    if (head >= 0 && head <= 1) point(at(w, head), 1.8, ice, boost);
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
    c.drawImage(sky, 0, 0, W, H);
    for (const [x, y, a, b, f] of stars) {
      const s = 0.41 + b * b * 0.95,
        drift = clock * (0.09 + 0.055 * b) + TAU * f;
      c.globalAlpha = 0.12 + 0.48 * a * a;
      c.fillStyle = f < 0.21 ? '#bdaee0' : '#a8c6f4';
      c.fillRect(x * W + (2 + 5 * b) * Math.sin(drift + 4 * y), y * H + (1.6 + 3 * b) * Math.cos(drift + 5 * x), s, s);
    }
    lift = 0.08 + 0.92 * stage(0.46, 1.5);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const ext = stage(0.02, 1.22),
      pins = stage(0.32, 1.1),
      lid = stage(0.96, 1.22),
      mark = stage(1.23, 1.03);
    const phase = change < 1.1 ? change / 1.1 : ((clock + 1.37) % 3.5) / 2.85,
      strength = ext * (change < 1.1 ? 1 : 0.76);
    for (const w of wires) {
      const live = w === active,
        related = w.g === group,
        col = palette[w.g];
      if (path(w.track, 0, ext)) {
        if (live) {
          stroke('#4589ff', 0.17 * ext, 7.5);
          stroke(col, 0.3 * ext, 3.3);
        }
        stroke(col, ext * (live ? 0.97 : related ? 0.48 : 0.29), live ? 1.38 : 0.82);
      }
      if (ext > 0.1) {
        const [x, y] = pos(w.terminal);
        c.globalAlpha = ext * (live ? 0.93 : related ? 0.54 : 0.38);
        c.strokeStyle = live ? ice : col;
        c.lineWidth = live ? 1.18 : 0.82;
        c.beginPath();
        c.ellipse(x, y, live ? 4.8 : 2.7, live ? 2.9 : 1.48, 0, 0, TAU);
        c.stroke();
      }
      if (related && !live && ext === 1) {
        const t = (clock * 0.135 + w.phase) % 1;
        trace(w.track, col, 0.37, 0.98, Math.max(0, t - 0.11), t);
      }
    }
    if (ext > 0.26) {
      const [x, y] = pos(active.terminal);
      c.globalAlpha = 1;
      fog(c, x, y, 15, 9, '70,137,255', ext * 0.4);
      signal(active.track, ice, phase, [0, 0.58], strength);
    }
    for (const w of wires) {
      const k = w === active ? 1 : w.g === group ? 0.65 : 0.38;
      trace(w.pin, '#97b6d4', k * pins, Math.max(1.05, S * 0.018), 0, pins);
    }
    deck(decks[0], 0, stage(0.36, 1.24));
    deck(decks[1], 1, stage(0.57, 1.3));
    for (const w of wires) {
      const live = w === active,
        t = stage(0.69, 1.19);
      if (path(w.lead, 0, t)) {
        if (live) stroke(ice, 0.105 * t, 5);
        stroke(live ? ice : palette[w.g], t * (live ? 1 : w.g === group ? 0.56 : 0.27), live ? 1.65 : 0.86);
      }
      if (t > 0.5) point(w.lead.pts[0], Math.max(0.7, S * 0.008), palette[w.g], 0.64 * t);
    }
    if (pins > 0.4) {
      signal(active.pin, ice, phase, [0.58, 0.72], strength);
      signal(active.lead, ice, phase, [0.72, 1], strength);
    }
    for (const p of viaPads)
      if (pins > 0.4) {
        const w = wire([
          [p[0], p[1] - 0.03, p[2]],
          [p[0], p[1] + 0.045, p[2]],
        ]);
        trace(w, '#85aaca', pins * 0.72, Math.max(1.2, S * 0.024));
      }
    deck(decks[2], 2, lid);
    if (lid > 0.1) {
      c.save();
      shape(seams[1].pts);
      c.clip();
      const [x, y] = pos([0, 0, 0.319]);
      c.globalAlpha = 1;
      fog(c, x, y, S * 0.53, S * 0.24, '56,128,233', lid * 0.36);
      c.restore();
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
    c.globalCompositeOperation = 'lighter';
    for (const g of grain) {
      const m = ease((age - g.start) / g.travel),
        slide = 0.41 * Math.sin(clock * (0.63 + 0.39 * g.b) + g.tw),
        [tx, ty] = pos(g.p.map((x, i) => x + g.tangent[i] * slide)),
        bx = W * (g.a * 1.1 - 0.05),
        by = H * (0.68 - 0.35 * g.a + 0.1 * Math.sin(g.a * 8)) + (g.b - 0.5) * H * 0.42;
      const curl = Math.sin(Math.PI * m) * (1 - m),
        x = mix(bx, tx, m) + S * curl * 0.42 * Math.sin(g.tw + 2.7 * m),
        y = mix(by, ty, m) + S * curl * 0.43 * Math.cos(g.tw + 3.4 * m);
      c.fillStyle = g.col;
      c.globalAlpha = g.dim * (0.35 + 0.59 * m) * (0.85 + 0.15 * Math.sin(clock * 0.91 + g.tw));
      const s = g.r * (W < 430 ? 0.82 : 1);
      c.fillRect(x - s / 2, y - s / 2, s, s);
    }
    const ink = logoCloud(),
      flash = phase > 0.81 && phase < 1.18 ? Math.sin((Math.PI * (phase - 0.81)) / 0.37) : 0,
      cell = Math.max(0.6, Math.min(1.47, S * 0.0117));
    const fuse = stage(1.38, 0.83);
    imprint(outgoing, 0.66 * fuse * (1 - ease(change / 0.3)));
    imprint(art, (0.66 + 0.1 * flash) * fuse * ease((change - 0.44) / 0.34));
    ink.forEach((p, i) => {
      const t = ease((age - 1.1 - 0.59 * (i / ink.length)) / 0.68);
      if (!t) return;
      const xy = pos(p),
        s = cell;
      c.fillStyle = i % 4 ? '#a5e0ff' : '#c6caff';
      c.globalAlpha = (0.43 + 0.23 * flash) * t;
      c.fillRect(xy[0] - s / 2, xy[1] - s * 0.4, s, s * 0.8);
    });
    c.globalCompositeOperation = 'source-over';
    if (mark > 0.12) {
      const [x, y] = pos(active.terminal),
        name = active.name;
      c.font = '14px Scada, Segoe UI, sans-serif';
      const tw = c.measureText(name).width,
        left = x < X;
      const lx = Math.max(12, Math.min(W - tw - 12, left ? x - tw - 13 : x + 13)),
        ly = Math.max(54, Math.min(H - 46, y - 12));
      const elbow = left ? lx + tw + 3 : lx - 3;
      c.globalAlpha = 0.62 * mark;
      c.strokeStyle = '#9dccff';
      c.lineWidth = 0.85;
      c.beginPath();
      c.moveTo(x, y - 3);
      c.lineTo(x + (left ? -5 : 5), ly + 3);
      c.lineTo(elbow, ly + 3);
      c.stroke();
      c.globalAlpha = mark;
      c.fillStyle = '#e1edff';
      c.textAlign = 'left';
      c.fillText(name, lx, ly);
    }
    c.globalAlpha = 1;
  }
  function resize(width, height, ratio) {
    W = width;
    H = height;
    D = ratio;
    canvas.width = Math.round(W * D);
    canvas.height = Math.round(H * D);
    const all = [...wires.flatMap((w) => w.track.pts), ...ring(0.8, 0.33).pts].map((p) => plane(...p));
    const xs = all.map((p) => p[0]),
      ys = all.map((p) => p[1]),
      a = Math.min(...xs),
      b = Math.max(...xs),
      u = Math.min(...ys),
      v = Math.max(...ys);
    const margin = W < 440 ? 16 : 37,
      top = W < 440 ? 59 : 47,
      bot = 43;
    S = Math.min((W - 2 * margin) / (b - a), (H - top - bot) / (v - u));
    X = W / 2 - (S * (a + b)) / 2;
    Y = (H + top - bot) / 2 - (S * (u + v)) / 2;
    plate();
  }

  return {
    resize,
    draw(dt, reduced) {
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
    select(g, i, immediate) {
      const next = banks[g][i];
      if (next !== active) {
        from = logoCloud();
        outgoing = change > 0.6 ? art : null;
        art = logoArt(next.name);
        to = art.points;
        change = immediate ? 5 : 0;
      }
      group = g;
      active = next;
      if (immediate) age = 4;
    },
    replay() {
      age = 0.12;
      clock = 0;
      change = 5;
      from = to;
    },
  };
}
