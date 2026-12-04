import { expect, test } from 'bun:test';
import { join } from 'node:path';

const dist = process.env.PORTFOLIO_DIST ?? 'dist';

async function attributes(route, selector, attribute) {
  const values = [];
  const page = Bun.file(join(dist, route, 'index.html'));
  await new HTMLRewriter().on(selector, {
    element(node) { values.push(node.getAttribute(attribute)); },
  }).transform(new Response(page)).text();
  return values;
}

test('each optical field contains its artwork, not the page chrome', async () => {
  for (const [route, art] of [
    ['', '.galaxy'], ['home', '.space'], ['about', '.artwork'],
    ['experience', '.dish-field'], ['technologies', '.chip-field'],
  ]) {
    expect(await attributes(route, '[data-transit-field]', 'class')).toHaveLength(1);
    expect((await attributes(route, art + '[data-transit-field] canvas', 'class')).length).toBeGreaterThan(0);
  }
});

test('the compass distinguishes all four destinations without changing native navigation', async () => {
  const links = 'nav[aria-label="Principal"] a[data-bearing]';
  expect(await attributes('home', links, 'href')).toEqual(['/about', '/experience', '/technologies', '/']);
  expect(new Set(await attributes('home', links, 'data-bearing')).size).toBe(4);
});

test('no page ships a pause control; the scenes that replay keep a native replay button', async () => {
  for (const route of ['', 'home', 'about', 'experience', 'technologies']) {
    expect(await attributes(route, '[data-pause], [data-scene-pause]', 'type')).toEqual([]);
  }
  for (const route of ['about', 'experience', 'technologies']) {
    expect(await attributes(route, 'button.scene-control[data-replay]', 'type')).toEqual(['button']);
  }
});
