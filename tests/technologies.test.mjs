import { join } from 'node:path';
import { expect, test } from 'bun:test';

test('technology categories have headings and lists in the main content', async () => {
    const dist = process.env.PORTFOLIO_DIST ?? 'dist';
    const html = await Bun.file(join(dist, 'technologies', 'index.html')).text();
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
    expect(main).toBeDefined();
    expect(main.match(/<h2\b/g)).toHaveLength(3);
    expect(main.match(/<ul\b/g)).toHaveLength(3);
    for (const item of ['HTML5', 'Angular', 'Docker']) {
        expect(main).toContain(item);
    }
});
