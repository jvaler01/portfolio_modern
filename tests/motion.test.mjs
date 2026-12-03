import { expect, test } from 'bun:test';
import { createMotion, isMotionPaused } from '../src/scripts/motion';

test('motion freezes on pause, reduced motion, invisibility and page exit; resuming never catches up', () => {
    const replaced = [];
    function install(name, value) {
        replaced.push([name, Object.getOwnPropertyDescriptor(globalThis, name)]);
        Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    }
    let visibility, next = 0;
    const frames = new Map(), storage = new Map(), draws = [], sizes = [];
    const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    const media = Object.assign(new EventTarget(), { matches: false });
    const win = Object.assign(new EventTarget(), { devicePixelRatio: 3, matchMedia: () => media });
    const trigger = (now) => {
        const batch = [...frames.values()];
        frames.clear();
        batch.forEach(fn => fn(now));
    };
    try {
        install('window', win); install('document', doc);
        install('sessionStorage', { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) });
        install('requestAnimationFrame', cb => { frames.set(++next, cb); return next; });
        install('cancelAnimationFrame', key => frames.delete(key));
        install('ResizeObserver', class { observe() {} disconnect() {} });
        install('IntersectionObserver', class {
            constructor(fn) { visibility = value => fn([{ isIntersecting: value }]); }
            observe() {} disconnect() {}
        });
        const changes = [];
        doc.addEventListener('portfolio:motionchange', e => changes.push(e.detail.paused));
        const button = Object.assign(new EventTarget(), { hidden: true, dataset: {}, setAttribute() {} });
        const motion = createMotion({ getBoundingClientRect: () => ({width: 240, height: 160}) }, {
            draw: (dt, reduced) => draws.push([dt, reduced]), resize: (...args) => sizes.push(args), pauseButton: button,
        });
        expect(draws[0]).toEqual([0, false]);
        expect(isMotionPaused()).toBe(false);
        expect(button.dataset.motionState).toBe('playing');
        expect(sizes[0][0]).toBe(240);
        expect(sizes[0][2]).toBeLessThanOrEqual(1.6);
        trigger(100); trigger(165);
        expect(draws.at(-1)[0]).toBeGreaterThan(0);
        button.dispatchEvent(new Event('click'));
        expect(motion.paused).toBe(true); expect(frames.size).toBe(0);
        expect(button.textContent).toBe('Reanudar');
        expect(button.dataset.motionState).toBe('paused');
        expect(isMotionPaused()).toBe(true);
        motion.setPaused(false);
        expect(changes).toEqual([true, false]);
        trigger(15000); trigger(15050);
        expect(draws.at(-1)[0]).toBeCloseTo(.05, 2);
        visibility(false); expect(frames.size).toBe(0);
        visibility(true); expect(frames.size).toBe(1);
        doc.visibilityState = 'hidden'; doc.dispatchEvent(new Event('visibilitychange'));
        expect(frames.size).toBe(0);
        doc.visibilityState = 'visible'; doc.dispatchEvent(new Event('visibilitychange'));
        media.matches = true; media.dispatchEvent(new Event('change'));
        expect(draws.at(-1)).toEqual([0, true]); expect(frames.size).toBe(0);
        expect(button.hidden).toBe(true);
        media.matches = false; media.dispatchEvent(new Event('change'));
        win.dispatchEvent(new Event('pagehide')); expect(frames.size).toBe(0);
        win.dispatchEvent(new Event('pageshow')); expect(frames.size).toBe(1);
        sessionStorage.setItem = () => { throw new Error('Storage unavailable'); };
        motion.setPaused(true);
        expect(isMotionPaused()).toBe(true);
        motion.setPaused(false);
        motion.dispose(); motion.render(); expect(frames.size).toBe(0);
        expect(button.hidden).toBe(true);
    } finally {
        for (const [name, descriptor] of replaced.reverse()) {
            if (descriptor) Object.defineProperty(globalThis, name, descriptor);
            else delete globalThis[name];
        }
    }
});

test('a scene may ask for 60 fps; the others keep their calmer 32', () => {
    const replaced = [];
    function install(name, value) {
        replaced.push([name, Object.getOwnPropertyDescriptor(globalThis, name)]);
        Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    }
    let next = 0;
    const frames = new Map();
    const trigger = (now) => { const batch = [...frames.values()]; frames.clear(); batch.forEach(fn => fn(now)); };
    try {
        install('window', Object.assign(new EventTarget(), { devicePixelRatio: 1, matchMedia: () => Object.assign(new EventTarget(), { matches: false }) }));
        install('document', Object.assign(new EventTarget(), { visibilityState: 'visible' }));
        install('sessionStorage', { getItem: () => null, setItem() {} });
        install('requestAnimationFrame', cb => { frames.set(++next, cb); return next; });
        install('cancelAnimationFrame', key => frames.delete(key));
        install('ResizeObserver', class { observe() {} disconnect() {} });
        install('IntersectionObserver', class { observe() {} disconnect() {} });
        const count = fps => {
            const draws = [];
            const motion = createMotion({ getBoundingClientRect: () => ({ width: 100, height: 100 }) }, {
                draw: dt => { if (dt > 0) draws.push(dt); }, fps,
            });
            // One second of a 60 Hz display, with the small jitter real frames carry.
            for (let i = 0; i <= 60; i++) trigger(1000 + i * 16.67 + (i % 2 ? -.4 : .4));
            motion.dispose();
            return draws.length;
        };
        expect(count(60)).toBeGreaterThanOrEqual(58);
        expect(count(undefined)).toBeLessThanOrEqual(31);
    } finally {
        for (const [name, descriptor] of replaced.reverse()) {
            if (descriptor) Object.defineProperty(globalThis, name, descriptor);
            else delete globalThis[name];
        }
    }
});
