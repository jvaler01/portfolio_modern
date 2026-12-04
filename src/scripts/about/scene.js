import { deferredScene, mountSection } from '../transit/section.js';
import { createPortrait } from './portrait.js';

// Mounts the portrait on the shared galaxy. The galaxy and the crossing never wait on the portrait's image: until it
// decodes, a stand-in holds the arriving stars.
export function mountAbout(root) {
    const field = root.querySelector('[data-scene="about"]'), image = field?.querySelector('img');
    const canvas = field?.querySelector('[data-tiles]'), ctx = canvas?.getContext('2d');
    const controls = root.querySelector('[data-transport]');
    const replay = controls?.querySelector('[data-replay]'), pauseButton = controls?.querySelector('[data-pause]');
    const status = root.querySelector('[data-status]');
    if (!image || !ctx || !replay || !pauseButton) return;

    const portrait = createPortrait(canvas, ctx, image);
    const ready = () => image.complete && image.naturalWidth > 0;
    const pending = ready() ? null : deferredScene(canvas, ctx);
    const motion = mountSection({ page: 'about', field, canvas, scene: pending ?? portrait, pauseButton });
    let studying = false;
    const label = () => {
        replay.textContent = motion.reduced ? (studying ? 'Ver retrato terminado' : 'Ver paso intermedio') : 'Reconstruir retrato';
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

    replay.addEventListener('click', () => {
        if (motion.reduced) {
            studying = !studying;
            portrait.study(studying);
            status.textContent = studying ? 'Ensamblaje a medio formar.' : 'Retrato terminado.';
        } else {
            portrait.replay();
            motion.setPaused(false);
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
