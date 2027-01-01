/**
 * Classroom tools, from teacher to CSV: make an assignment, do its labs as a learner (practice and test), hand in the
 * file, read it on the results page and save the CSV. Also presenter mode, Clear this device, teacher guides and the
 * IT page's promise: these pages talk to this site only.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, BASE, SHOTS, watch, finish } from './lib.mjs';

const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const browser = await launch(), outside = new Set();
const open = async (width, height = 900, theme = 'light') => { const c = await browser.newContext({ viewport: { width, height }, acceptDownloads: true }); await c.addInitScript((t) => { if (!localStorage.getItem('theme')) localStorage.setItem('theme', t); }, theme); c.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith(BASE)) outside.add(`${new URL(r.url()).host} from ${new URL(r.frame().url() || BASE).pathname}`); }); const p = await c.newPage(); p.setDefaultTimeout(12000); watch(p, fail); return p; };
const check = async (p, name) => { const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(over <= 0, `${name}: scrolls sideways by ${over}px`); await p.addScriptTag({ content: axe }); const v = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((x) => `${x.id} ${x.nodes.slice(0, 2).map((n) => n.target).join(', ')}`)); ok(!v.length, `${name}: ${v.join(' | ')}`); await p.screenshot({ path: join(SHOTS, `class-${name.replace(/\W+/g, '-')}.png`) }); };
const go = (p, u) => p.goto(BASE + u, { waitUntil: 'load' });
const ready = (p) => p.waitForSelector('#portal-app[data-ready]');
const shell = async (p, lines) => { if (await p.locator('#pp-shell').isHidden()) await p.click('#pp-shellbtn'); for (const l of lines) { const n = await p.locator('#pp-log .cmd').count(); await p.fill('#pp-cmd', l); await p.press('#pp-cmd', 'Enter'); await p.waitForFunction((k) => { const c = [...document.querySelectorAll('#pp-log .cmd')]; return c.length > k && !!c.at(-1).nextElementSibling; }, n); } // echoed and answered
  await p.waitForTimeout(150); };
const make = async (p, title, pick, mode) => { await go(p, '/portal/assignment/'); await p.fill('#as-title', title); for (const r of pick) await p.locator(`input[value="${r}"]`).evaluate((e) => { e.closest('details').open = true; e.click(); }); if (mode === 'exam') await p.check('[value=exam]'); await p.fill('#as-due', '2099-02-01'); return new URL(await p.inputValue('#as-link')); };
const lab = (id) => JSON.parse(readFileSync(`src/data/portal/labs/${id}.json`, 'utf8')).tasks.map((t) => t.cli).filter(Boolean);
const hand = async (p, label) => { await p.fill('#as-label', label); const [d] = await Promise.all([p.waitForEvent('download'), p.click('#as-save')]); return d.path(); };

/* ---------- teacher ---------- */
const t = await open(1280);
const link = await make(t, 'Week 3: storage', ['portal-vm-still-billing', 'portal-storage-publish-image', 'az-900/locks-and-tags'], 'practice');
ok(link.origin === 'https://azure.msdevbuild.com' && link.pathname === '/portal/assignment/' && link.hash.length > 20 && !link.search, `odd link ${link}`);
ok(/^3 labs, about \d+ minutes/.test(await t.innerText('#as-count')), 'the lab count is wrong'); await check(t, 'make 1280');
await t.selectOption('#as-pack', 'semester'); ok(await t.locator('#as-form [type=checkbox]:checked').count() > 15 && await t.getAttribute('#as-guide', 'href') === '/portal/teacher-guide/semester/', 'a pack does not fill in its labs');
const test = await make(t, 'Class test', ['portal-vm-still-billing'], 'exam');

/* ---------- learner, practice ---------- */
const s = await open(390, 844); await go(s, `/portal/assignment/${link.hash}`);
ok(await s.innerText('#as-h') === 'Week 3: storage' && /0 of 3 done/.test(await s.innerText('#as-sub')) && await s.locator('#as-make').isHidden(), 'the learner page is wrong'); await check(s, 'learner 390');
await s.click('#as-save'); ok(/nickname/.test(await s.innerText('#as-note')), 'a file without a nickname');
await s.click('[data-lab="portal-vm-still-billing"] a'); await ready(s); await s.waitForSelector('#pp-lab:not([hidden])');
ok(await s.locator('.pp-footcoffee, #pp-ad, [data-do=embed], .pp-gowrap').count() === 0 && await s.locator('.pp-sim').isVisible(), 'the assigned lab shows coffee, ads or sharing, or lost its label');
await shell(s, lab('portal-vm-still-billing')); ok(/Lab complete/.test(await s.innerText('#pp-lab')), 'the lab is not complete'); await check(s, 'assigned lab 390');
await s.reload(); await ready(s); ok(/Lab complete/.test(await s.innerText('#pp-lab')), 'a reload lost the assigned lab');
ok(!(await s.evaluate(() => JSON.parse(localStorage.getItem('msdb-azure-progress-v1') ?? '{}').labs?.['portal-vm-still-billing'])), 'an assigned lab was counted');
await s.click('.pp-labbody a[href="#/leave-lab"]'); await s.waitForURL((u) => u.pathname === '/portal/assignment/' && u.hash === link.hash); await s.waitForSelector('[data-lab="portal-vm-still-billing"][data-done=true]');
await s.click('[data-lab="portal-storage-publish-image"] a'); await ready(s); await s.waitForSelector('#pp-lab:not([hidden])'); await shell(s, lab('portal-storage-publish-image').slice(0, 2));
await go(s, `/portal/assignment/${link.hash}`); ok(/Started, 50%/.test(await s.innerText('[data-lab="portal-storage-publish-image"]')), 'half a lab is not 50%');
const f1 = await hand(s, 'Seat 12'), r1 = JSON.parse(readFileSync(f1, 'utf8'));
ok(r1.learnerLabel === 'Seat 12' && r1.labs.length === 3 && r1.labs[0].done && r1.labs[0].score === 100 && r1.labs[0].minutes >= 1 && !r1.labs[1].done && r1.labs[1].score === 50 && !r1.labs[2].done, `wrong result file ${JSON.stringify(r1.labs)}`);

/* ---------- the same learner at another computer ---------- */
const [cw] = await Promise.all([s.waitForEvent('download'), s.click('[data-pf-save]')]), cwPath = await cw.path(), s2 = await open(1280); ok(!/msdb-azure-/.test(readFileSync(cwPath, 'utf8')), 'the class file holds private progress');
await go(s2, `/portal/assignment/${link.hash}`); await s2.setInputFiles('[data-pf-file]', cwPath); await s2.waitForSelector('[data-lab="portal-vm-still-billing"][data-done=true]'); ok(/Started, 50%/.test(await s2.innerText('[data-lab="portal-storage-publish-image"]')), 'half-done work did not move to the other computer'); await s2.close();

/* ---------- learner, test mode ---------- */
const x = await open(1280, 800, 'dark'); await go(x, `/portal/assignment/${test.hash}`); await check(x, 'learner test dark');
await x.click('[data-lab] a'); await ready(x); await x.click('[data-do=exam-start]:not([data-untimed])');
ok(await x.locator('#pp-clock').isVisible() && await x.locator('#pp-labhint, #pp-show').count() === 0 && await x.locator('#pp-nimbusbtn').isHidden(), 'test mode shows help, or no clock');
await shell(x, lab('portal-vm-still-billing')); await x.click('#pp-shellbtn'); await check(x, 'test mode dark'); await x.click('[data-do=exam-end]'); await x.click('#pp-dialog [value=ok]'); await x.waitForSelector('#pp-score'); ok(/100%: passed/.test(await x.innerText('#pp-lab')), 'the test score is wrong');
await x.click('.pp-labbody a[href="#/leave-lab"]'); await x.waitForSelector('[data-lab][data-done=true]'); const f2 = await hand(x, '=Seat 13');
await x.click('[data-clear-device]'); ok(await x.evaluate(() => localStorage.length) > 0, 'one press already cleared the device'); await x.click('[data-clear-device]'); ok(await x.evaluate(() => localStorage.length) === 0, 'Clear this device left something');
await x.close();

/* ---------- teacher: results and CSV ---------- */
const edited = readFileSync(f1, 'utf8').replace('"score": 50', '"score": 99').replace('Seat 12', 'Seat 14');
await go(t, '/portal/results/'); await t.setInputFiles('#rs-files', [{ name: 'a.json', mimeType: 'application/json', buffer: readFileSync(f1) }, { name: 'b.json', mimeType: 'application/json', buffer: readFileSync(f2) }, { name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(edited) }, { name: 'photo.json', mimeType: 'application/json', buffer: Buffer.from('{"v":9}') }]);
await t.waitForFunction(() => /added/.test(document.getElementById('rs-note').textContent)); const note = await t.innerText('#rs-note'), rows = await t.innerText('#rs-rows');
ok(/^3 files added/.test(note) && /Not a result file: photo\.json/.test(note), `results note: ${note}`); ok((rows.match(/Edited after download/g) ?? []).length === 1, 'an edited file is not marked'); await check(t, 'results 1280');
const [csvFile] = await Promise.all([t.waitForEvent('download'), t.click('#rs-csv')]), csv = readFileSync(await csvFile.path(), 'utf8'), lines = csv.trim().split('\r\n');
ok(lines.length === 1 + 3 + 1 + 3 && lines.slice(1).every((l) => l.endsWith('"Self-reported, not verified"')), `CSV has ${lines.length} lines`); ok(csv.includes("'=Seat 13"), 'a formula got into the CSV'); ok(/Week 3: storage,Seat 12,"?Stopped, but still on the bill"?,Yes,100,/.test(csv), 'the CSV row is wrong');

/* ---------- broken link, presenter mode, guides, IT page ---------- */
await go(t, '/portal/assignment/#broken'); ok(await t.locator('#as-bad').isVisible(), 'a broken link has no message');
await go(t, '/portal/assignment/lab/'); await t.waitForURL((u) => u.pathname === '/portal/assignment/');
const b = await open(1366, 768); await go(b, '/portal/present/'); await ready(b); ok(await b.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize)) >= 20, 'presenter text is not large'); await shell(b, ['az group create -n rg-demo -l centralindia']); await b.click('#pp-shellbtn'); await check(b, 'present 1366');
await b.click('[data-do=new-class]'); await b.click('#pp-dialog [value=ok]'); await b.waitForFunction(() => !Object.keys(localStorage).some((k) => k.endsWith('-present') && localStorage.getItem(k).includes('rg-demo'))); ok(!(await b.evaluate(() => Object.keys(localStorage).some((k) => k === 'msdb-portal-v1'))), 'presenter mode touched the normal sandbox');
for (const g of ['az-900', 'az-104', 'ai-200', 'sc-500', 'new-joiners', 'semester']) { await go(b, `/portal/teacher-guide/${g}/`); ok(await b.locator('.tg-lab').count() >= 9, `${g} guide is short`); ok((await b.innerText('main')).includes('To discuss'), `${g} guide has no answers`); }
await check(b, 'guide 1366');
for (const [w, th] of [[320, 'dark'], [820, 'light']]) { const q = await open(w, 800, th); for (const u of ['assignment', 'results', 'it', 'teacher-guide/semester', 'present']) { await go(q, `/portal/${u}/`); if (u === 'present') await ready(q); await check(q, `${u} ${w}`); } await q.close(); }
ok(!outside.size, `requests to other sites: ${[...outside].join(', ')}`);
await browser.close();
finish('classroom tools, from assignment link to CSV', fail);
