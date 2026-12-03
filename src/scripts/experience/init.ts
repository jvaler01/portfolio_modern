import { mountSection } from '../transit/section.js';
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
    const scene = mountSection({ page: 'experience', field, canvas, scene: dish, pauseButton: pause });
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
