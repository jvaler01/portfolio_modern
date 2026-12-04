import { afterEach, expect, test } from 'bun:test';
import { chosenPortrait, choosePortrait, portraits } from '../src/scripts/portraits/index.js';

const original = globalThis.localStorage;
afterEach(() => { globalThis.localStorage = original; });
function memory() {
    const values = new Map();
    return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)) };
}

test('two portraits with descriptive names, the neon hoodie first by default', () => {
    expect(portraits.map(({ id, name }) => [id, name])).toEqual([['neon-hoodie', 'Sudadera neón'], ['classic-pixel', 'Píxel clásico']]);
    globalThis.localStorage = memory();
    expect(chosenPortrait().id).toBe('neon-hoodie');
});

test('the chosen portrait is remembered, and an unknown or unreadable choice falls back to the default', () => {
    globalThis.localStorage = memory();
    expect(choosePortrait('classic-pixel').id).toBe('classic-pixel');
    expect(chosenPortrait().id).toBe('classic-pixel');
    globalThis.localStorage.setItem('portfolio.portrait', 'gone');
    expect(chosenPortrait().id).toBe('neon-hoodie');
    globalThis.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
    expect(chosenPortrait().id).toBe('neon-hoodie');
    expect(choosePortrait('classic-pixel').id).toBe('classic-pixel');
});
