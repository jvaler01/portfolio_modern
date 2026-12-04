import { deferredScene, mountSection } from '../transit/section.js';
import { families } from '../../utils/data/technologiesData.ts';
import { createChip } from './chip.js';

async function enhance(root) {
  const field = root.querySelector('.chip-field');
  const canvas = field.querySelector('canvas'),
    context = canvas.getContext('2d');
  if (!context) return;
  // The ground and the crossing never wait on the chip's logo atlas: a stand-in holds the arriving stars.
  const pending = deferredScene(canvas, context);
  const motion = mountSection({ page: 'technologies', field, canvas, scene: pending });
  const fallback = field.querySelector('.chip-fallback');
  const show = (live) => {
    canvas.hidden = !live;
    fallback.hidden = live;
  };
  if (pending.waiting) {
    show(true);
    motion.render();
  }
  let masks;
  try {
    const response = await fetch('/images/scenes/technologies/marks.bin');
    if (!response.ok) throw new Error('missing atlas');
    masks = new Uint8Array(await response.arrayBuffer());
  } catch {
    // Without the atlas the static chip returns; the galaxy ground stays.
    show(false);
    return;
  }
  if (!root.isConnected || masks.length !== families.flatMap((f) => f.items).length * 2048) return show(false);

  // The inventory itself becomes the chip's labels: wide, each name rests at the end of its own track; narrow, the
  // families stay listed under the chip. Either way nothing is selected until a name is pointed at.
  const inventory = root.querySelector('.inventory');
  const items = [...inventory.querySelectorAll('ul')].map((list) => [...list.children]);
  function place({ around, ends }) {
    field.dataset.labels = around ? 'around' : 'below';
    if (around && inventory.parentElement !== field) field.append(inventory);
    if (!around && inventory.parentElement === field) field.after(inventory);
    for (const { g, i, x, y } of ends) {
      items[g][i].style.setProperty('--x', `${x.toFixed(1)}px`);
      items[g][i].style.setProperty('--y', `${y.toFixed(1)}px`);
    }
  }
  // Angular is lit by default; the chip forms with its logo already engraved.
  const DEFAULT = [1, 0];
  // The names' size follows the viewport; a line of it, plus the button's padding, is the least gap between two.
  const names = () => {
    const size = parseFloat(getComputedStyle(inventory.querySelector('ul')).fontSize) || 14;
    return { pitch: 1.15 * size + 4, room: 5.2 * size + 12 };
  };
  const chip = createChip(canvas, context, families, masks, { onLayout: place, lit: DEFAULT, names });
  pending.attach(chip);

  // Pointing (or keyboard focus) lights a name while it lasts; the pressed one stays lit otherwise, until pressed again.
  // Until the visitor presses one, the technologies take turns from Angular, one every CYCLE; pointing or focus holds
  // the turn, and reduced motion keeps Angular still.
  const CYCLE = 3000;
  let hovered = null,
    focused = null,
    pinned = null,
    leaving = 0,
    cycling = true,
    turn = 0;
  const buttons = items.flatMap((list, g) =>
    list.map((item, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = item.textContent;
      button.dataset.g = g;
      button.dataset.i = i;
      button.setAttribute('aria-pressed', 'false');
      item.replaceChildren(button);
      return button;
    }),
  );
  pinned = buttons.find((button) => +button.dataset.g === DEFAULT[0] && +button.dataset.i === DEFAULT[1]);
  function update() {
    const lit = hovered ?? focused ?? pinned;
    chip.select(lit ? +lit.dataset.g : null, lit ? +lit.dataset.i : null, motion.reduced);
    for (const button of buttons) {
      button.toggleAttribute('data-lit', button === lit);
      button.setAttribute('aria-pressed', String(button === pinned));
    }
    motion.render();
    clearTimeout(turn);
    if (cycling && !motion.reduced) turn = setTimeout(advance, CYCLE);
  }
  function advance() {
    if (!root.isConnected) return;
    if (!hovered && !focused && !document.hidden) pinned = buttons[(buttons.indexOf(pinned) + 1) % buttons.length];
    update();
  }
  for (const button of buttons) {
    button.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch') return;
      clearTimeout(leaving);
      hovered = button;
      update();
    });
    // Crossing from one name to the next never passes through darkness.
    button.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'touch' || hovered !== button) return;
      clearTimeout(leaving);
      leaving = setTimeout(() => {
        hovered = null;
        update();
      }, 90);
    });
    button.addEventListener('focus', () => {
      if (!button.matches(':focus-visible')) return;
      focused = button;
      update();
    });
    button.addEventListener('blur', () => {
      if (focused !== button) return;
      focused = null;
      update();
    });
    // The first press ends the turns and keeps that name, even the one whose turn it was.
    button.addEventListener('click', () => {
      pinned = cycling || pinned !== button ? button : null;
      cycling = false;
      update();
    });
  }

  // The replay control only exists in development builds.
  const replayButton = field.querySelector('[data-replay]');
  if (replayButton) {
    replayButton.hidden = false;
    replayButton.addEventListener('click', () => {
      if (motion.reduced) return;
      chip.replay();
      motion.render();
    });
  }
  update();
  root.setAttribute('data-enhanced', '');
  show(true);
  motion.render();
}
const scene = document.querySelector('[data-scene="technologies"]');
if (scene)
  enhance(scene).catch(() => {
    /* Keep the complete static inventory when the artwork cannot load. */
  });
