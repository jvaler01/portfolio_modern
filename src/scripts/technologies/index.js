import { arrivalPoints } from '../transit/handoff.js';
import { createMotion } from '../motion.ts';
import { families } from '../../utils/data/technologiesData.ts';
import { createChip } from './chip.js';

async function enhance(root) {
  const field = root.querySelector('.chip-field');
  const canvas = field.querySelector('canvas'),
    context = canvas.getContext('2d');
  if (!context) return;
  const response = await fetch('/images/scenes/technologies/marks.bin');
  if (!response.ok) return;
  const masks = new Uint8Array(await response.arrayBuffer());
  if (!root.isConnected || masks.length !== families.flatMap((f) => f.items).length * 2048) return;
  const chip = createChip(canvas, context, families, masks);
  const pauseButton = field.querySelector('[data-scene-pause]');
  const motion = createMotion(field, { resize: chip.resize, draw: chip.draw, pauseButton });

  const headings = [...root.querySelectorAll('h2')],
    lists = [...root.querySelectorAll('ul')];
  const status = root.querySelector('[role=status]'),
    choices = [3, 0, 1];
  function makeButton(element, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = element.textContent;
    button.addEventListener('click', onClick);
    element.replaceChildren(button);
    return button;
  }
  const tabs = headings.map((heading, g) => {
    const button = makeButton(heading, () => pick(g, choices[g]));
    button.setAttribute('aria-controls', lists[g].id);
    return button;
  });
  const buttons = lists.map((list, g) => [...list.children].map((item, i) => makeButton(item, () => pick(g, i))));
  function pick(g, i, announce = true) {
    choices[g] = i;
    chip.select(g, i, motion.paused || motion.reduced);
    for (const [k, tab] of tabs.entries()) {
      lists[k].hidden = k !== g;
      tab.setAttribute('aria-pressed', String(k === g));
      buttons[k].forEach((button, j) => button.setAttribute('aria-pressed', String(k === g && j === i)));
    }
    const { title, items } = families[g],
      name = items[i];
    canvas.setAttribute('aria-label', `Microchip de partículas. ${title}: la pista de ${name} ilumina el núcleo.`);
    if (announce) status.textContent = `${title}: ${name}`;
    motion.render();
  }
  const replayButton = field.querySelector('[data-replay]');
  replayButton.hidden = false;
  replayButton.addEventListener('click', () => {
    if (motion.reduced) return;
    chip.replay();
    motion.setPaused(false);
    motion.render();
  });
  pick(1, 0, false);
  if (motion.paused || arrivalPoints()) chip.draw(0, true);
  root.setAttribute('data-enhanced', '');
  canvas.hidden = false;
  field.querySelector('.chip-fallback').hidden = true;
}
const scene = document.querySelector('[data-scene="technologies"]');
if (scene)
  enhance(scene).catch(() => {
    /* Keep the complete static inventory when the artwork cannot load. */
  });
