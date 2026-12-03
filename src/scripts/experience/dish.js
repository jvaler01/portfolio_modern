/** Paint the approved projected dish, its independent fixed mount, and six orbital beacons.
 * @param {HTMLCanvasElement} canvas
 * @param {CanvasRenderingContext2D} ctx
 * @param {string[]} labels
 * @param {number} initialStage
 */
import { carrierAlpha, carrierSize, inkColor, SPLIT } from '../transit/crossing.js';
import { COUNT } from '../transit/handoff.js';

export function createDish(canvas, ctx, labels, initialStage) {
  let selected = initialStage,
    aim = initialStage,
    startAim = initialStage;
  let turn = 1,
    age = 0.12,
    life = 0;
  const PI = Math.PI,
    TAU = 2 * PI,
    sat = (x) => Math.min(1, Math.max(0, x)),
    smooth = (x) => ((x = sat(x)), x * x * (3 - 2 * x));
  let seed = 745113;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const colors = ['#9b95fa', '#d38aff', '#f4d7ff', '#8aaeff', '#bde9ff'];
  const paths = [],
    grains = [];
  // The canvas may span more than the dish's field (so crossing stars stay visible anywhere on screen):
  // ox, oy place the field's origin inside it, CW x CH is its full size.
  let ox = 0,
    oy = 0,
    CW = 1,
    CH = 1,
    landing = null;
  let W = 1,
    H = 1,
    R = 1,
    vx = 0,
    vy = 0,
    dpr = 1,
    cx = 1,
    cy = 0;
  const starAt = (s) => {
    const t = s / (labels.length - 1);
    return [
      W * (0.447 + (0.476 * Math.sin(1.19 * t)) / Math.sin(1.19)),
      H * (0.125 + 0.44 * t * t + 0.029 * t),
    ];
  };
  // Orthographic projection of a paraboloid: the rear rim and the near lip stay distinct as the mount turns.
  const dish = (r, a) => [0.48 * r * r + 0.36 * r * Math.sin(a), r * Math.cos(a)];
  const line = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const add = (fn, opt = {}) => {
    const {
      fixed = false,
      ink = 1,
      alpha = 0.35,
      weight = 0.7,
      time = 0.6,
      duration = 1.6,
      count = 18,
      steps = 36,
    } = opt;
    const pts = Array.from({ length: steps + 1 }, (_, i) => fn(i / steps));
    paths.push({ fixed, ink, alpha, weight, time, duration, pts });
    for (let i = 0; i < count; i++) {
      const t = (i + rand()) / count,
        [x, y] = fn(t);
      grains.push({
        x,
        y,
        fixed,
        ink: rand() < 0.16 ? 2 : ink,
        delay: Math.max(0, time - 0.51 + t * duration * 0.86 + 0.32 * rand()),
        span: 0.94 + 0.48 * rand(),
        s: 0.49 + rand() ** 2 * 0.9,
        brightness: 0.42 + 0.53 * rand(),
        w: rand() * TAU,
        ox: rand(),
        oy: rand(),
        bend: (rand() - 0.5) * 1.3,
      });
    }
  };
  const strut = (a, b, opt) => add((t) => line(a, b, t), opt);
  const leg = {
    fixed: true,
    ink: 3,
    alpha: 0.57,
    weight: 0.85,
    time: 0.19,
    duration: 0.85,
    count: 22,
    steps: 14,
  };
  [
    [
      [-0.56, 0.84],
      [-0.16, 0.19],
    ],
    [
      [0.3, 0.84],
      [-0.09, 0.2],
    ],
    [
      [-0.48, 0.78],
      [0.16, 0.63],
    ],
    [
      [0.19, 0.66],
      [-0.29, 0.43],
    ],
    [
      [-0.32, 0.81],
      [-0.08, 0.24],
    ],
    [
      [-0.12, 0.23],
      [-0.022, 0],
    ],
  ].forEach((p) => strut(...p, leg));
  add((t) => [-0.12 + 0.55 * Math.cos(t * TAU), 0.85 + 0.078 * Math.sin(t * TAU)], {
    ...leg,
    alpha: 0.47,
    count: 44,
    steps: 52,
  });
  add((t) => [-0.12 + 0.45 * Math.cos(t * TAU), 0.88 + 0.044 * Math.sin(t * TAU)], {
    ...leg,
    alpha: 0.22,
    count: 30,
  });
  add((t) => [-0.08 + 0.115 * Math.cos(t * TAU), 0.115 + 0.084 * Math.sin(t * TAU)], {
    ...leg,
    ink: 1,
    alpha: 0.72,
    weight: 1.04,
    count: 26,
  });
  for (let k = 0; k < 26; k++) {
    const a = (TAU * k) / 26;
    add((t) => dish(t, a), {
      ink: k % 5 === 0 ? 3 : 1,
      alpha: 0.3 + 0.18 * (0.5 + 0.5 * Math.sin(a)),
      weight: k % 5 === 0 ? 0.97 : 0.66,
      time: 0.38 + 0.3 * (1 + Math.cos(a)),
      duration: 1.55,
      count: 23,
      steps: 30,
    });
  }
  for (let k = 1; k <= 10; k++) {
    const r = k / 10,
      lip = k === 10;
    add((t) => dish(r, TAU * t), {
      ink: lip ? 1 : k % 4 === 0 ? 3 : 1,
      alpha: lip ? 0.92 : 0.21 + 0.12 * r,
      weight: lip ? 1.38 : 0.7,
      time: 0.46 + 0.9 * r,
      duration: lip ? 1.12 : 1.04,
      count: lip ? 158 : Math.round(20 + 33 * r),
      steps: 66,
    });
  }
  add(
    (t) => {
      const a = TAU * t,
        [x, y] = dish(0.982, a);
      return [x - 0.032, y];
    },
    { ink: 3, alpha: 0.6, weight: 0.94, time: 1.48, duration: 0.98, count: 98, steps: 74 },
  );
  // A loose bundle of plasma catches at the near lip, opening back into distinct strands at either end.
  for (let k = 0; k < 5; k++)
    add(
      (t) => {
        const a = 2.15 + 3.46 * t + 0.038 * k,
          wave = Math.sin(PI * t),
          r = 0.966 + 0.085 * wave + 0.013 * Math.sin(10 * t + 0.77 * k);
        const [x, y] = dish(r, a);
        return [
          x + wave * (0.032 * Math.sin(9 * t + 0.86 * k) + 0.009 * k),
          y + 0.015 * wave * Math.sin(16 * t + 0.6 * k),
        ];
      },
      {
        ink: k % 3 === 0 ? 3 : 1,
        alpha: 0.26 + 0.055 * (k % 3),
        weight: 1.1,
        time: 1.34 + 0.055 * k,
        duration: 1.35,
        count: 42,
        steps: 54,
      },
    );
  const feed = [1.11, 0];
  [-0.52, 1.58, 3.67].forEach((a, i) =>
    strut(dish(0.94, a), feed, {
      ink: i === 0 ? 4 : 3,
      alpha: i === 0 ? 0.76 : 0.5,
      weight: i === 0 ? 1.12 : 0.9,
      time: 1.48,
      duration: 0.98,
      count: 30,
    }),
  );
  strut([1.04, 0], [1.23, 0], { ink: 4, alpha: 0.94, weight: 1.8, time: 1.89, duration: 0.53, count: 16 });
  add((t) => [1.16 + 0.023 * Math.sin(t * TAU), 0.057 * Math.cos(t * TAU)], {
    ink: 2,
    alpha: 0.87,
    time: 1.92,
    duration: 0.62,
    count: 19,
    steps: 22,
  });
  for (let i = 0; i < 320; i++) {
    const r = Math.sqrt(rand()),
      a = TAU * rand(),
      [x, y] = dish(r, a);
    grains.push({
      x: x + (rand() - 0.5) * 0.021,
      y: y + (rand() - 0.5) * 0.013,
      fixed: false,
      ink: rand() < 0.34 ? 3 : 1,
      delay: 0.32 + 0.8 * r + 0.34 * rand(),
      span: 1.3,
      s: 0.42 + 0.46 * rand(),
      brightness: 0.2 + 0.39 * rand(),
      w: rand() * TAU,
      ox: rand(),
      oy: rand(),
      bend: (rand() - 0.5) * 1.3,
    });
  }
  const pos = (x, y, fixed) =>
    fixed ? [vx + R * x, vy + R * y] : [vx + R * (x * cx - y * cy), vy + R * (x * cy + y * cx)];
  function haze(c, x, y, rx, ry, rgb, power) {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, 'rgba(' + rgb + ',' + power + ')');
    g.addColorStop(0.45, 'rgba(' + rgb + ',' + power * 0.47 + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  function spark(x, y, r, ink, alpha) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  // While crossing stars land, the arc lights up as they reach it.
  const arcLight = () => (landing ? smooth((age - 0.35) / 0.8) : 1);
  function beacons() {
    const light = arcLight();
    ctx.lineWidth = 0.78;
    ctx.strokeStyle = '#ac9adb';
    ctx.globalAlpha = 0.43 * light;
    ctx.beginPath();
    for (let j = 0; j <= 60; j++) {
      const p = starAt(((labels.length - 1) * j) / 60);
      if (!j) ctx.moveTo(...p);
      else ctx.lineTo(...p);
    }
    ctx.stroke();
    for (let i = 0; i < labels.length; i++) {
      const [x, y] = starAt(i),
        chosen = i === selected,
        size = chosen ? 3.05 : 2.25;
      if (chosen) {
        ctx.globalAlpha = light;
        haze(ctx, x, y, 19, 19, '151,113,234', 0.41);
        ctx.globalAlpha = 0.78 * light;
        ctx.strokeStyle = colors[3];
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(x, y, 7.4, 0, TAU);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - 11.2, y);
        ctx.lineTo(x - 8.3, y);
        ctx.moveTo(x + 8.3, y);
        ctx.lineTo(x + 11.2, y);
        ctx.stroke();
        const label = labels[i];
        ctx.globalAlpha = 0.98 * light;
        ctx.fillStyle = '#dfd5ef';
        ctx.font = '13px Scada, sans-serif';
        const right = x + 11 + ctx.measureText(label).width > W - 7;
        ctx.textAlign = right ? 'right' : 'left';
        ctx.fillText(label, x + (right ? -9 : 9), y - 13);
      }
      spark(x, y, size, chosen ? '#fbeaff' : '#c4beda', (chosen ? 0.97 : 0.87) * light);
    }
  }
  function draw() {
    if (!ctx || W <= 1) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    // The night and its stars belong to the shared galaxy behind the page; the dish keeps only its own light.
    ctx.clearRect(0, 0, CW, CH);
    ctx.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
    beacons();
    const target = starAt(aim),
      dx = target[0] - vx,
      dy = target[1] - vy,
      len = Math.hypot(dx, dy);
    cx = dx / len;
    cy = dy / len;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'lighter';
    const fieldGlow = smooth((age - 0.21) / 1.9);
    ctx.globalAlpha = 1;
    haze(ctx, vx + 0.2 * R * cx, vy + 0.2 * R * cy, R * 1.14, R * 0.88, '115,69,178', 0.13 * fieldGlow);
    for (const l of paths) {
      const t = smooth((age - l.time) / l.duration);
      if (t <= 0) continue;
      const end = (l.pts.length - 1) * t,
        full = Math.floor(end);
      ctx.beginPath();
      for (let j = 0; j <= full; j++) {
        const p = l.pts[j],
          xy = pos(p[0], p[1], l.fixed);
        if (!j) ctx.moveTo(...xy);
        else ctx.lineTo(...xy);
      }
      if (full < l.pts.length - 1) {
        const p = line(l.pts[full], l.pts[full + 1], end - full);
        ctx.lineTo(...pos(p[0], p[1], l.fixed));
      }
      ctx.strokeStyle = colors[l.ink];
      const weight = l.weight * (W < 420 ? 0.88 : 1);
      if (l.weight >= 0.94) {
        ctx.lineWidth = weight * 8.6;
        ctx.globalAlpha = l.alpha * 0.054;
        ctx.stroke();
        ctx.lineWidth = weight * 3.4;
        ctx.globalAlpha = l.alpha * 0.17;
        ctx.stroke();
      }
      ctx.lineWidth = weight;
      ctx.globalAlpha = l.alpha;
      ctx.stroke();
    }
    const scale = W < 420 ? 0.78 : 1;
    grains.forEach((g, n) => {
      let [x, y] = pos(g.x, g.y, g.fixed);
      // A landing grain leaves its crossing star sooner, from exactly where that star was, in its color and size.
      const land = landing?.grains[n],
        t = land ? smooth((age - landing.at - g.delay * 0.42) / (g.span * 0.8)) : smooth((age - g.delay) / g.span);
      if (t < 1) {
        const fromX = land ? land[0] : W * (0.02 + 0.72 * g.ox),
          fromY = land ? land[1] : H * (0.78 - 0.42 * g.ox + 0.095 * Math.sin(7 * g.ox)) + (g.oy - 0.5) * H * 0.34,
          curl = Math.sin(PI * t) * (1 - t);
        x = fromX + (x - fromX) * t + R * curl * (g.bend + 0.28 * Math.sin(g.w + 2 * t));
        y = fromY + (y - fromY) * t + R * curl * (0.44 * Math.cos(g.w + 2.6 * t));
      }
      const flick = 0.86 + 0.14 * Math.sin(life * 1.08 + g.w),
        settled = g.brightness * (0.2 + 0.8 * t) * flick,
        size = g.s * scale;
      if (land) {
        ctx.fillStyle = t < 0.5 ? land[2] : colors[g.ink];
        ctx.globalAlpha = land[3] + (settled - land[3]) * t;
        const s = land[4] + (size - land[4]) * t;
        ctx.fillRect(x - s * 0.5, y - s * 0.5, s, s);
        return;
      }
      ctx.fillStyle = colors[g.ink];
      ctx.globalAlpha = settled;
      ctx.fillRect(x - size * 0.5, y - size * 0.5, size, size);
    });
    // The upper current's stars fly to the beacons' arc and dissolve into it as it lights.
    for (const a of landing?.arc ?? []) {
      const t = smooth((age - landing.at - a.delay) / a.span);
      if (t >= 1) continue;
      const e = 1 - (1 - t) ** 3,
        lift = Math.sin(PI * e) * R * 0.18;
      ctx.fillStyle = a.ink;
      ctx.globalAlpha = a.alpha * (1 - t * t);
      const s = a.size * (1 - 0.4 * t);
      ctx.fillRect(a.from[0] + (a.to[0] - a.from[0]) * e - s / 2, a.from[1] + (a.to[1] - a.from[1]) * e - lift - s / 2, s, s);
    }
    const flow = smooth((age - 1.94) / 0.84);
    if (flow) {
      for (let k = 0; k < 16; k++) {
        const ring = k < 3,
          a = ring ? (life * (0.38 + 0.08 * k) + 2.22 * k) % TAU : (((k * 5) % 26) * TAU) / 26;
        const t = (life * (0.13 + 0.012 * (k % 3)) + k * 0.193) % 1,
          r = ring ? 1 : t,
          energy = (ring ? 0.74 : Math.sin(PI * t)) * flow;
        ctx.beginPath();
        for (let j = 0; j <= 7; j++) {
          const off = (7 - j) / 7,
            q = dish(ring ? 1 : Math.max(0, r - 0.1 * off), ring ? a - 0.2 * off : a),
            pt = pos(q[0], q[1], false);
          if (!j) ctx.moveTo(...pt);
          else ctx.lineTo(...pt);
        }
        ctx.strokeStyle = ring ? colors[2] : colors[3];
        ctx.lineWidth = ring ? 1.4 : 1;
        ctx.globalAlpha = 0.6 * energy;
        ctx.stroke();
        const q = dish(r, a),
          [px, py] = pos(q[0], q[1], false);
        spark(px, py, ring ? 1.22 : 0.88, colors[4], energy);
      }
    }
    const on = smooth((age - 2.27) / 0.78),
      [hx, hy] = pos(1.23, 0, false);
    if (on) {
      const reach = Math.max(0, len - 1.23 * R - 8);
      for (let i = 0; i < 3; i++) {
        const p = (((life / 4.7 + i / 3) % 1) + 1) % 1,
          hop = reach * p,
          spread = R * (0.038 + 0.091 * p),
          bloom = on * Math.sin(PI * p) ** 0.84;
        const x = hx + cx * hop,
          y = hy + cy * hop;
        ctx.strokeStyle = i === 1 ? colors[1] : colors[4];
        ctx.globalAlpha = bloom * 0.64;
        ctx.lineWidth = 0.86;
        ctx.beginPath();
        ctx.moveTo(x + cy * spread, y - cx * spread);
        ctx.quadraticCurveTo(
          x + cx * spread * 0.63,
          y + cy * spread * 0.63,
          x - cy * spread,
          y + cx * spread,
        );
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      haze(ctx, hx, hy, R * 0.1, R * 0.1, '129,184,255', 0.54 * on);
      spark(hx, hy, Math.max(1.7, R * 0.019), colors[4], on);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  function resize(width, height, density, frame = { x: 0, y: 0, w: width, h: height }) {
    W = width;
    H = height;
    if (W <= 1 || H <= 1) return;
    dpr = density;
    ox = -frame.x;
    oy = -frame.y;
    CW = frame.w;
    CH = frame.h;
    canvas.width = Math.round(CW * dpr);
    canvas.height = Math.round(CH * dpr);
    R = Math.min(W * 0.225, H * 0.355);
    vx = W * 0.335;
    vy = H * 0.572;
  }

  // Viewport pixels -> this scene's coordinates, through the canvas's place on screen.
  const toScene = ([x, y]) => {
    const box = canvas.getBoundingClientRect();
    return [x - box.left - ox, y - box.top - oy];
  };
  const toViewport = ([x, y]) => {
    const box = canvas.getBoundingClientRect();
    return [x + box.left + ox, y + box.top + oy];
  };
  return {
    resize,
    // Crossing stars in viewport pixels: the first SPLIT become the dish's grains, the rest fly to the arc.
    arrive(points) {
      if (points?.length !== COUNT) return;
      age = 0.12;
      life = 0;
      const dish = points.slice(0, SPLIT),
        arc = points.slice(SPLIT);
      landing = {
        // The landing's own clock starts at the seam, whatever the intro's age.
        at: age,
        grains: grains.map((_, n) => {
          const k = n % dish.length,
            [x, y] = toScene(dish[k]);
          // Only the first grain of each star shows at the seam; the others emerge from it as they part.
          return [x, y, inkColor(dish[k][2]), n < dish.length ? carrierAlpha(k) : 0, carrierSize(k)];
        }),
        arc: arc.map((point, j) => {
          const i = SPLIT + j;
          return {
            from: toScene(point),
            to: starAt(((labels.length - 1) * (j + 0.5)) / arc.length),
            ink: inkColor(point[2]),
            alpha: carrierAlpha(i),
            size: carrierSize(i),
            delay: 0.04 + 0.34 * (j / arc.length),
            span: 0.85,
          };
        }),
      };
    },
    // Leaving: grains evenly across the dish, then points along the arc, in viewport pixels.
    carriers() {
      const out = [];
      for (let i = 0; i < SPLIT; i++) {
        const g = grains[Math.floor(((i + 0.5) * grains.length) / SPLIT)];
        out.push([...toViewport(pos(g.x, g.y, g.fixed)), parseInt(colors[g.ink].slice(1), 16)]);
      }
      for (let j = 0; j < COUNT - SPLIT; j++) {
        const s = ((labels.length - 1) * (j + 0.5)) / (COUNT - SPLIT);
        out.push([...toViewport(starAt(s)), parseInt(colors[j % 3 ? 4 : 3].slice(1), 16)]);
      }
      return out;
    },
    select(index, snap) {
      startAim = aim;
      selected = index;
      turn = snap ? 1 : 0;
      if (snap) aim = index;
    },
    replay() {
      landing = null;
      age = 0.12;
      life = 0;
      aim = selected;
      turn = 1;
    },
    draw(dt, reduced) {
      if (reduced) {
        age = 4;
        life = 1.65;
        turn = 1;
      } else {
        age += dt;
        life += dt;
        turn = Math.min(1, turn + dt / 0.78);
      }
      aim = startAim + (selected - startAim) * smooth(turn);
      draw();
    },
  };
}
