/** Paint the approved projected dish, its independent fixed mount, and six orbital beacons.
 * @param {HTMLCanvasElement} canvas
 * @param {CanvasRenderingContext2D} ctx
 * @param {string[]} labels
 * @param {number} initialStage
 */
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
  const normal = () => Math.sqrt(-2 * Math.log(Math.max(0.000001, rand()))) * Math.cos(TAU * rand());
  const colors = ['#9b95fa', '#d38aff', '#f4d7ff', '#8aaeff', '#bde9ff'];
  const paths = [],
    grains = [],
    dust = [],
    sky = document.createElement('canvas');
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
  for (let i = 0; i < 1160; i++) dust.push([rand(), normal(), rand(), rand(), rand()]);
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
  function skyPlate() {
    sky.width = canvas.width;
    sky.height = canvas.height;
    const c = sky.getContext('2d');
    c.scale(dpr, dpr);
    c.fillStyle = '#090c19';
    c.fillRect(0, 0, W, H);
    haze(c, W * 0.36, H * 0.51, W * 0.53, H * 0.62, '62,38,96', 0.6);
    haze(c, W * 0.65, H * 0.41, W * 0.47, H * 0.32, '43,55,106', 0.32);
    const pan = (t) => 0.79 - 0.5 * t + 0.067 * Math.sin(t * 7.7 + 0.3);
    for (let k = 0; k < dust.length; k++) {
      const [x, n, b, p, j] = dust[k];
      const fog = k < 820,
        px = x * W,
        py = (fog ? pan(x) + n * (0.033 + 0.076 * (1 - x)) : p) * H;
      c.globalAlpha = fog ? 0.07 + 0.27 * b : 0.14 + 0.57 * b;
      c.fillStyle = fog ? (j < 0.57 ? '#9b84cb' : '#7896d2') : j < 0.4 ? '#e8cfea' : '#c3d6fc';
      const s = (fog ? 0.46 : 0.63) + 0.95 * p * p;
      c.fillRect(px, py, s, s);
      if (!fog && b > 0.96 && j > 0.54) {
        c.globalAlpha = 0.22;
        c.fillRect(px - 1.6, py + 0.48, 4.9, 0.55);
        c.fillRect(px + 0.5, py - 1.5, 0.55, 4.8);
      }
    }
    c.globalAlpha = 1;
    const g = c.createLinearGradient(0, H * 0.82, 0, H);
    g.addColorStop(0, 'rgba(9,12,25,0)');
    g.addColorStop(1, '#090c19');
    c.fillStyle = g;
    c.fillRect(0, H * 0.82, W, H * 0.18);
  }
  function spark(x, y, r, ink, alpha) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  function beacons() {
    ctx.lineWidth = 0.78;
    ctx.strokeStyle = '#ac9adb';
    ctx.globalAlpha = 0.43;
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
        ctx.globalAlpha = 1;
        haze(ctx, x, y, 19, 19, '151,113,234', 0.41);
        ctx.globalAlpha = 0.78;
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
        ctx.globalAlpha = 0.98;
        ctx.fillStyle = '#dfd5ef';
        ctx.font = '13px Scada, sans-serif';
        const right = x + 11 + ctx.measureText(label).width > W - 7;
        ctx.textAlign = right ? 'right' : 'left';
        ctx.fillText(label, x + (right ? -9 : 9), y - 13);
      }
      spark(x, y, size, chosen ? '#fbeaff' : '#c4beda', chosen ? 0.97 : 0.87);
    }
  }
  function draw() {
    if (!ctx || W <= 1) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(sky, 0, 0, W, H);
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
    for (const g of grains) {
      let [x, y] = pos(g.x, g.y, g.fixed);
      const t = smooth((age - g.delay) / g.span);
      if (t < 1) {
        const fromX = W * (0.02 + 0.72 * g.ox),
          fromY = H * (0.78 - 0.42 * g.ox + 0.095 * Math.sin(7 * g.ox)) + (g.oy - 0.5) * H * 0.34,
          curl = Math.sin(PI * t) * (1 - t);
        x = fromX + (x - fromX) * t + R * curl * (g.bend + 0.28 * Math.sin(g.w + 2 * t));
        y = fromY + (y - fromY) * t + R * curl * (0.44 * Math.cos(g.w + 2.6 * t));
      }
      const flick = 0.86 + 0.14 * Math.sin(life * 1.08 + g.w);
      ctx.fillStyle = colors[g.ink];
      ctx.globalAlpha = g.brightness * (0.2 + 0.8 * t) * flick;
      const size = g.s * scale;
      ctx.fillRect(x - size * 0.5, y - size * 0.5, size, size);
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

  function resize(width, height, density) {
    W = width;
    H = height;
    if (W <= 1 || H <= 1) return;
    dpr = density;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    R = Math.min(W * 0.225, H * 0.355);
    vx = W * 0.335;
    vy = H * 0.572;
    skyPlate();
  }

  return {
    resize,
    select(index, snap) {
      startAim = aim;
      selected = index;
      turn = snap ? 1 : 0;
      if (snap) aim = index;
    },
    replay() {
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
