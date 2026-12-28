/**
 * Scene-based explainer videos (src/lib/explainer/film.ts): plays every step in the 16:9 and 9:16 layouts
 * and fails when boxes overlap, leave the stage, or the caption or status text doesn't fit.
 * Bundles the specs itself, so it needs neither a build nor the preview server.
 *
 *   npm run qa -- films                 all of them
 *   node scripts/qa/films.mjs az-305    one exam, or part of an id; add --shots for a contact sheet per video
 */
import { build } from 'esbuild';
import { mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { launch, SHOTS, finish } from './lib.mjs';

const args = process.argv.slice(2);
const shots = args.includes('--shots');
const only = args.filter((a) => !a.startsWith('--'));
const base = 'src/explainers';
const files = readdirSync(base).filter((e) => statSync(join(base, e)).isDirectory())
  .flatMap((e) => readdirSync(join(base, e)).filter((f) => f.endsWith('.ts')).map((f) => `${e}/${f}`))
  .filter((f) => readFileSync(join(base, f), 'utf8').includes('explainer/film'))
  .filter((f) => !only.length || only.some((o) => f.includes(o)));

const out = await build({
  stdin: { contents: files.map((f, i) => `import s${i} from './${base}/${f}';`).join('\n') + `\nwindow.FILMS=[${files.map((_, i) => `s${i}`).join(',')}];`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, write: false, format: 'iife', logLevel: 'error',
});
const kit = readFileSync('src/lib/explainer/kit.css', 'utf8');

const b = await launch();
const page = await b.newPage({ viewport: { width: 1920, height: 1920 } });
const fail = [];
page.on('pageerror', (e) => fail.push(`script error: ${e.message}`));
await page.setContent(`<style>*{box-sizing:border-box}body{margin:0}svg{display:block}${kit} .xv{margin:0;border:0} .xv *{transition:none!important;animation-duration:0s!important}</style><div class="xv xv-started"></div>`);
await page.addScriptTag({ content: out.outputFiles[0].text });

const n = await page.evaluate(() => window.FILMS.length);
for (let i = 0; i < n; i++) {
  for (const layout of ['land', 'port']) {
    const r = await page.evaluate(({ i, layout }) => {
      const f = window.FILMS[i];
      const xv = document.querySelector('.xv');
      const css = f.css.replace(/@L\b/g, '.xv-land .xv-stage').replace(/@P\b/g, '.xv-port .xv-stage').replace(/@S\b/g, '.xv-stage');
      const one = (k) => `<div class="xv-canvas xv-${layout}" data-k="${k}" style="position:relative;left:0;top:0;transform:none"><div class="xv-caption"><div class="xv-num">STEP 0${k + 1} / 06</div><div class="xv-title"></div><div class="xv-desc"></div></div><div class="xv-stage">${f.html}</div><div class="xv-status"><svg viewBox="0 0 24 24"></svg><span class="xv-status-text"></span></div><div class="xv-cc"></div></div>`;
      xv.innerHTML = `<style>${css}</style><div class="sheet" style="display:grid;grid-template-columns:repeat(${layout === 'land' ? 2 : 6},max-content);gap:12px;width:max-content;background:#445">${f.stages.map((_, k) => one(k)).join('')}</div>`;
      const bad = [];
      const canvases = [...xv.querySelectorAll('.xv-canvas')];
      canvases.forEach((c, k) => {
        const s = f.stages[k], at = `${f.id} [${layout}] step ${k + 1}`;
        const stage = c.querySelector('.xv-stage');
        c.querySelector('.xv-title').textContent = s.title;
        c.querySelector('.xv-desc').textContent = s.desc;
        c.querySelector('.xv-status-text').textContent = s.status;
        c.querySelector('.xv-cc').textContent = s.say;
        if (s.key && !s.title.includes(s.key)) bad.push(`${at}: key "${s.key}" isn't in the title`);
        const m = { q: (x) => stage.querySelector(x), qa: (x) => [...stage.querySelectorAll(x)], instant: true, port: layout === 'port', after: (_, fn) => fn(), every() {}, shake() {}, sfx: new Proxy({}, { get: () => () => {} }) };
        for (let j = 0; j <= k; j++) f.stages[j].run(m);
        const S = stage.getBoundingClientRect();
        const box = (e) => e.getBoundingClientRect();
        const name = (e) => e.dataset?.n ?? e.textContent.trim().slice(0, 30);
        const cards = [...stage.querySelectorAll('.fl-n.fl-in')];
        const parts = cards.flatMap((e) => [[name(e), box(e.querySelector('.fl-c')), e], ...(e.querySelector('.fl-tag.fl-in') ? [[`tag "${e.querySelector('.fl-tag').textContent}"`, box(e.querySelector('.fl-tag')), e]] : [])]);
        parts.push(...[...stage.querySelectorAll('.fl-frame b')].map((e) => [`frame label "${e.textContent}"`, box(e), e]));
        for (const [nm, r] of parts) if (r.left < S.left - 8 || r.right > S.right + 8 || r.top < S.top - 8 || r.bottom > S.bottom + 8) bad.push(`${at}: ${nm} leaves the stage`);
        for (let a = 0; a < parts.length; a++) for (let z = a + 1; z < parts.length; z++) {
          if (parts[a][2] === parts[z][2]) continue;
          const A = parts[a][1], B = parts[z][1];
          if (Math.min(A.right, B.right) - Math.max(A.left, B.left) > 1 && Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 1) bad.push(`${at}: ${parts[a][0]} overlaps ${parts[z][0]}`);
        }
        const boxes = cards.map((e) => [e.dataset.n, box(e.querySelector('.fl-c'))]);
        for (const w of stage.querySelectorAll('.fl-w.fl-live')) {
          const ends = w.dataset.w.split('-');
          const pts = w.getAttribute('d').slice(1).split('L').map((q) => q.split(' ').map(Number)).map(([x, y]) => [S.left + (x / 100) * S.width, S.top + (y / 100) * S.height]);
          for (const [nm, r] of boxes) {
            if (ends.includes(nm) || (f.through ?? []).includes(nm)) continue;
            const hit = pts.slice(1).some(([x1, y1], i) => { const [x0, y0] = pts[i]; for (let k = 0; k <= 80; k++) { const X = x0 + ((x1 - x0) * k) / 80, Y = y0 + ((y1 - y0) * k) / 80; if (X > r.left + 6 && X < r.right - 6 && Y > r.top + 6 && Y < r.bottom - 6) return true; } return false; });
            if (hit) bad.push(`${at}: line ${w.dataset.w} runs behind ${nm}`);
          }
        }
        for (const e of cards) for (const t of e.querySelectorAll('.fl-x b, .fl-x small')) if (t.scrollWidth > t.clientWidth + 1) bad.push(`${at}: text "${t.textContent}" is wider than its box`);
        const cap = c.querySelector('.xv-caption'), st = c.querySelector('.xv-status-text'), cc = c.querySelector('.xv-cc');
        if (cap.scrollHeight > cap.clientHeight + 1 || (layout === 'port' && box(cap).bottom > S.top - 4)) bad.push(`${at}: caption is too long`);
        if (st.scrollWidth > st.clientWidth + 1) bad.push(`${at}: status "${s.status}" is cut off`);
        if (layout === 'port' && box(cc).bottom > box(c).bottom - 4) bad.push(`${at}: subtitle is too long for a phone`);
        if (layout === 'land' && box(cc).top < box(stage).bottom - 90) bad.push(`${at}: subtitle covers the picture`);
      });
      const secs = f.stages.reduce((t, s) => t + s.say.split(/\s+/).length / 2.5 + 1.3, 0);
      if (f.stages.length < 5 || f.stages.length > 8) bad.push(`${f.id}: ${f.stages.length} steps (5 to 8 expected)`);
      if (secs > 110) bad.push(`${f.id}: about ${Math.round(secs)} seconds long`);
      return { id: f.id, bad };
    }, { i, layout });
    fail.push(...r.bad);
    if (shots) { mkdirSync(join(SHOTS, 'films'), { recursive: true }); await page.evaluate((l) => { document.querySelector('.sheet').style.zoom = l === 'land' ? 0.42 : 0.28; }, layout); await page.locator('.sheet').screenshot({ path: join(SHOTS, 'films', `${r.id}-${layout}.png`) }); }
  }
}
await b.close();
if (!n) fail.push('no videos found');
if (shots) console.log(`contact sheets: ${join(SHOTS, 'films')}`);
finish(`films: ${n} scene-based videos fit every step in both layouts`, [...new Set(fail)]);
