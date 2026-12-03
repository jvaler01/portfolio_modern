import { expect, test } from 'bun:test';
import { experienceData } from '../src/utils/data/experienceData';
import { careerStages } from '../src/scripts/experience/records';
import { initialStage, bindStages } from '../src/scripts/experience/stages';

test('chronological stations retain each real role and every project; the antenna opens on Quasar', () => {
    expect(careerStages).toHaveLength(6);
    expect(careerStages.map(({ entry }) => entry)).toEqual([...experienceData].reverse());
    expect(careerStages.map(({ start }) => start)).toEqual([
        'Octubre 2018', 'Julio 2019', 'Enero 2022', 'Agosto 2022', 'Diciembre 2022', 'Noviembre 2023',
    ]);
    expect(careerStages[initialStage].entry.position).toBe('Ingeniero de Software');
});

class Control extends EventTarget {
    attributes = {};
    setAttribute(key, value) { this.attributes[key] = value; }
    focus() { this.focused = true; }
}
test('clicks and navigation keys aim the dish and reveal the same single career record', () => {
    const buttons = careerStages.map(() => new Control());
    const panels = careerStages.map(() => ({ hidden: false }));
    const aims = [];
    bindStages(buttons, panels, index => aims.push(index));
    function verify(index) {
        expect(aims.at(-1)).toBe(index);
        expect(buttons.map(b => b.attributes['aria-pressed'])).toEqual(buttons.map((_, n) => String(n === index)));
        expect(panels.map(p => p.hidden)).toEqual(panels.map((_, n) => n !== index));
    }
    verify(initialStage);
    for (const [index, button] of buttons.entries()) {
        button.dispatchEvent(new Event('click'));
        verify(index);
    }
    for (const [from, key, to] of [[5, 'ArrowRight', 0], [0, 'ArrowLeft', 5], [5, 'Home', 0], [0, 'End', 5]]) {
        const event = Object.assign(new Event('keydown', { cancelable: true }), { key });
        buttons[from].dispatchEvent(event);
        verify(to);
        expect(buttons[to].focused).toBe(true);
        expect(event.defaultPrevented).toBe(true);
    }
});


test('the assembled receiver points at the selected beacon at all six angles, without animation', async () => {
    const { createDish } = await import('../src/scripts/experience/dish.js');
    const arcs = [], labels = [];
    const gradient = () => ({ addColorStop() {} });
    const ctx = new Proxy({
        arc(x, y, r) { arcs.push([x, y, r]); },
        fillText(text) { labels.push(text); },
        measureText: () => ({ width: 70 }),
        createLinearGradient: gradient, createRadialGradient: gradient,
    }, { get: (o, k) => o[k] ?? (() => {}) });
    const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
    Object.defineProperty(globalThis, 'document', { configurable: true, value: {
        createElement: () => ({ getContext: () => ctx }),
    } });
    try {
        const starts = careerStages.map(stage => stage.start);
        const dish = createDish({}, ctx, starts, initialStage);
        dish.resize(800, 400, 1);
        for (const [index, label] of starts.entries()) {
            arcs.length = 0;
            dish.select(index, true);
            dish.draw(0, true);
            const [bx, by] = arcs.find(([, , r]) => r === 7.4);
            const [tx, ty] = arcs.at(-1);
            const axisAngle = (x, y) => Math.atan2(y - 400 * .572, x - 800 * .335);
            expect(axisAngle(tx, ty)).toBeCloseTo(axisAngle(bx, by), 7);
            expect(Math.hypot(tx - 800 * .335, ty - 400 * .572)).toBeGreaterThan(100);
            expect(labels.at(-1)).toBe(label);
        }
    } finally {
        if (original) Object.defineProperty(globalThis, 'document', original);
        else delete globalThis.document;
    }
});
