import { arrivalPoints } from '../transit/handoff.js';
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
    const motion = createMotion(field, { ...dish, pauseButton: pause });
    if (motion.paused || arrivalPoints()) dish.draw(0, true);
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
