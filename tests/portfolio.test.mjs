import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from 'bun:test';

const dist = process.env.PORTFOLIO_DIST ?? 'dist';
const page = (route = '') => Bun.file(join(dist, route, 'index.html')).text();

test('the entry is a native link and has no loading gate', async () => {
    const html = await page();
    expect(html).toMatch(/<a\b[^>]* href="\/home"[^>]*>\s*Entrar\s*<\/a>/);
    expect(html).not.toContain('indexLoader');
});

test('the home navigation keeps the four public destinations', async () => {
    const html = await page('home');
    const nav = html.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/)?.[1];
    expect(nav).toBeDefined();
    for (const href of ['/about', '/experience', '/technologies', '/']) {
        expect(nav).toContain('href="' + href + '"');
    }
});

test('the normal text and background tokens meet 4.5:1 contrast', async () => {
    const cssDir = join(dist, '_astro');
    const cssFiles = (await readdir(cssDir)).filter((file) => file.endsWith('.css'));
    const css = [(await page()), ...await Promise.all(cssFiles.map((file) => Bun.file(join(cssDir, file)).text()))].join('\n');
    const luminance = (token) => {
        const hex = css.match(new RegExp(token + ':\\s*#([a-f0-9]{6})\\b', 'i'))?.[1];
        expect(hex).toBeDefined();
        return [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
            const channel = parseInt(hex.slice(i * 2, i * 2 + 2), 16) / 255;
            const linear = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
            return sum + weight * linear;
        }, 0);
    };
    const [dark, light] = [luminance('--background'), luminance('--text')].sort((a, b) => a - b);
    expect((light + 0.05) / (dark + 0.05)).toBeGreaterThanOrEqual(4.5);
});

test('the existing back links and CV download still work without scripts', async () => {
    for (const route of ['about', 'experience', 'technologies']) {
        expect(await page(route)).toMatch(/<a\b[^>]* href="\/home"[^>]*>\s*Atrás\s*<\/a>/);
    }
    expect(await page('about')).toMatch(/<a\b(?=[^>]* href="\/documents\/cv\.pdf")(?=[^>]* download="JorgeValeroCV")[^>]*>\s*CV\s*<\/a>/);
    expect(await Bun.file(join(dist, 'documents', 'cv.pdf')).exists()).toBe(true);
});
