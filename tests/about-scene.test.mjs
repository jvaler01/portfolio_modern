import { expect, test } from 'bun:test';
import { side, layout, tilePose, finish, start } from '../src/scripts/about/pieces.js';

test('the shoulders assemble before the face using the 1,034 occupied cells of the real portrait', () => {
    expect(side).toBe(52);
    const occupied = layout.flatMap((p, index) => p ? [{ ...p, row: Math.floor(index / side) }] : []);
    expect(occupied).toHaveLength(1034);
    const mean = cells => cells.reduce((n, p) => n + p.at, 0) / cells.length;
    expect(mean(occupied.filter(p => p.row > 39))).toBeLessThan(mean(occupied.filter(p => p.row < 20)));
    expect(Math.max(...occupied.map(p => p.at + p.duration))).toBeLessThan(finish);
    expect(occupied.every(p => p.ice === true || p.ice === false)).toBe(true);
});

test('a tile travels in pixel steps, settles at its exact slot and keeps its original ink', () => {
    const tile = layout.find(Boolean);
    expect(tilePose(tile, start - 1, 21, -6)).toBeNull();
    const progress = tilePose(tile, tile.at + .4 * tile.duration, 21, -6);
    expect(progress.x).toBeGreaterThan(0);
    expect(Number.isInteger(progress.y)).toBe(true);
    expect(progress.ink).toBe(0);
    expect(tilePose(tile, finish, 21, -6)).toEqual({ x: 0, y: 0, size: 1, ink: 1, opacity: 0 });
});
