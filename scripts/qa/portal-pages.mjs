/** Practice portal service, lab and error pages: no sideways scroll, accessible in light and dark, readable without JavaScript, buttons open the right screen. */
import { readFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch, BASE, watch, finish } from './lib.mjs';

const paths = ['portal-pages', 'portal-lab-pages', 'portal-orgs'].flatMap((f) => [...readFileSync(`src/data/${f}.ts`, 'utf8').matchAll(/^ {4}path: '([^']+)'/gm)].map((m) => m[1]));
const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8'), shots = join(tmpdir(), 'msdb-qa-shots'), fail = [];
mkdirSync(shots, { recursive: true });
const browser = await launch();
if (paths.length < 34) fail.push(`only ${paths.length} pages found`);
for (const [w, theme] of [[320, 'light'], [390, 'dark'], [820, 'light'], [1280, 'dark']]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
  await ctx.addInitScript((t) => localStorage.setItem('theme', t), theme);
  const p = await ctx.newPage(); watch(p, fail);
  for (const u of paths) {
    await p.goto(BASE + u, { waitUntil: 'load' });
    await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (over > 0) fail.push(`${u} at ${w}px scrolls sideways by ${over}px`);
    await p.addScriptTag({ content: axe });
    const bad = await p.evaluate(async () => (await window.axe.run('article.pg', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 90)}`));
    if (bad.length) fail.push(`${u} at ${w}px ${theme}: ${bad.join(' | ')}`);
    if (/load-balancer|forbiddenbyrbac|inusenetwork|failing-health-probe|first-web-app|for-education/.test(u) && (w === 320 || w === 1280)) await p.screenshot({ path: join(shots, `pages-${u.split('/').at(-2)}-${w}.png`), fullPage: true });
  }
  await ctx.close();
}
const off = await browser.newContext({ javaScriptEnabled: false }), q = await off.newPage();
for (const u of paths) { await q.goto(BASE + u); if ((await q.locator('article.pg').innerText()).split(/\s+/).length < 300) fail.push(`${u}: too little text without JavaScript`); }
await off.close();
const go = await browser.newPage();
await go.goto(`${BASE}/portal/key-vault/`);
await go.click('.pg .big-btn');
await go.waitForFunction(() => /create a key vault|key vault/i.test(document.querySelector('main h1, #pp-main h1, h1')?.textContent ?? ''), null, { timeout: 15000 }).catch(() => fail.push('key vault page: the button does not open its create form'));
if (!go.url().includes('#/create/key-vault')) fail.push(`key vault page opened ${go.url()}`);
for (const u of ['/portal/app/', '/embed/practice-portal/']) for (const width of [320, 1280]) {
  await go.setViewportSize({ width, height: 800 });
  await go.goto(BASE + u, { waitUntil: 'load' });
  if (!(await go.evaluate(() => { const i = document.querySelector('.pp-brand img'); return i?.naturalWidth > 0 && i.getBoundingClientRect().width >= 32; }))) fail.push(`${u} at ${width}px: the logo is missing`);
  if (!(await go.evaluate(() => { const r = document.querySelector('.pp-sim').getBoundingClientRect(); return r.width > 20 && r.left >= 0 && r.right <= innerWidth && /for education only/.test(document.querySelector('.pp-legal').innerText); }))) fail.push(`${u} at ${width}px: it does not say it is a simulation for education only`);
}
await browser.close();
finish(`${paths.length} portal service, lab and error pages`, fail);
