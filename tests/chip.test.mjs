import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

import { project, lidPoint, morph, sampleMask } from '../src/scripts/technologies/projection.js';
import { families } from '../src/utils/data/technologiesData.ts';

test('the imprint and all intermediate sparks stay on the lid plane', () => {
  const a = lidPoint(-0.2, 0.1),
    b = lidPoint(0.3, -0.2);
  expect(project(...a)).toEqual([-0.9 * 0.2 - 0.76 * 0.1, -0.345 * 0.2 + 0.425 * 0.1 - 0.9 * 0.319]);
  const middle = morph([a], [b], 0.5)[0];
  expect(middle[2]).toBe(0.319);
  expect(middle[0]).toBeGreaterThan(a[0]);
  expect(middle[0]).toBeLessThan(b[0]);
  expect(morph([a], [b], 0)).toEqual([a]);
  expect(morph([a], [b], 1)).toEqual([b]);
});

test('each selection resolves to a distinct non-empty local logo; Angular uses the approved new mark', () => {
  const marks = families.flatMap((family) => family.items);
  const atlas = readFileSync(new URL('../public/images/scenes/technologies/marks.bin', import.meta.url));
  expect(marks).toHaveLength(26);
  expect(atlas.byteLength).toBe(marks.length * 2048);
  const hashes = marks.map((name, i) => {
    const mask = atlas.subarray(i * 2048, (i + 1) * 2048);
    const { points } = sampleMask(mask);
    expect(points).toHaveLength(448);
    expect(points.every((p) => p[2] === 0.319)).toBe(true);
    return createHash('sha256').update(mask).digest('hex');
  });
  expect(new Set(hashes).size).toBe(26);
  expect(hashes[marks.indexOf('Angular')]).toBe('3cd3dfab2a40a997438d81062f23cd2cb61661d92ab1d8fc010a6b6c1a150299');
});
