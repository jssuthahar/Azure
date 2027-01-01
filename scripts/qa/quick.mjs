/**
 * Quick action bars: every simulation and practice area has one, and its buttons work.
 * Desktop uses the browser's real full screen; the phone pass removes it (as on iPhone),
 * so the area has to fill the window instead.
 */
import { launch, BASE, watch, finish, SHOTS } from './lib.mjs';

const b = await launch();
const fail = [];
const errs = [];
const LESSON = '/ai-300/genaiops-infrastructure/foundation-model-deployment-options/';
const AREAS = [
  ['walkthrough', LESSON, '#simulations .pt-root', null],
  ['3D scene', LESSON, '#simulations .d3', '3d'],
  ['GitHub walkthrough', '/gh-300/prompt-engineering/prompt-structure-and-context/', '#simulations .pt-root', null],
  ['lab page', '/ai-300/labs/mlo-infra-network/', '.sim-root', null],
  ['GitHub lab page', '/gh-300/labs/gh-prompting/', '.sim-root', null],
  ['smart practice', '/ai-300/practice/', '[data-fs]', null],
  ['game', '/ai-300/games/sort/', '[data-fs]', null],
  ['architecture builder', '/az-104/architect/', '.ab', null],
  ['lesson activity', '/az-900/cloud-concepts/what-is-cloud-computing/', '.ila', null],
];
const tab = (p, id) => p.evaluate((id) => [...document.querySelectorAll('#simulations [role=tab]')].find((t) => t.textContent.includes(id)).click(), id);

for (const [dev, w, h] of [['desktop', 1280, 800], ['iPhone', 390, 844]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: dev === 'iPhone', isMobile: dev === 'iPhone' });
  await ctx.addInitScript((phone) => {
    try { localStorage.setItem('msdb-install-dismissed', String(Date.now())); } catch {}
    if (phone) { delete Element.prototype.requestFullscreen; delete Element.prototype.webkitRequestFullscreen; }
  }, dev === 'iPhone');
  const p = await ctx.newPage();
  watch(p, errs);
  p.on('dialog', (d) => d.accept());
  const covers = (sel) => p.waitForFunction((sel) => {
    const a = [...document.querySelectorAll(sel)].find((x) => x.classList.contains('is-full'));
    if (!a) return false;
    const r = a.getBoundingClientRect();
    return Math.abs(r.left) < 2 && Math.abs(r.top) < 2 && Math.abs(r.width - innerWidth) < 2 && Math.abs(r.height - innerHeight) < 2;
  }, sel, { timeout: 5000 }).then(() => true, () => false);

  for (const [name, url, sel, sim] of AREAS) {
    const at = `${dev} ${name}`;
    await p.goto(BASE + url, { waitUntil: 'load' });
    if (sim === '3d') await tab(p, '3D');
    const area = p.locator(sel).first();
    const full = area.locator('[data-quick="full"]').first();
    if (!(await full.isVisible().catch(() => false))) { fail.push(`${at}: no full screen button`); continue; }
    const small = await area.locator('.qb-b:visible').evaluateAll((bs) => bs.filter((x) => x.offsetHeight < 36).length);
    if (small) fail.push(`${at}: ${small} quick button(s) under 36px tall`);
    await full.click();
    if (!(await covers(sel))) fail.push(`${at}: full screen does not fill the screen`);
    else {
      const s = await area.evaluate((a) => {
        const r = a.querySelector('[data-quick="full"]').getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        const stage = a.querySelector('.pt-frame, .d3-view');
        return { label: a.querySelector('[data-quick="full"]').textContent.trim(), reach: !!hit?.closest('[data-quick="full"]'), wide: a.scrollWidth - a.clientWidth, stage: stage && getComputedStyle(stage).display !== 'none' ? stage.getBoundingClientRect().height : null };
      });
      if (!/Exit full screen/.test(s.label)) fail.push(`${at}: button still says "${s.label}" in full screen`);
      if (!s.reach) fail.push(`${at}: the exit button is covered or off screen`);
      if (s.wide > 1) fail.push(`${at}: full screen scrolls sideways by ${s.wide}px`);
      if (s.stage !== null && s.stage < 250) fail.push(`${at}: simulation is only ${Math.round(s.stage)}px tall in full screen`);
      await p.screenshot({ path: `${SHOTS}/quick-${at.replace(/\W+/g, '-')}.png` });
      await full.click();
    }
    if (!(await p.waitForFunction(() => !document.querySelector('.is-full') && !document.documentElement.classList.contains('fs-lock'), null, { timeout: 5000 }).then(() => true, () => false))) fail.push(`${at}: could not leave full screen`);
  }

  // Auto play moves on by itself, Pause holds, Restart goes back to the first step.
  await p.goto(BASE + LESSON, { waitUntil: 'load' });
  const pt = p.locator('#simulations .pt-root');
  const step = () => pt.locator('.pt-cap-n').textContent();
  await pt.locator('[data-quick="play"]').click();
  if (!(await p.waitForFunction(() => /^Step 2 /.test(document.querySelector('#simulations .pt-cap-n').textContent), null, { timeout: 30000 }).then(() => true, () => false))) fail.push(`${dev}: auto play did not move to step 2`);
  if (!/Pause/.test(await pt.locator('[data-quick="play"]').textContent())) fail.push(`${dev}: auto play button does not offer Pause`);
  await pt.locator('[data-quick="restart"]').click();
  if (!/^Step 1 /.test(await step())) fail.push(`${dev}: restart did not go to step 1`);
  if (!/Auto play/.test(await pt.locator('[data-quick="play"]').textContent())) fail.push(`${dev}: restart left auto play running`);

  // The practice lab inside a lesson: full screen has to work through its frame.
  await tab(p, 'Practice Lab');
  const lab = p.frameLocator('.lsims-frame');
  await lab.locator('[data-quick="how"]').click();
  if (!(await lab.locator('.sim-task[data-current] details').evaluate((d) => d.open))) fail.push(`${dev} lesson lab: "Show me how" did not open the help`);
  await lab.locator('[data-quick="try"]').click();
  if (!(await lab.locator('.sim-in').inputValue())) fail.push(`${dev} lesson lab: "Try this step" did not fill in the command`);
  if (!(await lab.locator('.sim-ready').isVisible())) fail.push(`${dev} lesson lab: "Try this step" does not say to press Run`);
  const had = await lab.locator('.sim-task[data-done]').count();
  await lab.locator('.sim-run').click();
  if ((await lab.locator('.sim-task[data-done]').count()) !== had + 1) fail.push(`${dev} lesson lab: the step did not tick after Run`);
  if (await lab.locator('.sim-ready').isVisible()) fail.push(`${dev} lesson lab: the Run reminder stayed after Run`);
  await lab.locator('[data-quick="full"]').click();
  const labFull = await p.waitForFunction(() => { const f = document.querySelector('.lsims-frame'); const r = f.getBoundingClientRect(); return document.fullscreenElement === f || (Math.abs(r.left) < 2 && Math.abs(r.top) < 2 && Math.abs(r.width - innerWidth) < 2 && Math.abs(r.height - innerHeight) < 2); }, null, { timeout: 5000 }).then(() => true, () => false);
  if (!labFull) fail.push(`${dev} lesson lab: full screen does not fill the screen`);
  else await p.screenshot({ path: `${SHOTS}/quick-${dev}-lesson-lab.png` });
  await lab.locator('[data-quick="full"]').click();

  await p.goto(`${BASE}/ai-300/practice/`, { waitUntil: 'load' });
  await p.click('[data-quick="five"]');
  if (!/\b5\b/.test(await p.textContent('#sp-count'))) fail.push(`${dev} smart practice: Quick 5 did not start 5 questions ("${await p.textContent('#sp-count')}")`);
  await ctx.close();
}
await b.close();
finish('quick actions', [...fail, ...errs]);
