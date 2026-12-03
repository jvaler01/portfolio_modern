import { arrivalPoints } from '../transit/handoff.js';
import { createMotion } from '../motion';
import { clamp, finish, seeded, start, study } from './pieces.js';
import { makePortrait } from './portrait.js';

export function mountAbout(root) {
    const stage = root.querySelector('[data-scene="about"]'), image = stage.querySelector('img');
    const sky = stage.querySelector('[data-sky]'), front = stage.querySelector('[data-tiles]');
    const bg = sky.getContext('2d'), fg = front.getContext('2d');
    if (!bg || !fg) return;
    const controls = root.querySelector('[data-transport]'), replay = controls.querySelector('[data-replay]');
    const status = root.querySelector('[data-status]');
    const noise = seeded(9012);
    const dust = Array.from({length: 138}, () => [noise(), noise(), noise(), noise()]);
    const motes = Array.from({length: 300}, (_, i) => ({
        u: noise(), lane: noise() + noise() - 1, side: i % 2 ? 1 : -1,
        phase: noise() * 2 * Math.PI, bright: noise(), size: .6 + 1.55 * noise(),
    }));
    let w, h, center, small, paint, lastTime, staticStudy = false, previousReduced;
    let time = arrivalPoints() ? finish : start, ambient = 0;

    function resize(width, height, dpr) {
        w = width; h = height; small = w <= 600; center = w * (small ? .5 : .68);
        for (const layer of [sky, front]) {
            layer.width = Math.round(w * dpr); layer.height = Math.round(h * dpr);
        }
        bg.setTransform(dpr, 0, 0, dpr, 0, 0);
        paint = makePortrait(front, image, w, h, dpr, center, small); lastTime = undefined;
    }
    function atmosphere() {
        bg.clearRect(0, 0, w, h);
        for (const [x, y, a, b] of dust) {
            bg.fillStyle = b > .62 ? '#c5c6e7' : '#9dafd1'; bg.globalAlpha = .13 + a * .26;
            bg.fillRect(x*w + Math.sin(ambient*.16 + 6*b)*1.6, y*h + Math.cos(ambient*.18 + a*9)*1.15,
                .62 + a*.72, .62 + a*.72);
        }
        const spread = Math.min(w * .68, h * 1.18), charge = .26 + .25 * Math.sin(Math.PI * clamp((time-start)/(finish-start)));
        for (let i = 0; i < (small ? 184 : motes.length); i++) {
            const { u, lane, side, phase, bright, size } = motes[i];
            const x = center + side * ((.24 + .75*u) * spread + Math.sin(ambient*.24 + phase) * 2);
            const warp = Math.sin(5.3*u + ambient*.33 + side*.45);
            const y = h*(.655 + (.041 + .038*u)*warp - .098*u + lane*(.037 + .075*u)) + .95*Math.sin(ambient*.4+phase);
            bg.fillStyle = side < 0 ? '#a4d9fd' : '#c3acf5';
            bg.globalAlpha = (.16 + .63*bright) * (1 - u*.68) * charge;
            bg.fillRect(x, y, size, size);
        }
        bg.globalAlpha = 1;
    }
    function draw(delta, reduced) {
        if (!paint) return;
        if (previousReduced !== reduced) {
            staticStudy = false;
            replay.textContent = reduced ? 'Ver paso intermedio' : 'Reconstruir retrato';
            previousReduced = reduced;
        }
        time = reduced ? (staticStudy ? study : finish) : Math.min(finish, time + delta / 1.2);
        ambient += delta;
        atmosphere();
        if (time !== lastTime) { paint(time); lastTime = time; }
    }

    function begin() {
        const clock = createMotion(stage, { resize, draw, pauseButton: controls.querySelector('[data-pause]') });
        if (clock.paused) { time = finish; clock.render(); }
        controls.hidden = false; stage.classList.add('painted');
        replay.addEventListener('click', () => {
            if (clock.reduced) {
                staticStudy = !staticStudy;
                replay.textContent = staticStudy ? 'Ver retrato terminado' : 'Ver paso intermedio';
                status.textContent = staticStudy ? 'Ensamblaje a medio formar.' : 'Retrato terminado.';
            } else {
                time = start; ambient = 0; clock.setPaused(false);
                status.textContent = 'Reconstrucción iniciada.';
            }
            clock.render();
        });
    }
    if (image.complete && image.naturalWidth) begin();
    else image.addEventListener('load', begin, {once: true});
}
