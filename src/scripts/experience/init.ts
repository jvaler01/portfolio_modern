import { arrivalPoints } from '../transit/handoff.js';
import { galaxyArrival, landingIn, liveScenes, POSES } from '../transit/crossing.js';
import { createGalaxy, frames } from '../entry/galaxy.js';
import { createMotion } from '../motion';
import { createDish } from './dish.js';
import { fitGround } from './ground.js';
import { bindStages, initialStage } from './stages';

export function initExperience(root: HTMLElement) {
    const field = root.querySelector<HTMLElement>('.dish-field');
    const canvas = field?.querySelector('canvas');
    const context = canvas?.getContext('2d');
    const rail = root.querySelector<HTMLElement>('.career-rail');
    const playback = root.querySelector<HTMLElement>('.dish-playback');
    const replay = playback?.querySelector<HTMLButtonElement>('[data-replay]');
    const pause = playback?.querySelector<HTMLButtonElement>('[data-pause]');
    const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-station]'));
    const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-record]'));
    if (!field || !canvas || !context || !rail || !playback || !replay || !pause ||
        !buttons.length || panels.length !== buttons.length) return;

    const dish = createDish(canvas, context, buttons.map(button => button.dataset.start!), initialStage);
    // The shared galaxy is the page's ground; it runs on the dish's clock so one pause stops both.
    const sky = document.querySelector<HTMLCanvasElement>('canvas[data-galaxy]');
    const crossing = galaxyArrival();
    const ground = sky && createGalaxy(sky, {
        frame: frames.experience,
        rest: POSES['/experience'],
        assembled: true,
        arrival: crossing && landingIn(sky, crossing),
    });
    let ratio = 1;
    let motion: ReturnType<typeof createMotion> | undefined;
    const fit = fitGround(ground, sky, () => !!motion && (motion.paused || motion.reduced));
    // The dish's canvas spans the first screen around its field, so crossing stars stay visible wherever they are.
    function frame() {
        const box = field!.getBoundingClientRect();
        const x = -box.left, y = -(box.top + scrollY), w = document.documentElement.clientWidth, h = innerHeight;
        Object.assign(canvas!.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
        return { x, y, w, h };
    }
    const scene = createMotion(field, {
        pauseButton: pause,
        fps: 60,
        resize(width, height, pixelRatio) {
            ratio = pixelRatio;
            dish.resize(width, height, pixelRatio, frame());
            fit(ratio);
        },
        draw(dt, still) {
            ground?.draw(dt, still);
            dish.draw(dt, still);
        },
    });
    motion = scene;
    // The sky spans the viewport, which can change without the dish's field changing size.
    addEventListener('resize', () => {
        dish.resize(field.clientWidth, field.clientHeight, ratio, frame());
        fit(ratio);
        scene.render();
    });
    // Arriving through the galaxy crossing, the menu's own stars build the dish; any other arrival shows it settled.
    const stars = arrivalPoints();
    if (crossing && stars) {
        dish.arrive(stars.map(([x, y, ink]: number[]) => [x * innerWidth, y * innerHeight, ink]));
        scene.render();
    } else if (scene.paused || stars) { ground?.draw(0, true); dish.draw(0, true); }
    liveScenes.set(field, { carriers: () => dish.carriers() });
    bindStages(buttons, panels, index => {
        dish.select(index, scene.paused || scene.reduced);
        canvas.setAttribute('aria-label', 'Antena orientada hacia ' + buttons[index].getAttribute('aria-label'));
        scene.render();
    });
    replay.addEventListener('click', () => {
        if (scene.reduced) return;
        dish.replay();
        scene.setPaused(false);
        scene.render();
    });
    rail.hidden = playback.hidden = false;
    canvas.hidden = false;
    root.dataset.ready = '';
}
