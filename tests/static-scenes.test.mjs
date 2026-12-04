import { expect, test } from 'bun:test';
import { join } from 'node:path';

const dist = process.env.PORTFOLIO_DIST ?? 'dist';
const page = route => Bun.file(join(dist, route, 'index.html')).text();

test('all five routes ship their artwork even when scripts cannot run', async () => {
    const fallbacks = {
        '': '/images/scenes/entry-galaxy.webp',
        home: '/images/profile/portrait-neon-hoodie.webp',
        about: '/images/profile/portrait-neon-hoodie.webp',
        experience: '/images/scenes/experience/antenna.webp',
        technologies: '/images/scenes/technologies/chip.webp',
    };
    for (const [route, art] of Object.entries(fallbacks)) {
        const html = await page(route), sheets = [];
        await new HTMLRewriter().on('link[rel="stylesheet"]', { element(node) {
            sheets.push(node.getAttribute('href'));
        }}).transform(new Response(html)).text();
        const css = await Promise.all(sheets.map(url => Bun.file(join(dist, url)).text()));
        expect([html, ...css].join('\n')).toContain(art);
        expect(Bun.file(join(dist, art)).size).toBeGreaterThan(0);
    }
});

test('all six career records and 26 technologies are already in the readable static HTML', async () => {
    async function count(route, selector) {
        let total = 0;
        await new HTMLRewriter().on(selector, { element() { total++; } })
            .transform(new Response(await page(route))).text();
        return total;
    }
    expect(await count('experience', 'main article:not([hidden])')).toBe(6);
    expect(await count('technologies', 'main ul:not([hidden]) > li')).toBe(26);
});

test('every native page offers one artwork and one decorative handoff surface', async () => {
    for (const route of ['', 'home', 'about', 'experience', 'technologies']) {
        let fields = 0, layers = 0;
        await new HTMLRewriter()
            .on('main [data-transit-field]', { element() { fields++; } })
            .on('body > canvas[data-transit-layer]', { element(node) {
                layers++;
                expect(node.getAttribute('aria-hidden')).toBe('true');
                expect(node.getAttribute('tabindex')).toBeNull();
            }})
            .transform(new Response(await page(route))).text();
        expect([fields, layers]).toEqual([1, 1]);
    }
});

test('only the pages that share the galaxy (cover, menu, Experience, Technologies, About) opt into cross-document view transitions', async () => {
    for (const route of ['', 'home', 'about', 'experience', 'technologies']) {
        const html = await page(route), sheets = [];
        await new HTMLRewriter().on('link[rel="stylesheet"]', { element(node) {
            sheets.push(node.getAttribute('href'));
        }}).transform(new Response(html)).text();
        const css = await Promise.all(sheets.map(url => Bun.file(join(dist, url)).text()));
        expect([html, ...css].join('\n').includes('@view-transition')).toBe(['', 'home', 'experience', 'technologies', 'about'].includes(route));
    }
});

test('every route opts into the cross-document view transition before any stylesheet loads', async () => {
    // Chrome may settle an arriving page's opt-in before an external sheet applies; a missed opt-in rejects the
    // leaving page's transition ("ViewTransition opt-in disabled").
    for (const route of ['', 'home', 'about', 'experience', 'technologies']) {
        const html = await page(route), head = html.slice(0, html.indexOf('</head>'));
        const optIn = head.search(/<style>[^<]*@view-transition\s*\{\s*navigation:\s*auto;?\s*\}/);
        expect(optIn).toBeGreaterThan(-1);
        const sheet = head.indexOf('<link rel="stylesheet"');
        if (sheet > -1) expect(optIn).toBeLessThan(sheet);
    }
});
