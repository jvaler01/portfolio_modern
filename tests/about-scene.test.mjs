import { expect, test } from 'bun:test';
import { side, piecesFor, tilePose, finish, start } from '../src/scripts/about/pieces.js';
import { portraits } from '../src/scripts/portraits/index.js';

test('either portrait assembles shoulders before face from its own occupied cells', () => {
    expect(side).toBe(52);
    const counts = { 'neon-hoodie': 1076, 'classic-pixel': 1034 };
    for (const portrait of portraits) {
        const { layout } = piecesFor(portrait);
        const occupied = layout.flatMap((p, index) => p ? [{ ...p, row: Math.floor(index / side) }] : []);
        expect(occupied).toHaveLength(counts[portrait.id]);
        const mean = cells => cells.reduce((n, p) => n + p.at, 0) / cells.length;
        expect(mean(occupied.filter(p => p.row > 39))).toBeLessThan(mean(occupied.filter(p => p.row < 20)));
        expect(Math.max(...occupied.map(p => p.at + p.duration))).toBeLessThan(finish);
        expect(occupied.every(p => p.ice === true || p.ice === false)).toBe(true);
    }
});

test('a cell just outside the bust borrows its nearest piece', () => {
    const { layout, nearestPiece } = piecesFor(portraits[0]);
    const index = layout.findIndex(Boolean), x = index % side, y = Math.floor(index / side);
    expect(nearestPiece(x, y)).toBe(layout[index]);
    expect(nearestPiece(x, y - 1)).toBe(layout[index]);
    expect(nearestPiece(0, 0)).toBeNull();
});

test('a tile travels in pixel steps, settles at its exact slot and keeps its original ink', () => {
    const tile = piecesFor(portraits[0]).layout.find(Boolean);
    expect(tilePose(tile, start - 1, 21, -6)).toBeNull();
    const progress = tilePose(tile, tile.at + .4 * tile.duration, 21, -6);
    expect(progress.x).toBeGreaterThan(0);
    expect(Number.isInteger(progress.y)).toBe(true);
    expect(progress.ink).toBe(0);
    expect(tilePose(tile, finish, 21, -6)).toEqual({ x: 0, y: 0, size: 1, ink: 1, opacity: 0 });
});
