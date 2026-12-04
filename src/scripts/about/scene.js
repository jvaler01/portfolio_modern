import { deferredScene, mountSection } from '../transit/section.js';
import { chosenPortrait, choosePortrait } from '../portraits/index.js';
import { createPortrait } from './portrait.js';

// Mounts the portrait on the shared galaxy. The galaxy and the crossing never wait on the portrait's image: until it
// decodes, a stand-in holds the arriving stars.
export function mountAbout(root) {
    const field = root.querySelector('[data-scene="about"]'), image = field?.querySelector('img');
    const canvas = field?.querySelector('[data-tiles]'), ctx = canvas?.getContext('2d');
    const controls = root.querySelector('[data-transport]');
    const replay = controls?.querySelector('[data-replay]');
    const status = root.querySelector('[data-status]');
    if (!image || !ctx || !controls) return;

    // The page ships the default portrait; a visitor who chose the other one gets it before anything is drawn.
    let look = chosenPortrait();
    if (!image.src.endsWith(look.art)) image.src = look.art;
    const portrait = createPortrait(canvas, ctx, image, look);
    const ready = () => image.complete && image.naturalWidth > 0;
    const pending = ready() ? null : deferredScene(canvas, ctx);
    const motion = mountSection({ page: 'about', field, canvas, scene: pending ?? portrait });
    let studying = false;
    const label = () => {
        if (replay) replay.textContent = motion.reduced ? (studying ? 'Ver retrato terminado' : 'Ver paso intermedio') : 'Reconstruir retrato';
    };

    function begin() {
        if (!root.isConnected) return;
        pending?.attach(portrait);
        field.classList.add('painted');
        controls.hidden = false;
        label();
        motion.render();
    }
    // Arriving stars hide the static image: the portrait is about to be built from them.
    if (pending?.waiting) field.classList.add('painted');
    if (!pending) begin();
    else image.decode().then(begin, () => {
        // Without the image the static portrait stays; the galaxy ground stays too.
        field.classList.remove('painted');
    });

    // The look switch: the choice is kept for the menu too, and the new portrait gathers from the banks.
    const looks = [...root.querySelectorAll('[data-look]')];
    const press = () => looks.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.look === look.id)));
    press();
    let swapping = 0;
    for (const button of looks) button.addEventListener('click', () => {
        if (button.dataset.look === look.id) return;
        look = choosePortrait(button.dataset.look);
        press();
        const job = ++swapping, next = new Image();
        next.src = look.art;
        next.decode().then(() => {
            if (job !== swapping || !root.isConnected) return;
            image.src = look.art;
            studying = false;
            portrait.use(next, look);
            status.textContent = `Retrato: ${look.name}.`;
            label();
            motion.render();
        }, () => { /* The current portrait stays. */ });
    });

    // The replay control only exists in development builds.
    replay?.addEventListener('click', () => {
        if (motion.reduced) {
            studying = !studying;
            portrait.study(studying);
            status.textContent = studying ? 'Ensamblaje a medio formar.' : 'Retrato terminado.';
        } else {
            portrait.replay();
            status.textContent = 'Reconstrucción iniciada.';
        }
        label();
        motion.render();
    });
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => {
        studying = false;
        portrait.study(false);
        label();
    });
}
