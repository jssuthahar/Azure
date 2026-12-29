import { launch, BASE } from './lib.mjs';
const S = '/private/tmp/claude-501/s/781307948295/scratchpad/'; const b = await launch(); const errs = [];
const bc = '/az-305/business-continuity-solutions/', inf = '/az-305/infrastructure-solutions/';
const L = [bc+'design-recovery-objectives-and-site-recovery/', bc+'design-relational-data-high-availability/', inf+'assess-workloads-for-migration/', inf+'migrate-workloads-to-iaas-and-paas/', inf+'migrate-databases-to-azure/', inf+'migrate-unstructured-data/'];
const page = await (await b.newContext({ viewport: { width: 1440, height: 1500 } })).newPage(); const shots = [];
for (const u of L) { const c = await b.newContext({ viewport: { width: 1000, height: 900 } }); const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => errs.push(e.message));
  try { await p.goto(BASE + u + '#sim-3d', { waitUntil: 'load' }); const f = p.locator('#simulations figure.d3').first(); await f.scrollIntoViewIfNeeded(); await p.waitForTimeout(4000); shots.push((await f.screenshot()).toString('base64')); console.log(u, await f.locator('.d3-step-title').first().textContent()); } catch (e) { console.log(u, String(e).slice(0, 200)); } await c.close(); }
await page.setContent(shots.map((s) => `<img style="width:49%;margin:2px" src="data:image/png;base64,${s}">`).join('')); await page.waitForTimeout(500); await page.screenshot({ path: S + 'dsheet.png', fullPage: true }); await b.close(); console.log('errors', errs);
