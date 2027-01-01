/**
 * Study tools end to end: smart practice (spaced repetition + readiness), lesson quiz → review deck,
 * study plan + calendar file, the lesson tutor in Ask Nimbus, and every guided lab whose tasks
 * can all be done from Cloud Shell (run through the lab's own "Try it" commands, && chains included).
 */
import { tmpdir } from 'node:os';
import { launch, BASE, watch, finish } from './lib.mjs';

/** Guided labs whose every task can be completed with its own "Try it in Cloud Shell" command. */
const LABS_CLI_ONLY = ['tags-chargeback', 'vm-power-states', 'cli-storage', 'readonly-lock', 'scale-sets',
  'service-models', 'serverless-function', 'hybrid-arc', 'containers', 'build-network', 'vpn-gateway', 'dns-private-endpoint',
  'identity-access', 'conditional-access', 'policy-guardrails', 'bicep-deploy', 'monitor-alerts', 'migrate-databox'].map((id) => `az-900/labs/${id}`)
  .concat(['dev-acr', 'dev-app-service-container', 'dev-container-apps', 'dev-keda', 'dev-aks', 'dev-cosmos', 'dev-cosmos-vector',
    'dev-postgres', 'dev-redis', 'dev-service-bus', 'dev-event-grid', 'dev-functions', 'dev-key-vault', 'dev-observe'].map((id) => `ai-200/labs/${id}`))
  .concat(['gh-cli-setup', 'gh-cli-scripts', 'gh-instructions', 'gh-tests', 'gh-mcp-agents', 'gh-seats-audit',
    'gh-prompting', 'gh-code-maintenance'].map((id) => `gh-300/labs/${id}`))
  .concat(['adm-entra-users-licenses', 'adm-sspr-pilot', 'adm-rbac-hierarchy', 'adm-policy-locks-cost', 'adm-storage-lockdown', 'adm-storage-protect',
    'adm-storage-accounts', 'adm-storage-files-azcopy', 'adm-vm-bicep', 'adm-vm-size-disks', 'adm-vm-move', 'adm-vm-availability', 'adm-containers',
    'adm-app-service-plan', 'adm-app-service-domain-tls', 'adm-app-service-backup-network', 'adm-net-hub-spoke', 'adm-net-nsg-asg', 'adm-net-private-access',
    'adm-net-load-balancer', 'adm-ops-monitor-logs', 'adm-ops-alerts-insights', 'adm-ops-vm-backup', 'adm-ops-bcdr'].map((id) => `az-104/labs/${id}`));

const b = await launch();
const fail = [];
const errs = [];
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
await ctx.addInitScript(() => { try { localStorage.setItem('msdb-install-dismissed', String(Date.now())); } catch {} });
const p = await ctx.newPage();
watch(p, errs);
p.on('dialog', (d) => d.accept());
const deck = () => p.evaluate(() => JSON.parse(localStorage.getItem('msdb-azure-review-v1') || '{}'));

// 1. Smart practice: a 5-question session updates the deck and the readiness card.
await p.goto(`${BASE}/az-900/practice/`, { waitUntil: 'networkidle' });
await p.selectOption('#sp-size', '5');
await p.click('.sp-mode[data-mode="smart"]');
for (let i = 0; i < 5; i++) {
  await p.click('#sp-opts .opt >> nth=0');
  await p.click('#sp-check');
  await p.click('#sp-next');
}
if (!(await p.isVisible('#sp-done'))) fail.push('practice: summary not shown after 5 questions');
const n1 = Object.keys(await deck()).length;
if (n1 < 5) fail.push(`practice: expected ≥5 cards in the review deck, got ${n1}`);
if ((await p.textContent('#sp-answered')).trim() === '0') fail.push('practice: readiness card did not update');

// 2. A lesson quiz feeds the same deck.
await p.goto(`${BASE}/az-900/cloud-concepts/iaas/`, { waitUntil: 'networkidle' });
await p.evaluate(() => document.querySelectorAll('.kc fieldset').forEach((f) => f.querySelector('input')?.click()));
await p.click('.kc button[type=submit]');
const n2 = Object.keys(await deck()).length;
if (n2 <= n1) fail.push('lesson quiz: answers were not added to the review deck');

// 3. Lesson tutor in Ask Nimbus.
await p.click('[data-tutor-open]');
await p.getByRole('button', { name: /Explain it simpler/ }).first().click();
const log = await p.textContent('#ask-log');
if (!/empty flat/i.test(log)) fail.push('tutor: "Explain it simpler" did not show the lesson\'s Eli10 text');
await p.getByRole('button', { name: /Quiz me/ }).last().click();
await p.getByRole('button', { name: /Show the answer/ }).last().click();
// Tutor "Walk me through the portal" opens the Azure Portal tab in place.
await p.getByRole('button', { name: /Walk me through the portal/ }).last().click();
await p.getByRole('button', { name: /Start the portal walkthrough/ }).last().click();
if ((await p.getAttribute('#lsim-t-portal', 'aria-selected')) !== 'true') fail.push('tutor: portal button did not open the Azure Portal tab');
await p.click('#ask-close');

// 3a. Bookmarks, highlights and notes on a lesson, listed on My Progress.
{
  const lesson = `${BASE}/az-900/cloud-concepts/iaas/`;
  await p.evaluate(() => localStorage.removeItem('msdb-azure-notes-v1'));
  await p.goto(lesson, { waitUntil: 'networkidle' });
  await p.click('[data-view-btn="full"]');
  await p.click('[data-bookmark-btn]');
  if ((await p.getAttribute('[data-bookmark-btn]', 'aria-pressed')) !== 'true') fail.push('notes: bookmark button did not toggle');
  const select = () => p.evaluate(() => {
    const t = document.querySelector('.lesson-section[data-section="technical"] p');
    const node = [...(t?.childNodes ?? [])].find((n) => n.nodeType === 3 && n.data.trim().length > 20);
    if (!node) return false;
    t.scrollIntoView({ block: 'center' });
    const r = document.createRange();
    r.setStart(node, 0);
    r.setEnd(node, Math.min(node.data.length, 30));
    getSelection().removeAllRanges();
    getSelection().addRange(r);
    document.dispatchEvent(new PointerEvent('pointerup'));
    return true;
  });
  if (!(await select())) fail.push('notes: no lesson text to select');
  await p.waitForSelector('#hl-bar:not([hidden])', { timeout: 3000 }).catch(() => fail.push('notes: selection bar did not appear'));
  await p.click('#hl-bar [data-hl-color="green"]');
  if ((await p.locator('mark.hl-green').count()) < 1) fail.push('notes: highlight was not painted');
  await p.reload({ waitUntil: 'networkidle' });
  await p.click('[data-view-btn="full"]');
  if ((await p.locator('mark.hl-green').count()) < 1) fail.push('notes: highlight did not come back after reload');
  await p.locator('mark.hl[id^="note-"]').first().click();
  await p.click('#hl-pop [data-pop-edit]');
  await p.fill('#note-dlg-text', 'Remember: IaaS means I patch the OS.');
  await p.click('#note-dlg button[value="save"]');
  if ((await p.locator('mark.hl-noted').count()) < 1) fail.push('notes: note was not saved on the highlight');
  await p.click('[data-notes-open]');
  if ((await p.locator('#notes-list li').count()) !== 1) fail.push('notes: panel should list 1 note');
  await p.click('[data-notes-close]');
  await p.goto(`${BASE}/progress/#notes`, { waitUntil: 'networkidle' });
  const txt = await p.textContent('#notes');
  if (!/IaaS means I patch the OS/.test(txt) || (await p.locator('#pg-bookmarks a').count()) < 1) fail.push('notes: My Progress did not list the bookmark and note');
  // Cheat sheet shows the note in "My highlights and notes".
  await p.goto(`${BASE}/az-900/cheat-sheet/`, { waitUntil: 'networkidle' });
  if (!(await p.isVisible('#my-notes')) || !/IaaS means I patch the OS/.test(await p.textContent('#my-notes'))) fail.push('notes: cheat sheet did not show my highlights');
  await p.evaluate(() => localStorage.removeItem('msdb-azure-notes-v1'));
  await p.goto(`${BASE}/az-900/cheat-sheet/`, { waitUntil: 'networkidle' });
  if (await p.isVisible('#my-notes')) fail.push('notes: empty "My highlights" section should stay hidden');
}

// 3a2. Flag a lesson quiz question → it appears in Smart practice → Flagged questions.
{
  await p.goto(`${BASE}/az-900/cloud-concepts/iaas/`, { waitUntil: 'networkidle' });
  const qid = await p.getAttribute('.kc .q-flag >> nth=0', 'data-flag-id');
  await p.click('.kc .q-flag >> nth=0');
  if ((await p.getAttribute('.kc .q-flag >> nth=0', 'aria-pressed')) !== 'true') fail.push('flags: quiz flag button did not toggle');
  await p.goto(`${BASE}/az-900/practice/`, { waitUntil: 'networkidle' });
  if (!/1 flagged/.test(await p.textContent('#sp-flag-n'))) fail.push('flags: practice page did not count the flagged question');
  await p.click('.sp-mode[data-mode="flagged"]');
  if ((await p.getAttribute('#sp-flag', 'data-flag-id')) !== qid) fail.push('flags: flagged session did not open the flagged question');
  if ((await p.getAttribute('#sp-flag', 'aria-pressed')) !== 'true') fail.push('flags: practice flag button should show Flagged');
  await p.click('#sp-flag');
  if (!/None yet/.test(await p.textContent('#sp-flag-n'))) fail.push('flags: un-flagging in practice did not update the count');
  await p.click('#sp-quit');
  await p.evaluate(() => localStorage.removeItem('msdb-azure-notes-v1'));
}

// 3a3. Reading settings apply to lesson text and survive a reload.
{
  const lesson = `${BASE}/az-900/cloud-concepts/iaas/`;
  await p.goto(lesson, { waitUntil: 'networkidle' });
  const size0 = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.lesson')).fontSize));
  await p.click('[data-read-open]');
  await p.click('#read-dlg .read-opt:has(input[name="read-size"][value="xl"])');
  await p.click('#read-dlg .read-easy');
  await p.click('#read-dlg button.btn-primary[data-read-close]');
  await p.reload({ waitUntil: 'networkidle' });
  const after = await p.evaluate(() => ({ size: parseFloat(getComputedStyle(document.querySelector('.lesson')).fontSize), font: getComputedStyle(document.querySelector('.lesson')).fontFamily }));
  if (!(after.size > size0 * 1.2)) fail.push(`reading: text size did not grow (${size0} → ${after.size})`);
  if (!/Verdana/.test(after.font)) fail.push('reading: easy-read font not applied');
  await p.evaluate(() => localStorage.removeItem('msdb-reading-v1'));
}

// 3a4. Resume reading: scroll down, come back, jump back.
{
  const lesson = `${BASE}/az-900/cloud-concepts/iaas/`;
  await p.evaluate(() => localStorage.removeItem('msdb-lesson-pos-v1'));
  await p.goto(lesson, { waitUntil: 'networkidle' });
  await p.click('[data-view-btn="full"]');
  await p.evaluate(() => document.getElementById('the-technical-explanation').scrollIntoView({ block: 'start', behavior: 'instant' }));
  await p.mouse.wheel(0, 200);
  await p.waitForTimeout(1000);
  await p.goto(`${BASE}/az-900/`, { waitUntil: 'networkidle' });
  await p.goto(lesson, { waitUntil: 'networkidle' });
  await p.waitForSelector('#resume-chip:not([hidden])', { timeout: 3000 }).catch(() => fail.push('resume: "Pick up where you left off" did not appear'));
  if (await p.isVisible('#resume-chip')) {
    await p.click('#resume-go');
    const top = await p.evaluate(() => document.getElementById('the-technical-explanation').getBoundingClientRect().top);
    if (top > 150 || top < -2000) fail.push(`resume: jump landed in the wrong place (${Math.round(top)}px)`);
  }
  await p.evaluate(() => localStorage.removeItem('msdb-lesson-pos-v1'));
}

// 3a5. Course discussion (Giscus): only on the course page; the widget is faked so QA never calls giscus.app.
{
  await p.goto(`${BASE}/az-900/cloud-concepts/iaas/`, { waitUntil: 'networkidle' });
  if (await p.locator('#discussion').count()) fail.push('discussion: must not appear on lesson pages');
  await p.goto(`${BASE}/az-900/`, { waitUntil: 'networkidle' });
  if (await p.locator('#discussion').count()) {
    // Ids are set in GISCUS: check the widget gets the right settings and follows the theme.
    await p.route('https://giscus.app/client.js', (r) => r.fulfill({ contentType: 'text/javascript', body: `
      const s = document.currentScript; window.__giscus = Object.fromEntries([...s.attributes].map((a) => [a.name, a.value]));
      const f = document.createElement('iframe'); f.className = 'giscus-frame'; f.title = 'Comments'; s.after(f);` }));
    await p.evaluate(() => localStorage.setItem('msdb-giscus-preview', '1'));
    await p.reload({ waitUntil: 'networkidle' });
    await p.locator('#discussion').scrollIntoViewIfNeeded();
    await p.waitForFunction(() => window.__giscus, null, { timeout: 5000 }).catch(() => fail.push('discussion: Giscus did not load when scrolled to'));
    const g = await p.evaluate(() => window.__giscus || {});
    if (g['data-mapping'] !== 'specific' || g['data-term'] !== 'az-900 course' || !g['data-repo-id'] || g['data-reactions-enabled'] !== '1') fail.push(`discussion: wrong Giscus settings ${JSON.stringify(g)}`);
    await p.evaluate(() => localStorage.removeItem('msdb-giscus-preview'));
    await p.unroute('https://giscus.app/client.js');
  } else {
    // Not configured yet: nothing shown, and nothing fetched from giscus.app even when scrolled to the end.
    const hits = [];
    const spy = (r) => { if (r.url().includes('giscus.app')) hits.push(r.url()); };
    p.on('request', spy);
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await p.waitForTimeout(800);
    p.off('request', spy);
    if (hits.length) fail.push('discussion: giscus.app was contacted before Giscus is configured');
  }
}

// 3b. Ask Nimbus answers simulation first: 3D, then the Azure portal, then the explanation.
await p.goto(`${BASE}/az-900/`, { waitUntil: 'networkidle' });
await p.click('#ask-fab');
await p.waitForSelector('#ask-q:not([disabled])');
await p.fill('#ask-q', 'how do I create a storage account');
await p.press('#ask-q', 'Enter');
const heads = await p.locator('#ask-log .ask-head2').allTextContents();
const order = heads.map((h) => (/3D/.test(h) ? '3d' : /portal/i.test(h) ? 'portal' : /explanation/i.test(h) ? 'text' : '?')).join(',');
if (order !== '3d,portal,text') fail.push(`ask: expected 3D → portal → explanation, got "${order}"`);
if (!(await p.locator('#ask-log a.ask-go[href*="#sim-3d"]').count())) fail.push('ask: no link to the lesson\'s 3D view');
// Follow-ups, spelling, error codes, side by side, a scored round and weak spots.
const askN = async (q) => { const n = await p.locator('#ask-log .ask-msg').count(); await p.fill('#ask-q', q); await p.press('#ask-q', 'Enter'); await p.waitForFunction((c) => document.querySelectorAll('#ask-log .ask-msg').length > c + 1, n, { timeout: 8000 }).catch(() => fail.push(`ask: no reply to "${q}"`)); return (await p.locator('#ask-log .ask-msg').allTextContents()).slice(n + 1).join(' '); };
for (const [q, want] of [['explain it simpler', /Storage/i], ['storge acount', /Showing answers for/], ['ScopeLocked', /lock/i], ['vnet vs nsg', /Side by side/], ['passing score', /700/], ['what should i study next', /Start this lesson/], ['what am i weak at', /few more answers|need another look|No weak spot/], ['how do i cancel my netflix', /couldn’t find|another course/]]) {
  const a = await askN(q);
  if (!want.test(a)) fail.push(`ask: "${q}" got "${a.slice(0, 120)}"`);
}
if (!(await p.locator('#ask-log a[href="/portal/errors/scopelocked/"]').count())) fail.push('ask: ScopeLocked answer has no link to its page');
await askN('quiz me on storage with 5 questions');
for (let i = 0; i < 5; i++) {
  const quiz = p.locator('#ask-log .ask-opts').nth(i);
  await quiz.locator('button').first().click({ timeout: 8000 });
  const next = p.locator('#ask-log .ask-fb').nth(i).locator('.ask-chip').first();
  if (i === 4 && !/See my score/.test(await next.textContent())) fail.push('ask: round of 5 does not end with a score');
  await next.click();
  if (i < 4) await p.waitForFunction((c) => document.querySelectorAll('#ask-log .ask-opts').length > c, i + 1, { timeout: 8000 });
}
if (!/\d of 5 right on storage/.test(await p.textContent('#ask-log'))) fail.push('ask: no score after the round');
if (!/right on|need another look|No weak spot/.test(await askN('how am i doing'))) fail.push('ask: progress answer is missing');
await p.screenshot({ path: `${tmpdir()}/msdb-qa-shots/nimbus-chat.png` });
await p.click('#ask-close');

// 4. Study plan + .ics.
await p.goto(`${BASE}/az-900/study-plan/`, { waitUntil: 'networkidle' });
await p.click('#pl-form button[type=submit]');
const days = await p.locator('#pl-days > li').count();
if (days < 5) fail.push(`study plan: expected a schedule, got ${days} day(s)`);
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#pl-ics')]);
const ics = await (await dl.createReadStream()).toArray().then((c) => Buffer.concat(c).toString());
if (!/BEGIN:VCALENDAR[\s\S]*RRULE:FREQ=DAILY[\s\S]*END:VCALENDAR/.test(ics)) fail.push('study plan: calendar file is malformed');
await p.goto(`${BASE}/progress/?exam=az-900`, { waitUntil: 'networkidle' });
if (/No .*study plan yet/.test(await p.textContent('#pg-today'))) fail.push('progress: today\'s plan card did not pick up the plan');

// 4c. Certificate page: all exams stay listed whatever was earned, and each opens its own certificate.
{
  const c2 = await b.newContext({ viewport: { width: 360, height: 800 } });
  const q = await c2.newPage();
  const at = new Date().toISOString();
  const mock = (exam) => ({ score: 36, total: 40, percent: 90, scaled: 900, mode: 'full', domains: {}, at, ...(exam ? { exam } : {}) });
  const state = () => q.evaluate(() => ({
    codes: [...document.querySelectorAll('[data-c-exam]')].filter((e) => e.getClientRects().length).map((e) => e.dataset.cExam),
    on: document.querySelector('[data-c-exam][aria-current]')?.dataset.cExam,
    go: document.querySelector('#c-take').textContent.trim(),
    claim: !document.querySelector('#c-claim').hidden, show: !document.querySelector('#c-show').hidden,
    art: document.querySelector('#c-preview svg')?.getAttribute('aria-label') ?? '',
    over: document.documentElement.scrollWidth - innerWidth,
  }));
  const expect = (label, s, want) => { for (const [k, v] of Object.entries(want)) if (s[k] !== v) fail.push(`certificate (${label}): ${k} is "${s[k]}", expected "${v}"`); if (s.codes.length < 2) fail.push(`certificate (${label}): other exams are not listed`); if (s.over > 0) fail.push(`certificate (${label}): page scrolls sideways by ${s.over}px`); };
  await q.goto(`${BASE}/certificate/`, { waitUntil: 'load' });
  const all = (await state()).codes;
  for (const slug of all) {
    await q.goto(`${BASE}/certificate/?exam=${slug}`, { waitUntil: 'load' });
    const code = slug.toUpperCase();
    const s = await state();
    expect(slug, s, { on: slug, go: `Take the ${code} mock exam`, claim: false, show: false });
    // Text must stay inside the certificate's inner border (x 56 to 1544) and the badge (x 85 to 515).
    const spill = await q.evaluate(() => [...document.querySelectorAll('#c-preview svg text')].filter((t) => { const r = t.getBBox(); const badge = !!t.closest('g[transform]'); return r.x < (badge ? 85 : 56) || r.x + r.width > (badge ? 515 : 1540); }).map((t) => t.textContent.slice(0, 50)));
    if (spill.length) fail.push(`certificate ${code}: text runs past the border: "${spill[0]}"`);
    if (!s.art.startsWith(`${code} Ready`)) fail.push(`certificate ${code}: preview shows "${s.art}"`);
  }
  // AZ-900 earned and AI-300 passed: both states must keep the full list.
  await q.evaluate((m) => localStorage.setItem('msdb-azure-progress-v1', JSON.stringify({ mocks: m })), [mock(), mock('ai-300')]);
  await q.goto(`${BASE}/certificate/?exam=az-900`, { waitUntil: 'load' });
  expect('AZ-900 to claim', await state(), { on: 'az-900', claim: true, show: false });
  await q.fill('#c-name', 'QA Learner'); await q.click('#c-form button');
  expect('AZ-900 earned', await state(), { on: 'az-900', claim: false, show: true, go: 'See my AZ-900 certificate' });
  const shared = q.url();
  await q.goto(`${BASE}/certificate/`, { waitUntil: 'load' });
  expect('opens on what was earned', await state(), { on: 'az-900', show: true });
  await q.click('[data-c-exam="ai-300"]'); await q.waitForURL(/exam=ai-300/);
  expect('AI-300 to claim', await state(), { on: 'ai-300', claim: true, go: 'Claim my AI-300 certificate' });
  await q.evaluate(() => localStorage.clear()); // someone else opens the shared link
  await q.goto(shared, { waitUntil: 'load' });
  expect('shared link', await state(), { show: true, claim: false });
  if (!(await q.evaluate(() => document.querySelector('#c-show').compareDocumentPosition(document.querySelector('#c-top')) & 4))) fail.push('certificate: a shared certificate should come before the exam list');
  await c2.close();
}

// 4b. My Progress follows the chosen exam: every live exam has a button, and each one drives the whole page.
const pgExams = await p.$$eval('[data-pg-exam]', (els) => els.map((e) => ({ slug: e.dataset.pgExam, code: e.textContent.trim() })));
if (pgExams.length < 2) fail.push(`progress: expected a button per live exam, got ${pgExams.length}`);
for (const { slug, code } of pgExams) {
  await p.click(`[data-pg-exam="${slug}"]`);
  const r = await p.evaluate((slug) => ({
    pressed: [...document.querySelectorAll('[data-pg-exam][aria-pressed="true"]')].map((e) => e.dataset.pgExam).join(),
    codes: [...document.querySelectorAll('[data-pg-code]')].map((e) => e.textContent),
    links: [...document.querySelectorAll('[data-pg-href], #pg-topics a, #pg-mocks a, [data-mx-body] a')].map((a) => a.getAttribute('href')),
    lessons: document.querySelectorAll('#pg-topics a').length,
    plan: document.querySelector('#pg-today').textContent,
    cert: document.querySelector('#pg-cert').textContent,
    mastery: document.querySelector('[data-mx-body]').textContent,
  }), slug);
  if (r.pressed !== slug) fail.push(`progress ${code}: pressed button is "${r.pressed}"`);
  if (r.codes.some((c) => c !== code)) fail.push(`progress ${code}: labels say ${[...new Set(r.codes)].join(', ')}`);
  const wrong = r.links.filter((h) => !h.startsWith(`/${slug}/`));
  if (wrong.length) fail.push(`progress ${code}: link to another exam ${wrong[0]}`);
  if (!r.lessons) fail.push(`progress ${code}: no lessons listed`);
  if (!r.cert.includes(code)) fail.push(`progress ${code}: certificate card is for another exam`);
  if (!r.mastery.includes(`${code} overall`)) fail.push(`progress ${code}: mastery section did not follow`);
  if (slug !== 'az-900' && !r.plan.includes(`No ${code} study plan yet`)) fail.push(`progress ${code}: shows another exam's plan`);
}

// 5. Exam day + cheat sheet render.
for (const u of ['/az-900/exam-day/', '/az-900/cheat-sheet/']) {
  const r = await p.goto(`${BASE}${u}`, { waitUntil: 'networkidle' });
  if (!r.ok()) fail.push(`${u}: HTTP ${r.status()}`);
}

// 6. Labs that can be finished entirely from Cloud Shell.
for (const id of LABS_CLI_ONLY) {
  await p.goto(`${BASE}/${id}/`, { waitUntil: 'networkidle' });
  const total = await p.locator('.sim-task').count();
  for (let i = 0; i < total; i++) {
    const btn = p.locator(`.sim-task[data-i="${i}"] .sim-try`);
    if (!(await btn.count())) continue;
    await btn.evaluate((el) => /** @type {HTMLElement} */ (el).click());
    await p.press('.sim-in', 'Enter');
    await p.waitForTimeout(50);
    // answer any y/n questions in the chain (a delete; Copilot CLI's folder trust and tool permission)
    for (let q = 0; q < 5 && /\(y\/n/.test((await p.textContent('.sim-prompt')) || ''); q++) {
      await p.fill('.sim-in', 'y');
      await p.press('.sim-in', 'Enter');
      await p.waitForTimeout(50);
    }
  }
  const done = Number(await p.textContent('.sim-done'));
  if (done !== total) fail.push(`lab ${id}: ${done}/${total} tasks completed from the lab's own commands`);
}

// Top bar search: every live exam is findable from any page, and an exam's own pages list that exam first.
{
  const live = (await (await fetch(`${BASE}/coach.json`)).json()).exams;
  const first = async (url, q) => {
    await p.goto(BASE + url, { waitUntil: 'load' });
    await p.fill('#topic-q', q);
    const li = p.locator('#topic-list .ss-opt').first();
    return (await li.waitFor({ timeout: 8000 }).then(() => true, () => false)) ? li.getAttribute('data-u') : 'no results';
  };
  for (const e of live) for (const q of [e.code, e.code.replace('-', '').toLowerCase()]) {
    const u = await first('/certifications/', q);
    if (u !== `/${e.slug}/`) fail.push(`top bar search "${q}" opens ${u}, expected /${e.slug}/`);
  }
  // On a phone the open search box and its results stay inside the screen.
  await p.setViewportSize({ width: 360, height: 740 });
  await p.goto(`${BASE}/certifications/`, { waitUntil: 'load' });
  await p.click('#search-toggle');
  await p.fill('#topic-q', 'drift');
  await p.locator('#topic-list .ss-opt').first().waitFor({ timeout: 8000 }).catch(() => {});
  const box = await p.evaluate(() => ['#topic-q', '#topic-list'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.height)]; }));
  if (box.some(([l, r, h]) => l < 0 || r > 360 || h < 1)) fail.push(`phone search box or results off screen: ${JSON.stringify(box)}`);
  await p.setViewportSize({ width: 1280, height: 900 });
  for (const e of live) {
    const u = await first(`/${e.slug}/`, 'mock exam');
    if (u !== `/${e.slug}/mock-exam/`) fail.push(`on /${e.slug}/ the search "mock exam" opens ${u} first`);
  }
}

// Home search: the index loads only when the box is used, and still finds lessons.
{
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });
  const h = await ctx.newPage();
  let loaded = 0;
  h.on('request', (r) => { if (r.url().endsWith('/search.json')) loaded++; });
  await h.goto(`${BASE}/`, { waitUntil: 'load' });
  if (loaded) fail.push('home downloads the search index before anyone searches');
  await h.fill('#home-search-q', 'key vault');
  const n = await h.waitForSelector('#home-search-list .ss-opt', { timeout: 10000 }).then(() => h.locator('#home-search-list .ss-opt').count()).catch(() => 0);
  if (!n) fail.push('home search shows no results for "key vault"');
  await ctx.close();
}

await b.close();
console.log(`checked smart practice, quiz→deck, tutor, study plan, exam day, cheat sheet and ${LABS_CLI_ONLY.length} Cloud Shell labs`);
finish('study tools', [...fail, ...errs]);
