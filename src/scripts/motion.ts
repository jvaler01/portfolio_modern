interface MotionOptions {
    draw: (dtSeconds: number, reduced: boolean) => void;
    resize?: (width: number, height: number, pixelRatio: number) => void;
    pauseButton?: HTMLButtonElement | null;
    /** Frames per second this artwork is worth. Most scenes are calm enough for 32. */
    fps?: number;
}

const pauseKey = 'portfolio.motion.paused';
let pagePaused = false, storageBlocked = false;
function storedPause(fallback: boolean) {
    if (storageBlocked) return fallback;
    try {
        const value = sessionStorage.getItem(pauseKey);
        return value == null ? fallback : value === '1';
    } catch { return fallback; }
}

/** Navigation and artwork share the same preference, even if the storage API is blocked. */
export function isMotionPaused() { return storedPause(pagePaused); }

/** One clock per artwork. Time belongs to the scene, not to the wall clock. */
export function createMotion(element: HTMLElement, { draw, resize, pauseButton, fps }: MotionOptions) {
    // A small tolerance keeps a requested 60 from dropping every other display frame.
    const minFrame = fps ? 1000 / fps - 2 : 1000 / 32;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let paused = isMotionPaused(), inView = true, activePage = true, disposed = false;
    let width = 0, height = 0, ratio = 0, frame = 0, previous: number | undefined;
    const reduced = () => preference.matches;
    const visible = () => !disposed && activePage && inView &&
        document.visibilityState !== 'hidden' && width > 0 && height > 0;
    const running = () => visible() && !paused && !reduced();

    function render() { if (visible()) draw(0, reduced()); }
    function tick(now: number) {
        frame = 0;
        if (!running()) { previous = undefined; return; }
        if (previous === undefined) previous = now;
        const elapsed = now - previous;
        if (elapsed >= minFrame) {
            previous = now;
            draw(Math.min(elapsed / 1000, 0.1), false);
        }
        if (running()) frame = requestAnimationFrame(tick);
    }
    function schedule() {
        if (running()) {
            if (!frame) frame = requestAnimationFrame(tick);
        } else {
            if (frame) cancelAnimationFrame(frame);
            frame = 0; previous = undefined;
        }
    }
    function measure() {
        const rect = element.getBoundingClientRect();
        const w = Math.round(rect.width), h = Math.round(rect.height);
        const dpr = Math.min(1.6, window.devicePixelRatio || 1);
        if (w !== width || h !== height || ratio !== dpr) {
            width = w; height = h; ratio = dpr;
            if (width > 0 && height > 0) resize?.(width, height, ratio);
            render();
        }
        schedule();
    }
    function updateControl() {
        if (!pauseButton) return;
        pauseButton.hidden = disposed || reduced();
        pauseButton.dataset.motionState = paused ? 'paused' : 'playing';
        pauseButton.textContent = paused ? 'Reanudar' : 'Pausar';
    }
    function setPaused(value: boolean) {
        pagePaused = paused = value;
        try { sessionStorage.setItem(pauseKey, value ? '1' : '0'); } catch { storageBlocked = true; }
        updateControl(); schedule();
        document.dispatchEvent(new CustomEvent('portfolio:motionchange', { detail: { paused } }));
    }
    function toggle() { setPaused(!paused); }
    function refresh() { updateControl(); render(); schedule(); }
    function leave() { activePage = false; schedule(); }
    function enter() { activePage = true; paused = storedPause(paused); measure(); refresh(); }

    const sizes = new ResizeObserver(measure);
    const visibility = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting; if (inView) render();
        schedule();
    });
    sizes.observe(element); visibility.observe(element);
    pauseButton?.addEventListener('click', toggle);
    preference.addEventListener('change', refresh);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pagehide', leave); window.addEventListener('pageshow', enter);
    updateControl(); measure();

    return {
        render, setPaused, get paused() { return paused; }, get reduced() { return reduced(); },
        dispose() {
            disposed = true; schedule(); updateControl();
            sizes.disconnect(); visibility.disconnect();
            pauseButton?.removeEventListener('click', toggle);
            preference.removeEventListener('change', refresh);
            document.removeEventListener('visibilitychange', refresh);
            window.removeEventListener('pagehide', leave); window.removeEventListener('pageshow', enter);
        },
    };
}
