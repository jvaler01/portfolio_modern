interface MotionOptions {
    draw: (dtSeconds: number, reduced: boolean) => void;
    resize?: (width: number, height: number, pixelRatio: number) => void;
    /** Frames per second this artwork is worth. Most scenes are calm enough for 32. */
    fps?: number;
}

/** One clock per artwork. Time belongs to the scene, not to the wall clock. */
export function createMotion(element: HTMLElement, { draw, resize, fps }: MotionOptions) {
    // A small tolerance keeps a requested 60 from dropping every other display frame.
    const minFrame = fps ? 1000 / fps - 2 : 1000 / 32;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let inView = true, activePage = true, disposed = false;
    let width = 0, height = 0, ratio = 0, frame = 0, previous: number | undefined;
    const reduced = () => preference.matches;
    const visible = () => !disposed && activePage && inView &&
        document.visibilityState !== 'hidden' && width > 0 && height > 0;
    const running = () => visible() && !reduced();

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
    function refresh() { render(); schedule(); }
    function leave() { activePage = false; schedule(); }
    function enter() { activePage = true; measure(); refresh(); }

    const sizes = new ResizeObserver(measure);
    const visibility = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting; if (inView) render();
        schedule();
    });
    sizes.observe(element); visibility.observe(element);
    preference.addEventListener('change', refresh);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pagehide', leave); window.addEventListener('pageshow', enter);
    measure();

    return {
        render, get reduced() { return reduced(); },
        dispose() {
            disposed = true; schedule();
            sizes.disconnect(); visibility.disconnect();
            preference.removeEventListener('change', refresh);
            document.removeEventListener('visibilitychange', refresh);
            window.removeEventListener('pagehide', leave); window.removeEventListener('pageshow', enter);
        },
    };
}
