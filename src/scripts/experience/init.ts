import { arrivalPoints } from '../transit/handoff.js';
import { galaxyArrival, landingIn, POSES } from '../transit/crossing.js';
import { createGalaxy, frames } from '../entry/galaxy.js';
import { createMotion } from '../motion';
import { createDish } from './dish.js';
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
    const fitGround = () => ground?.resize(sky!.clientWidth, sky!.clientHeight, ratio);
    const motion = createMotion(field, {
        pauseButton: pause,
        fps: 60,
        resize(width, height, pixelRatio) {
            ratio = pixelRatio;
            dish.resize(width, height, pixelRatio);
            fitGround();
        },
        draw(dt, still) {
            ground?.draw(dt, still);
            dish.draw(dt, still);
        },
    });
    // The sky spans the viewport, which can change without the dish's field changing size.
    addEventListener('resize', () => { fitGround(); motion.render(); });
    if (motion.paused || arrivalPoints()) { ground?.draw(0, true); dish.draw(0, true); }
    bindStages(buttons, panels, index => {
        dish.select(index, motion.paused || motion.reduced);
        canvas.setAttribute('aria-label', 'Antena orientada hacia ' + buttons[index].getAttribute('aria-label'));
        motion.render();
    });
    replay.addEventListener('click', () => {
        if (motion.reduced) return;
        dish.replay();
        motion.setPaused(false);
        motion.render();
    });
    rail.hidden = playback.hidden = false;
    canvas.hidden = false;
    root.dataset.ready = '';
}
