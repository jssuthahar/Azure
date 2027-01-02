/**
 * Practice portal (/portal/): walks the whole thing in Chrome. Create, use and delete by portal and by
 * Cloud Shell, locks, the guided lab, corrupt data, keyboard, 360px and axe in both themes.
 */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch, BASE, SHOTS, watch, finish } from './lib.mjs';
/** The labs as they are in the repo. */
const LABS = readdirSync('src/data/portal/labs').map((f) => JSON.parse(readFileSync(`src/data/portal/labs/${f}`, 'utf8')));
const axe = createRequire(import.meta.url).resolve('axe-core');
const bad = [], errs = [];
const ok = (c, m) => { if (!c) bad.push(m); };
const b = await launch();
const open = async (opts = {}, hash = '#/home', theme = 'light') => {
  const ctx = await b.newContext({ viewport: { width: 1360, height: 850 }, reducedMotion: 'reduce', ...opts });
  await ctx.addInitScript((t) => { localStorage.setItem('theme', t); }, theme);
  const p = await ctx.newPage(); watch(p, errs); p.setDefaultTimeout(8000);
  await p.goto(`${BASE}/portal/app/${hash}`); await p.waitForSelector('#portal-app[data-ready]');
  await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
  return p;
};
/** The screen must show this text. Waits up to 4 s, so a busy computer can't fail it; text that never comes still does. */
const sees = async (loc, re, msg) => { const end = Date.now() + 4000; for (;;) { const t = await loc.innerText({ timeout: 4000 }).catch(() => ''); if (re.test(t)) return ok(true, msg); if (Date.now() > end) return ok(false, msg); await new Promise((r) => setTimeout(r, 50)); } };
const go = async (p, h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(150); };
const sh = async (p, line) => { if (await p.locator('#pp-shell').isHidden()) await p.click('#pp-shellbtn'); await p.waitForTimeout(150); await p.fill('#pp-cmd', line); await p.press('#pp-cmd', 'Enter'); await p.waitForTimeout(150); return p.locator('#pp-log').innerText(); };
const a11y = async (p, name) => { await p.addScriptTag({ path: axe }); const r = await p.evaluate(() => window.axe.run('#portal-app', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })); r.violations.forEach((v) => bad.push(`a11y ${name}: ${v.id} ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`)); };
const fits = async (p, name) => {
  const r = await p.evaluate(() => { const w = innerWidth, out = [];
    for (const e of document.querySelectorAll('#portal-app *')) { const q = e.getBoundingClientRect(); if (!q.width || !q.height || getComputedStyle(e).position === 'absolute' && q.width <= 1) continue; if (q.right > w + 1 && !e.closest('.sr-only')) out.push(`wide ${e.tagName}.${e.className?.baseVal ?? e.className}`);
      if (e.matches('button,input:not([type=checkbox]),select,.pp-btn,.pp-rail a') && q.height < 35.5) out.push(`small ${e.tagName}#${e.id}.${e.className} ${Math.round(q.height)}`); }
    return [...new Set(out)].slice(0, 5); });
  r.forEach((x) => bad.push(`${name}: ${x}`));
};
const shot = (p, n) => p.screenshot({ path: `${SHOTS}/portal-${n}.png`, timeout: 30000 });
/** Fills and sends the portal's forms. */
const form = (p) => { const val = async (o) => { for (const [k, v] of Object.entries(o)) { const e = p.locator(`[id="${k}"]`); (await e.evaluate((x) => x.tagName)) === 'SELECT' ? await e.selectOption(v) : await e.fill(v); } }, make = async (id, tabs) => { for (const [t, o] of Object.entries(tabs)) { await go(p, `#/create/${id}/${t}`); await val(o); } await go(p, `#/create/${id}/review`); await p.click('[data-t=create]'); await p.click('[data-t=go]'); }, add = async (route, o) => { await go(p, route); await p.click('[data-t=new-child]'); await val(o); await p.locator('[data-form=child] button.pp-primary').click(); await p.waitForTimeout(150); ok(!(await p.locator('#c-error').innerText({ timeout: 300 }).catch(() => '')), `${route}: ${await p.locator('#c-error').innerText({ timeout: 300 }).catch(() => '')}`); }; return { val, make, add }; };
/* Independent parts, each with its own browser context, three at a time. One part only: node scripts/qa/portal.mjs vm */
const PARTS = {
 sandbox: async () => {
  /* ---- portal: create, use, lock, delete ---- */
  let p = await open();
  await shot(p, 'home-empty');
  ok(await p.locator('.pp-invite').count() === 1, 'no profile invitation on home'); await p.evaluate(() => { document.documentElement.dataset.auth = 'in'; }); await go(p, '#/services'); await go(p, '#/home'); ok(await p.locator('.pp-invite').count() === 0, 'signed-in people are invited again'); await p.evaluate(() => { document.documentElement.dataset.auth = 'out'; });
  await go(p, '#/services'); await go(p, '#/home'); await p.click('[data-do=invite-close]'); await go(p, '#/services'); await go(p, '#/home'); ok(await p.locator('.pp-invite').count() === 0, 'closed invitation came back');
  await go(p, '#/create/storage-account/basics');
  await p.fill('#f-group', 'rg-demo'); await p.fill('#f-name', 'My Store'); await p.press('#f-name', 'Tab');
  await sees(p.locator('#f-name-e'), /3 and 24/, 'bad name not explained');
  await p.fill('#f-name', 'contoso'); await sees(p.locator('#f-name-e'), /already taken/, 'taken name not explained');
  await p.fill('#f-name', 'stdemo0142'); ok((await p.locator('#f-name-e').innerText()) === '', 'good name still shows an error');
  await sees(p.locator('#pp-summary'), /stdemo0142\.blob/, 'summary does not follow the name');
  await shot(p, 'create');
  await p.click('[data-t=step-advanced]'); await p.click('[data-t="f-allowBlobAnonymous"] label');
  await p.click('[data-t=step-tags]'); await p.fill('#tk0', 'env'); await p.fill('#tv0', 'dev');
  await p.click('[data-t=step-review]'); await p.getByText('Validation passed').waitFor();
  await p.click('[data-t=create]'); await p.click('[data-t=go]');
  await p.locator('#pp-h', { hasText: 'stdemo0142' }).waitFor();
  await shot(p, 'overview'); await a11y(p, 'overview light');
  await p.click('[data-t=b-container]'); await p.click('[data-t=new-child]'); await p.fill('#c-name', 'images'); await p.press('#c-name', 'Enter');
  await p.click('.pp-table a'); await p.click('[data-t=new-child]'); await p.fill('#c-name', 'logo.png'); await p.press('#c-name', 'Enter');
  await p.click('[data-do=try]'); await p.waitForSelector('.pp-result'); await sees(p.locator('.pp-result'), /ResourceNotFound/, 'private container should answer 404');
  await shot(p, 'url-fails');
  await go(p, '#/res/storage-account/rg-demo/stdemo0142/container/images'); await p.selectOption('#e-access', 'blob'); await p.click('[data-form=child-edit] button'); await p.click('[data-do=try]'); await p.waitForSelector('.pp-result[data-ok=true]'); await shot(p, 'url-works');
  await go(p, '#/res/resource-group/-/rg-demo/locks'); await p.fill('#l-name', 'keep'); await p.click('[data-t=lock-add]');
  await go(p, '#/res/storage-account/rg-demo/stdemo0142/locks'); await sees(p.locator('.pp-table'), /Inherited/, 'inherited lock not shown'); await shot(p, 'locks');
  await go(p, '#/res/storage-account/rg-demo/stdemo0142'); await p.click('[data-t=delete]'); await p.click('#pp-dialog [value=ok]'); await p.waitForTimeout(250); await sees(p.locator('#pp-toasts'), /ScopeLocked/, 'lock did not stop the delete'); ok(await p.evaluate(() => JSON.parse(localStorage.getItem('msdb-portal-v1')).resources.some((r) => r.name === 'stdemo0142')), 'a locked resource was deleted');
  await p.click('#pp-nimbusbtn'); await sees(p.locator('#pp-nimbus'), /A lock is protecting/, 'Nimbus did not explain the lock'); await shot(p, 'nimbus'); await a11y(p, 'nimbus'); await p.click('#pp-nimbus-b .pp-btn'); await p.waitForTimeout(150); ok(/Locks/.test(await p.locator('.pp-sub').innerText()) && /rg-demo/.test(await p.locator('#pp-h').innerText()), 'Nimbus did not link to the lock'); await p.click('#pp-nimbus [data-do=nimbus]');
  await go(p, '#/res/storage-account/rg-demo/stdemo0142/export'); await sees(p.locator('#pp-bicep'), /Microsoft\.Storage\/storageAccounts@/, 'no Bicep');
  /* ---- Cloud Shell on the same state ---- */
  ok(/stdemo0142/.test(await sh(p, 'az storage account list -o table')), 'Cloud Shell does not see the portal resource');
  await p.fill('#pp-cmd', 'az sto'); await p.press('#pp-cmd', 'Tab'); ok((await p.inputValue('#pp-cmd')) === 'az storage ', 'Tab did not complete');
  ok(/supported in this simulator/.test(await sh(p, 'az redis create -n app1 -g rg-demo')), 'unsupported command not refused');
  await sh(p, 'az storage account create -n stcli0001 -g rg-demo --sku Standard_LRS'); await go(p, '#/all'); await sees(p.locator('#pp-main'), /stcli0001/, 'portal does not see the Cloud Shell resource');
  await shot(p, 'shell');
  await sh(p, 'az lock delete -n keep -g rg-demo'); await sh(p, 'az storage account delete -n stcli0001 -g rg-demo'); await sh(p, 'y'); ok(!/stcli0001/.test(await p.locator('#pp-main').innerText()), 'delete by Cloud Shell did not reach the portal');
  await a11y(p, 'shell light'); await p.press('#pp-cmd', 'Escape'); await go(p, '#/cost'); await shot(p, 'cost');
  await p.reload(); await p.waitForSelector('#portal-app[data-ready]'); await go(p, '#/all'); await sees(p.locator('#pp-main'), /stdemo0142/, 'state lost on reload');
  await go(p, '#/res/resource-group/-/rg-demo'); await p.click('[data-t=delete]'); ok(await p.locator('#pp-dialog [value=ok]').isDisabled(), 'group delete should ask for the name'); await p.fill('#pp-typed', 'rg-demo'); await p.click('#pp-dialog [value=ok]'); await p.waitForTimeout(250);
  await go(p, '#/all'); await sees(p.locator('#pp-main'), /No resources yet/, 'deleting the group left resources');
  /* ---- search and keyboard ---- */
  await p.fill('#pp-q', 'stor'); await p.press('#pp-q', 'ArrowDown'); ok(await p.evaluate(() => !!document.activeElement.closest('#pp-found')), 'arrow keys do not reach search results'); await p.keyboard.press('Enter'); await p.waitForTimeout(150); await sees(p.locator('#pp-h'), /Storage accounts/, 'search result did not open');
  
  /* ---- share what you built: the copied code must open the same thing, in an iframe, on another site ---- */
  await sh(p, 'az group create -n rg-share -l eastus'); await sh(p, 'az storage account create -n stshare01 -g rg-share'); await p.press('#pp-cmd', 'Escape');
  /* Share one lab: the button on a lab card gives that lab's own link and code */
  await go(p, '#/labs'); await p.click('.pp-labshare >> nth=0'); const one = (await p.getAttribute('.pp-labs a >> nth=0', 'href')).slice(1);
  ok((await p.inputValue('#em-link')).endsWith(`/portal/app/#${one}`) && (await p.inputValue('#em-code')).includes(`/embed/practice-portal/#${one}"`), 'the share window has the wrong lab'); ok((await p.getAttribute('#em-wa', 'href')).includes(encodeURIComponent(`#${one}`)), 'WhatsApp link has no lab'); ok(!(await p.locator('#em-what').isVisible()), 'one lab should not offer a choice'); await shot(p, 'share-lab'); await a11y(p, 'share lab'); await p.click('#pp-dialog .pp-foot button');
  await go(p, '#/home'); await p.click('.pp-rail [data-do=embed]'); await p.fill('#em-name', 'Week 3'); await p.waitForTimeout(200);
  const code = (await p.inputValue('#em-code')).replace('https://azure.msdevbuild.com', BASE); ok(/<iframe src="[^"]+#\/setup\//.test(code), 'embed code has no setup'); await shot(p, 'embed-dialog'); await a11y(p, 'embed dialog'); await p.click('#pp-dialog .pp-foot button');
  { const ctx = await b.newContext({ viewport: { width: 1000, height: 900 } }), q = await ctx.newPage(); watch(q, errs); q.setDefaultTimeout(8000);
    // Someone else's site: 127.0.0.1 counts as a different site from localhost, so the frame gets its own storage.
    const host = createServer((_, r) => r.setHeader('content-type', 'text/html').end(`<!doctype html><title>t</title><h1>My course</h1><div style="height:1200px">Lesson text</div>${code.replace('loading="lazy"', '')}`)); await new Promise((r) => host.listen(0, '127.0.0.1', r)); host.unref(); const page = `http://127.0.0.1:${host.address().port}/`;
    await q.goto(page); const f = q.frameLocator('iframe'); await f.locator('#portal-app[data-ready]').waitFor({ state: 'attached' }); await f.getByText('stshare01').first().waitFor({ state: 'attached' });
    ok((await q.evaluate(() => scrollY)) === 0, 'the embed scrolled the host page'); ok(/Week 3/.test(await f.locator('#pp-env').innerText()), 'setup name missing'); ok(await f.locator('.pp-footcoffee').count() === 1, 'no coffee link in embed');
    await q.evaluate(() => document.querySelector('iframe').scrollIntoView({ block: 'start' })); await f.locator('#pp-shellbtn').click(); await f.locator('#pp-cmd').fill('az group create -n rg-visitor -l eastus'); await f.locator('#pp-cmd').press('Enter'); await q.waitForTimeout(500); await shot(q, 'embedded');
    await q.reload(); await q.evaluate(() => document.querySelector('iframe').scrollIntoView({ block: 'start' })); await f.locator('#portal-app[data-ready]').waitFor({ state: 'attached' }); await f.locator('.pp-rail a[href="#/services"]').click(); await f.locator('#pp-main a[href="#/list/resource-group"]').click(); await q.waitForTimeout(300); ok(/rg-visitor/.test(await f.locator('#pp-main').innerText()), "the visitor's work was not saved"); await ctx.close(); host.close(); }
  await go(p, '#/setup/broken'); await p.waitForTimeout(200); await sees(p.locator('#pp-toasts'), /Couldn't open that setup/, 'broken setup link not explained');
  await go(p, '#/all'); await sees(p.locator('#pp-main'), /stshare01/, 'a broken link lost the sandbox');
  /* ---- the intro page: ads outside the portal only ---- */
  ok(await p.locator('.ad-wrap').count() === 0 && !await p.locator('#pp-ad .ad-host').isVisible(), 'ad slot inside the portal');
  await p.click('#pp-gobtn'); await p.click('#pp-go a[href="/portal/"]'); await p.waitForURL('**/portal/'); ok(await p.locator('.ad-host').count() === 2, 'intro should have 2 ad places'); ok(await p.locator('.coffee-strip').first().isVisible(), 'no coffee strip on the intro');
  await p.context().close();
 },
 home: async () => {
  /* ---- Home: where to start, what to continue, and the short service row ---- */
  const p = await open(), start = p.locator('.pp-start');
  await sees(start, /Start here[\s\S]*Set up a project resource group[\s\S]*0 of \d+ labs done/, 'home does not say where to start');
  ok(await p.locator('.pp-stats').count() === 0, 'home shows zeros before anything exists'); ok(await p.locator('.pp-quick a').count() === 9, 'the service row should have 8 services and All services');
  ok((await p.locator('.pp-quick a').first().innerText()) === 'Resource group', 'the service row is not in the learning order');
  ok(!(await p.locator('.pp-homebar').isVisible()), 'Embed or share is twice on a wide screen'); ok(await p.locator('#portal-app a[href*="buymeacoffee"]:visible').count() === 1, 'the coffee link should be on home once');
  await go(p, '#/create'); await sees(p.locator('#pp-view'), /Entra user/, 'Create does not say Entra user');
  await go(p, '#/home'); await p.click('#pp-start'); await p.waitForSelector('#pp-lab:not([hidden])'); ok(await p.locator('.pp-start').count() === 0 && await p.locator('.pp-tiles a').count() >= 15, 'Home in a lab should list every service and no other lab');
  const lab = LABS.find((l) => l.id === 'portal-rg-project'), key = 'msdb-portal-lab-v1-portal-rg-project'; await sh(p, lab.tasks[0].cli); await p.waitForTimeout(150); const before = await p.evaluate((k) => localStorage.getItem(k), key);
  await go(p, '#/leave-lab'); await go(p, '#/home'); await sees(start, new RegExp(`Continue[\\s\\S]*${lab.title}[\\s\\S]*Step 2 of ${lab.tasks.length}`), 'home does not offer the unfinished lab'); ok(before && before === await p.evaluate((k) => localStorage.getItem(k), key), 'showing Continue changed the saved lab'); await shot(p, 'home-continue');
  await p.click('#pp-start'); await p.waitForSelector('#pp-lab:not([hidden])'); for (const t of lab.tasks.slice(1)) if (t.cli) await sh(p, t.cli); await sees(p.locator('#pp-lab'), /Lab complete/, 'the lab did not finish after Continue');
  await go(p, '#/leave-lab'); await go(p, '#/home'); await sees(start, /Next lab[\s\S]*1 of \d+ labs done/, 'home does not move to the next lab'); ok(!(await start.innerText()).includes(lab.title), 'home offers a finished lab');
  /* ---- search: short names find the service first ---- */
  for (const [q, want] of [['vm', 'Virtual machines'], ['nsg', 'Network security groups'], ['vnet', 'Virtual networks'], ['rbac', 'Resource groups'], ['serverless', 'Function apps'], ['active directory', 'Users'], ['database', 'SQL servers'], ['VMs', 'Virtual machines']]) { await p.fill('#pp-q', q); const first = await p.locator('#pp-found a').first().innerText({ timeout: 2000 }).catch(() => ''); ok(first.includes(want), `search "${q}" gives "${first.replace(/\s+/g, ' ')}" first, not ${want}`); }
  await p.fill('#pp-q', 'vm'); await p.press('#pp-q', 'Enter'); await sees(p.locator('#pp-h'), /Virtual machines/, 'Enter on "vm" does not open Virtual machines'); await p.context().close();
  const s = await open({ viewport: { width: 360, height: 740 }, hasTouch: true }); await fits(s, 'home 360'); await a11y(s, 'home 360'); ok(await s.locator('.pp-homebar').isVisible(), 'no Embed or share on a phone'); ok(await s.evaluate(() => document.querySelector('#h-rec').getBoundingClientRect().top < innerHeight * 1.5), 'the phone home is long again'); await shot(s, 'home-360'); await s.context().close();
 },
 nimbus: async () => {
  /* ---- typed questions: lessons' answers plus what the portal can do about it ---- */
  const p = await open(), panel = p.locator('#pp-nimbus'), box = p.locator('#pp-nimbus-a');
  const ask = async (q, x = p) => { await x.fill('#pp-askq', q); await x.press('#pp-askq', 'Enter'); await x.waitForFunction(() => { const t = document.querySelector('#pp-nimbus-a').innerText; return t && !t.startsWith('Looking'); }, null, { timeout: 30000 }); return box.innerText(); };
  // Signing in redraws the top bar. Nimbus must still be there, whatever character the account brings.
  for (const skin of ['cloud', 'kitten']) { await p.evaluate((x) => { localStorage.setItem('msdb-azure-plan-v1', JSON.stringify({ _coach: { skin: x, updated: Date.now() } })); window.dispatchEvent(new CustomEvent('msdb-auth', { detail: { uid: 't', name: 'Test Learner', email: 't@learn.example', photo: '' } })); window.dispatchEvent(new CustomEvent('msdb-data-change')); }, skin); await p.waitForTimeout(300); ok(await p.locator('#pp-nimbusbtn svg').isVisible(), `Nimbus is gone after sign-in (${skin})`); }
  await p.click('#pp-nimbusbtn'); await sees(panel, /Your next step[\s\S]*Begin with[\s\S]*Set up a project resource group/, 'Nimbus gives no first step on Home');
  for (const [q, want] of [['what is an nsg', /network security group/i], ['waht is a storge account', /storage account/i], ['difference between vnet and nsg', /virtual network|vnet/i], ['how do i stop paying for a vm', /Create: Virtual machine[\s\S]*Lab: /]]) { const t = await ask(q); ok(want.test(t), `Nimbus on "${q}": ${t.slice(0, 120)}`); }
  await shot(p, 'nimbus-answer'); await a11y(p, 'nimbus answer'); await fits(p, 'nimbus answer');
  ok(/don't have a good answer/.test(await ask('best pizza in chennai')), 'Nimbus answers junk'); ok(!/<img|onerror/.test(await box.innerHTML().then(async () => { await ask('<img src=x onerror=alert(1)>'); return box.innerHTML(); })), 'a question reaches the page as HTML');
  await ask('what is a key vault'); await box.locator('a[href="#/create/key-vault"]').click(); await sees(p.locator('#pp-h'), /key vault/i, 'Create from an answer does not open the form');
  await go(p, '#/real'); await sees(p.locator('#pp-nimbus-b'), /your own Azure subscription/, 'Nimbus describes the wrong screen on Take it to real Azure');
  /* ---- in a lab: two wrong tries bring one offer, never in an exam ---- */
  await go(p, '#/lab/portal-rg-project'); await p.waitForSelector('#pp-lab:not([hidden])'); await ask('what is a vm'); ok(await box.locator('a[href^="#/lab/"]').count() === 0, 'an answer inside a lab links to another lab'); await p.click('#pp-nimbus [data-do=nimbus]');
  await sh(p, 'az group create -n rg-one -l eastus'); ok(await p.locator('.pp-nudge').count() === 0, 'help offered after one try'); await sh(p, 'az group create -n rg-two -l eastus'); ok(await p.locator('.pp-nudge').count() === 1, 'no help after two tries'); ok(await panel.isHidden(), 'Nimbus opened by itself'); await shot(p, 'nudge'); await a11y(p, 'nudge'); await fits(p, 'nudge');
  await p.click('[data-do=nudge-no]'); ok(await p.locator('.pp-nudge').count() === 0, 'the offer does not close'); await sh(p, 'az group create -n rg-three -l eastus'); ok(await p.locator('.pp-nudge').count() === 0, 'the offer came back on the same step');
  const t = LABS.find((l) => l.id === 'portal-rg-project').tasks; await sh(p, t[0].cli); for (const n of ['four', 'five']) await sh(p, `az group create -n rg-${n} -l eastus`); await p.click('[data-do=nudge-yes]'); ok(await panel.isVisible() && /Task 2/.test(await panel.innerText()), 'the offer does not open the hint');
  await go(p, '#/leave-lab'); await go(p, '#/home'); await sees(p.locator('#pp-nimbus-b'), /step 2 of 3 in Set up a project resource group/, 'Nimbus does not know the unfinished lab');
  await go(p, '#/lab/portal-nsg-exam'); await p.waitForSelector('#pp-lab:not([hidden])'); ok(await panel.isHidden() && await p.locator('#pp-nimbusbtn').isHidden(), 'Nimbus stays open in an exam'); await sees(p.locator('#pp-lab'), /Nimbus is off until you leave/, 'the exam does not say why Nimbus is gone'); await go(p, '#/leave-lab'); ok(await p.locator('#pp-nimbusbtn .pp-nlabel').isVisible(), 'Nimbus does not come back after an exam'); await p.context().close();
  const s = await open({ viewport: { width: 360, height: 740 }, hasTouch: true }); await s.click('#pp-nimbusbtn'); await s.fill('#pp-askq', 'what is a subnet'); await s.press('#pp-askq', 'Enter'); await s.waitForSelector('#pp-nimbus-a h3', { timeout: 30000 }); await fits(s, 'nimbus 360'); await shot(s, 'nimbus-360'); await s.context().close();
 },
 vm: async () => {
  let p;
  /* ---- VM and NSG by portal: create with companions, connect, rules, power, resize, delete ---- */
  p = await open({}, '#/create/virtual-machine/basics');
  ok(await p.locator('#f-nic').count() === 0, 'system field in the form');
  await p.fill('#f-group', 'rg-vm'); await p.fill('#f-name', 'vm-web'); await p.selectOption('#f-size', 'Standard_B2s_v2'); await shot(p, 'vm-create');
  await p.click('[data-t=step-networking]'); ok(await p.locator('#f-subnet').count() === 0, 'subnet asked for a new network'); await shot(p, 'vm-networking'); await a11y(p, 'vm networking');
  await p.click('[data-t=step-review]'); await p.getByText('Validation passed').waitFor(); await p.click('[data-t=create]'); await p.waitForSelector('.pp-made'); ok(await p.locator('.pp-made li').count() === 5, 'companions not listed'); await shot(p, 'vm-deployed'); await p.click('[data-t=go]');
  ok(/Running/.test(await p.locator('.pp-facts').innerText()) && /203\.0\.113\./.test(await p.locator('.pp-facts').innerText()), 'VM overview lacks state or address'); ok(await p.locator('[data-t=act-start]').isDisabled(), 'Start is offered on a running VM'); await shot(p, 'vm-overview'); await a11y(p, 'vm overview');
  const connect = async (port) => { await go(p, '#/res/virtual-machine/rg-vm/vm-web/test-connect'); await p.fill('#t-port', String(port)); await p.press('#t-port', 'Enter'); await p.waitForTimeout(150); return p.locator('.pp-result').innerText(); };
  ok(/Connected/.test(await connect(22)), 'SSH should connect'); ok(/DenyAllInBound/.test(await connect(80)), 'port 80 should be blocked by the default rule'); ok(await p.inputValue('#t-source') === '203.0.113.200' && await p.inputValue('#t-port') === '80', 'the test form lost its values'); await shot(p, 'vm-blocked');
  await go(p, '#/res/network-security-group/rg-vm/vm-web-nsg/rule'); ok(await p.locator('.pp-table .pp-tag').count() === 3 && /DenyAllInBound/.test(await p.locator('.pp-table').innerText()), 'default inbound rules not shown');
  await p.click('[data-t=b-rule-outbound]'); await p.waitForTimeout(200); ok(await p.locator('.pp-table .pp-tag').count() === 3 && /DenyAllOutBound/.test(await p.locator('.pp-table').innerText()), 'default outbound rules not shown'); await p.click('[data-t=b-rule]'); await p.waitForTimeout(200); await p.click('[data-t=new-child]'); await shot(p, 'nsg-new-rule');
  await p.fill('#c-name', 'allow-http'); await p.fill('#c-priority', '300'); await p.click('[data-form=child] .pp-primary'); await sees(p.locator('#c-error'), /same Priority/, 'priority clash not explained'); await p.fill('#c-priority', '310'); await p.click('[data-form=child] .pp-primary'); await p.waitForTimeout(150); await shot(p, 'nsg-rules'); await a11y(p, 'nsg rules');
  ok(/Connected/.test(await connect(80)), 'the new rule did not open port 80'); await go(p, '#/res/network-security-group/rg-vm/vm-web-nsg/test-traffic'); await p.click('[data-form=test] .pp-primary'); await p.waitForSelector('.pp-result'); await sees(p.locator('.pp-result'), /Denied/, 'check traffic'); await shot(p, 'nsg-traffic');
  await go(p, '#/res/network-security-group/rg-vm/vm-web-nsg'); await sees(p.locator('.pp-facts'), /Used by/, 'used by missing'); await p.click('[data-t=delete]'); await p.click('#pp-dialog [value=ok]'); ok(await p.locator('#pp-toasts', { hasText: 'InUseNetworkSecurityGroup' }).waitFor({ timeout: 4000 }).then(() => true, () => false), 'no in-use error'); ok(await p.evaluate(() => JSON.parse(localStorage.getItem('msdb-portal-v1')).resources.some((r) => r.name === 'vm-web-nsg')), 'NSG in use was deleted');
  const cost = () => p.locator('#pp-cost').innerText(); await go(p, '#/res/virtual-machine/rg-vm/vm-web'); const full = await cost(); await p.click('[data-t=act-stop]'); await p.waitForTimeout(150); ok(await cost() === full, 'stopped VM should still be billed'); await shot(p, 'vm-stopped'); await p.click('[data-t=act-deallocate]'); await p.waitForTimeout(150); ok(await cost() !== full, 'deallocated VM is still billed');
  await p.click('[data-t=act-resize]'); ok(await p.inputValue('#a-size') === 'Standard_B2s_v2', 'resize does not start from the current size'); await p.selectOption('#a-size', 'Standard_B2ls_v2'); await p.click('#pp-dialog [value=ok]'); await p.locator('.pp-facts', { hasText: 'B2ls v2' }).waitFor().catch(() => bad.push('resize did nothing'));
  await go(p, '#/res/virtual-network/rg-vm/rg-vm-vnet/subnet/default'); await p.selectOption('#e-nsg', 'vm-web-nsg'); await p.click('[data-form=child-edit] button'); await p.waitForTimeout(150); await go(p, '#/res/virtual-network/rg-vm/rg-vm-vnet/subnet'); await sees(p.locator('.pp-table'), /vm-web-nsg/, 'NSG not attached to the subnet'); await shot(p, 'vnet-subnets');
  await go(p, '#/create/virtual-machine/networking'); await p.selectOption('#f-vnet', 'rg-vm-vnet'); ok(await p.inputValue('#f-subnet') === 'default', 'first subnet not chosen'); await p.selectOption('#f-nsg', ''); ok(await p.locator('#f-nsgRule').count() === 0, 'SSH rule asked without a new group');
  await go(p, '#/res/virtual-machine/rg-vm/vm-web/export'); await sees(p.locator('#pp-bicep'), /Microsoft\.Compute\/virtualMachines@/, 'no VM Bicep'); await go(p, '#/home'); await shot(p, 'home-vm'); await go(p, '#/cost'); await shot(p, 'cost-vm');
  await go(p, '#/res/virtual-machine/rg-vm/vm-web'); await p.click('[data-t=delete]'); await p.click('#pp-dialog [value=ok]'); await p.waitForTimeout(250); await sees(p.locator('#pp-toasts'), /Still there: vm-web-nic, vm-web-ip/, 'leftovers not named');
  await p.context().close();
 },
 services: async () => {
  /* ---- Key Vault by portal: the owner is turned away, takes a role, adds a secret ---- */
  let p = await open({}, '#/create/key-vault/basics'); const save = async (form) => { await p.click(`[data-form=${form}] .pp-primary`); await p.waitForTimeout(200); }, make = async () => { await p.click('[data-t=step-review]'); await p.getByText('Validation passed').waitFor(); await p.click('[data-t=create]'); await p.click('[data-t=go]'); await p.waitForSelector('.pp-facts'); };
  const inGroup = async () => { if (await p.locator('select#f-group').count()) await p.selectOption('#f-group', 'rg-s'); else await p.fill('#f-group', 'rg-s'); }, KV = '#/res/key-vault/rg-s/kv-demo-0142';
  await inGroup(); await p.fill('#f-name', 'kv-demo-0142'); await shot(p, 'kv-create'); await make(); await go(p, `${KV}/secret`); await sees(p.locator('.pp-msg'), /ForbiddenByRbac/, 'the owner should not see secrets yet'); await shot(p, 'kv-denied'); await a11y(p, 'kv denied');
  await go(p, `${KV}/iam`); await p.selectOption('#r-who', 'you@practice.example'); await p.selectOption('#r-role', 'Key Vault Secrets Officer'); await save('role'); await shot(p, 'kv-iam');
  await go(p, `${KV}/secret`); await p.click('[data-t=new-child]'); await p.fill('#c-name', 'db-password'); await p.selectOption('#c-value', 'Practice-Only-Blue-42'); await shot(p, 'kv-add'); await save('child'); await sees(p.locator('.pp-table'), /db-password/, 'secret not added'); ok(!/Blue-42/.test(await p.locator('#pp-view').innerText()), 'the list shows a secret value'); await shot(p, 'kv-secrets'); await a11y(p, 'kv secrets');
  /* ---- App Service by portal: new plan, deploy, identity, Key Vault reference, slot, swap ---- */
  const APP = '#/res/web-app/rg-s/app-demo-0142', visit = async (host = 'app-demo-0142') => { await go(p, `${APP}/test-open-site`); ok(/^https:\/\/app-demo-0142/.test(await p.inputValue('#t-url')), 'the site address is not filled in'); await p.fill('#t-url', `https://${host}.azurewebsites.net`); await p.press('#t-url', 'Enter'); await p.waitForTimeout(200); return p.locator('.pp-result').innerText(); };
  const act = async (id, pick = {}) => { await go(p, APP); const before = await p.evaluate(() => localStorage.getItem('msdb-portal-v1')); await p.click(`[data-t=act-${id}]`); for (const [k, v] of Object.entries(pick)) await p.selectOption(`#a-${k}`, v); if (Object.keys(pick).length) await p.click('#pp-dialog [value=ok]'); await p.waitForFunction((b) => localStorage.getItem('msdb-portal-v1') !== b, before, { timeout: 5000 }).catch(() => bad.push(`${id}: nothing was saved`)); };
  await go(p, '#/create/web-app/basics'); await inGroup(); await p.fill('#f-name', 'app-demo-0142'); await p.selectOption('#f-newPlanSku', 'S1'); await shot(p, 'app-create'); await make(); await shot(p, 'app-overview'); await a11y(p, 'app overview');
  await act('deploy', { package: 'shop.zip' }); ok(/500/.test(await visit()), 'the shop should fail without its setting'); await shot(p, 'app-500'); await act('identity-on'); await go(p, `${KV}/iam`); await p.selectOption('#r-who', 'app-demo-0142 (app identity)'); await p.selectOption('#r-role', 'Key Vault Secrets User'); await save('role');
  await go(p, `${APP}/setting`); await p.click('[data-t=new-child]'); await p.fill('#c-name', 'DB_PASSWORD'); await p.fill('#c-value', '@Microsoft.KeyVault(VaultName=kv-demo-0142;SecretName=db-password)'); await save('child'); await shot(p, 'app-settings'); ok(/shop is open/.test(await visit()) && /came from Key Vault/.test(await visit()), 'the Key Vault reference did not work'); await shot(p, 'app-open'); await a11y(p, 'app open');
  await go(p, `${APP}/slot`); await p.click('[data-t=new-child]'); ok(await p.locator('#c-package').count() === 0, 'system field in the slot form'); await p.fill('#c-name', 'staging'); await save('child'); await act('deploy', { package: 'hello-v2.zip', slot: 'staging' }); ok(/version 2/.test(await visit('app-demo-0142-staging')), 'slot has the wrong app'); await act('swap', { slot: 'staging' }); ok(/version 2/.test(await visit()), 'swap did nothing'); await go(p, `${APP}/slot`); await shot(p, 'app-slots');
  await go(p, `${APP}/export`); await sees(p.locator('#pp-bicep'), /Microsoft\.Web\/sites@/, 'no app Bicep'); await go(p, APP); await p.click('[data-t=delete]'); await p.click('#pp-dialog [value=ok]'); await sees(p.locator('#pp-toasts'), /had no other app/, 'the plan delete is not explained'); await p.context().close();
  /* ---- Load Balancer by portal, in its guided lab ---- */
  p = await open({}, '#/lab/portal-lb-share-traffic'); await p.waitForSelector('#pp-lab:not([hidden])'); await go(p, '#/create/load-balancer/basics'); await p.selectOption('#f-group', 'rg-shop'); await p.fill('#f-name', 'lb-shop'); await make(); await shot(p, 'lb-overview');
  const LB = '#/res/load-balancer/rg-shop/lb-shop'; for (const n of ['vm-web1VMNic', 'vm-web2VMNic']) { await go(p, '#/home'); await p.click('#pp-show'); await p.waitForSelector('[data-t=new-child]'); await p.click('[data-t=new-child]'); await p.selectOption('#c-name', n); if (n.includes('1')) await shot(p, 'lb-add-server'); await save('child'); }
  await go(p, `${LB}/probe`); await p.click('[data-t=new-child]'); await p.fill('#c-name', 'probe-web'); await p.selectOption('#c-protocol', 'Http'); await p.fill('#c-port', '80'); await save('child');
  await go(p, `${LB}/rule`); await p.click('[data-t=new-child]'); await p.fill('#c-name', 'rule-web'); await p.fill('#c-frontendPort', '80'); await p.fill('#c-backendPort', '80'); await p.selectOption('#c-pool', 'pool-web'); await p.selectOption('#c-probe', 'probe-web'); await shot(p, 'lb-rule'); await a11y(p, 'lb rule'); await save('child'); await sees(p.locator('#pp-lab'), /Lab complete/, 'the load balancer lab did not complete');
  await go(p, `${LB}/test-send-traffic`); await save('test'); await sees(p.locator('.pp-result'), /Everyone got an answer/, 'visitors got no answer'); await shot(p, 'lb-traffic'); await a11y(p, 'lb traffic'); await go(p, `${LB}/test-health`); await save('test'); await sees(p.locator('.pp-result'), /2 of 2 healthy/, 'health'); await shot(p, 'lb-health');
  await go(p, `${LB}/probe`); await p.click('[data-do=child-del]'); await p.click('#pp-dialog [value=ok]'); await sees(p.locator('#pp-toasts'), /still used by: rule-web/, 'a probe in use can be deleted'); await p.context().close();
 },
 labs: async () => {
  let p;
  /* ---- challenge: goal only, hints one step at a time, solved by Cloud Shell ---- */
  p = await open({}, '#/lab/portal-vm-cut-the-bill'); await p.waitForSelector('#pp-lab:not([hidden])'); const lab = () => p.locator('#pp-lab').innerText();
  ok(!/B2ls/.test(await lab()) && await p.locator('#pp-lab ol').count() === 0, 'the challenge gives its steps away'); await shot(p, 'challenge'); await a11y(p, 'challenge');
  await p.click('#pp-labhint'); ok(/B2ls/.test(await lab()), 'first hint'); await p.click('#pp-labhint'); await p.click('#pp-labhint'); ok(/az vm resize/.test(await lab()), 'no command'); await shot(p, 'challenge-hints');
  await sh(p, 'az vm resize -n vm-test -g rg-test --size Standard_B2ls_v2'); ok(!/az vm/.test(await lab()) && /1 of 3/i.test(await lab()), 'hints should start over for the next step'); await sh(p, 'az vm deallocate -n vm-test -g rg-test'); await sh(p, 'az disk delete -n disk-old-export -g rg-test -y'); ok(/Lab complete/.test(await lab()), 'challenge did not complete'); await p.context().close();
  /* ---- break-fix by portal ---- */
  p = await open({}, '#/lab/portal-nsg-deny-beats-allow'); await p.waitForSelector('#pp-lab:not([hidden])'); await sees(p.locator('#pp-h'), /^rg-shop$/, 'the lab does not open at its resource group'); await p.click('#pp-labhint'); await sees(p.locator('.pp-hints'), /priority/, 'the first hint only repeats the goal'); await go(p, '#/res/network-security-group/rg-shop/nsg-shop/test-traffic'); await p.click('[data-form=test] .pp-primary'); await p.waitForSelector('.pp-result'); await sees(p.locator('.pp-result'), /deny-internet/, 'the deny rule should answer'); await shot(p, 'breakfix');
  await go(p, '#/res/network-security-group/rg-shop/nsg-shop/rule/allow-https'); await p.fill('#e-priority', '120'); await p.click('[data-form=child-edit] button'); await p.waitForTimeout(200); await sees(p.locator('#pp-lab'), /Lab complete/, 'break-fix did not complete'); await p.context().close();
  /* ---- exam: clock, no help, score, time out ---- */
  p = await open({}, '#/lab/portal-nsg-exam'); await p.waitForSelector('#pp-lab:not([hidden])'); ok(await p.locator('#pp-nimbusbtn').isHidden(), 'Nimbus in an exam'); ok(!/1433/.test(await p.locator('#pp-lab').innerText()), 'exam tasks shown before the start'); await shot(p, 'exam-start'); await a11y(p, 'exam start');
  await p.click('#pp-lab [data-do=exam-start] >> nth=0'); await p.waitForTimeout(1300); await sees(p.locator('#pp-clock'), /1[45]:\d\d left/i, 'no clock'); ok(!/az network/.test(await p.locator('#pp-lab').innerText()), 'command in an exam');
  await sh(p, 'az network nsg create -n nsg-data -g rg-data'); ok(!/Done/.test(await p.locator('#pp-lab').textContent()), 'an exam gives feedback early'); await shot(p, 'exam-running');
  await p.reload(); await p.waitForSelector('#portal-app[data-ready]'); ok(await p.locator('#pp-clock').isVisible(), 'the exam did not survive a reload');
  await p.click('[data-do=exam-end]'); await p.click('#pp-dialog [value=ok]'); await p.waitForSelector('#pp-score'); await sees(p.locator('#pp-score'), /25%: not yet/, 'score'); ok(await p.evaluate(() => !JSON.parse(localStorage.getItem('msdb-azure-progress-v1') ?? '{}').labs?.['portal-nsg-exam']), 'a failed exam counted'); await shot(p, 'exam-score'); await a11y(p, 'exam score');
  await p.click('#pp-lab [data-do=reset]'); await p.click('#pp-dialog [value=ok]'); await p.locator('[data-do=exam-start]').first().click();
  for (const c of ['az network nsg create -n nsg-data -g rg-data', 'az network vnet subnet update -g rg-data --vnet-name vnet-data -n data --network-security-group nsg-data', 'az network nsg rule create -g rg-data --nsg-name nsg-data -n a --priority 200 --source-address-prefixes 10.20.1.0/24 --destination-address-prefixes 10.20.2.0/24 --destination-port-ranges 1433 --protocol Tcp', 'az network nsg rule create -g rg-data --nsg-name nsg-data -n d --priority 300 --access Deny --destination-port-ranges *']) await sh(p, c);
  await p.evaluate(() => { const k = 'msdb-portal-lab-v1-portal-nsg-exam', s = JSON.parse(localStorage.getItem(k)); s.lab.started -= 15 * 60000; localStorage.setItem(k, JSON.stringify(s)); }); await p.reload(); await p.waitForSelector('#pp-score'); await sees(p.locator('#pp-score'), /100%: passed/, 'time out did not score the work'); ok(await p.evaluate(() => !!JSON.parse(localStorage.getItem('msdb-azure-progress-v1')).labs['portal-nsg-exam']), 'passed exam not saved'); await shot(p, 'exam-passed'); await p.context().close();
  /* ---- lab, in its own environment ---- */
  p = await open({}, '#/lab/portal-storage-publish-image'); await p.waitForSelector('#pp-lab:not([hidden])');
  await p.click('#pp-show'); await p.waitForSelector('.pp-glow'); await shot(p, 'lab-show-me'); await a11y(p, 'lab light');
  ok(await p.evaluate(() => document.activeElement.id === 'f-name'), 'Show me did not focus the field');
  await p.fill('#f-name', 'rg-web'); await p.click('[data-t=step-review]'); await p.click('[data-t=create]'); await p.click('[data-t=go]'); await sees(p.locator('#pp-lab'), /1 of 4/, 'task 1 not checked');
  await p.click('#pp-show'); await p.waitForSelector('#f-allowBlobAnonymous'); await p.click('[data-t="f-allowBlobAnonymous"] label'); await p.click('[data-t=step-basics]'); await p.fill('#f-name', 'stweb0777'); await p.click('[data-t=step-review]'); await p.click('[data-t=create]'); await p.click('[data-t=go]');
  await p.click('#pp-show'); await p.click('[data-t=new-child]'); await p.fill('#c-name', 'images'); await p.selectOption('#c-access', 'blob'); await p.press('#c-name', 'Enter'); await p.waitForTimeout(150);
  await p.click('#pp-show'); await p.click('[data-t=new-child]'); await p.fill('#c-name', 'logo.png'); await p.press('#c-name', 'Enter'); await p.waitForTimeout(300);
  await sees(p.locator('#pp-lab'), /Lab complete/, 'lab did not complete'); ok(await p.locator('#pp-lab .pp-invite').isVisible(), 'no profile invitation after the lab'); await shot(p, 'lab-done');
  ok(await p.evaluate(() => { const n = document.querySelector('#pp-next'), i = document.querySelector('#pp-lab .pp-invite'), c = document.querySelector('#pp-lab .pp-coffee'); return !!n && [i, c].every((x) => x && n.compareDocumentPosition(x) & 4); }), 'Next lab is missing, or sits under the profile and coffee links');
  ok(await p.evaluate(() => !!JSON.parse(localStorage.getItem('msdb-azure-progress-v1')).labs['portal-storage-publish-image']), 'lab not saved to progress');
  ok(await p.evaluate(() => !localStorage.getItem('msdb-portal-v1')), 'the lab changed the sandbox');
  await p.click('#pp-next'); await sees(p.locator('#pp-lab'), /Your first web server/, 'Next lab does not follow the learning order'); await p.context().close();
 },
 webserver: async () => {
  /* ---- a web server that really answers: portal for the work, curl for the proof ---- */
  const p = await open({}, '#/lab/portal-vm-first-web-server'); await p.waitForSelector('#pp-lab:not([hidden])'); const { make } = form(p), IP = 'curl http://203.0.113.10', shell = () => p.click('#pp-shellbtn');
  await make('resource-group', { basics: { 'f-name': 'rg-web' } }); await make('virtual-machine', { basics: { 'f-group': 'rg-web', 'f-name': 'vm-web' } }); await sees(p.locator('#pp-lab'), /2 of 5/, 'the VM is not counted');
  await sh(p, IP); await sees(p.locator('#pp-log'), /\(28\).*timed out/, 'curl should time out while port 80 is closed'); await shell();
  await p.click('#pp-show'); await p.waitForSelector('.pp-glow[data-t=act-run-command]'); await p.click('[data-t=act-run-command]'); await a11y(p, 'run command'); await shot(p, 'run-command'); await p.click('#pp-dialog [value=ok]'); await sees(p.locator('#pp-lab'), /3 of 5/, 'nginx is not counted');
  ok(await p.locator('[data-t=act-open-port]').count() === 0, 'a command-line shortcut became a portal button');
  // Refresh in the middle: the steps, the server and the next curl all carry on from where they were.
  await p.reload(); await p.waitForSelector('#portal-app[data-ready]'); await sees(p.locator('#pp-lab'), /3 of 5/, 'a refresh lost the lab'); await sh(p, IP); await sees(p.locator('#pp-log'), /\(28\)/, 'a refresh changed the network');
  await sh(p, 'az vm open-port -g rg-web -n vm-web --port 80'); await sees(p.locator('#pp-lab'), /4 of 5/, 'open-port is not counted'); await sh(p, IP); await sees(p.locator('#pp-log'), /Welcome to nginx!/, 'no page after the rule'); await shot(p, 'web-server');
  await sh(p, 'az vm list -d -o table'); await sees(p.locator('#pp-log'), /PublicIps/, 'az vm list -d'); await sh(p, 'az vm list --query "[].name" -o tsv'); ok(!/isn't supported/.test(await p.locator('#pp-log').innerText()), '--query is refused');
  await sh(p, 'az vm deallocate -g rg-web -n vm-web'); await sees(p.locator('#pp-lab'), /Lab complete/, 'the web server lab does not finish'); await shell();
  await go(p, '#/create/virtual-machine/basics'); await p.selectOption('#f-image', 'Win2022AzureEditionCore'); ok(await p.inputValue('#f-zone') === '1', 'the form does not start in zone 1'); await shot(p, 'vm-windows'); await p.context().close();
 },
 shared: async () => {
  /* ---- a shared link to one lab, opened on a phone by someone new ---- */
  const p = await open({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }, '#/lab/portal-vm-first-web-server'); await sees(p.locator('#pp-lab'), /0 of 5/, 'the shared lab does not open'); await p.click('#pp-labtoggle').catch(() => {});
  for (const l of LABS.find((x) => x.id === 'portal-vm-first-web-server').tasks.slice(0, 4)) await sh(p, l.cli); await sh(p, 'curl -i http://203.0.113.10'); await sees(p.locator('#pp-log'), /HTTP\/1\.1 200 OK/, 'no 200 on a phone'); await fits(p, 'shared lab on a phone'); await shot(p, 'phone-web-server');
  await p.click('#pp-shellbtn'); await go(p, '#/res/virtual-machine/rg-web/vm-web/test-browse'); await p.fill('#t-url', 'http://203.0.113.10'); await p.press('#t-url', 'Enter'); await sees(p.locator('.pp-page'), /Welcome to nginx!/, 'the portal test shows no page'); ok(!/<h1>/.test(await p.locator('.pp-page').innerText()), 'the portal page shows HTML tags'); ok(await p.locator('.pp-simple').isVisible(), 'no Simplified label'); await fits(p, 'browse on a phone'); await shot(p, 'phone-browse'); await a11y(p, 'browse on a phone'); await p.context().close();
 },
 file: async () => {
  /* ---- progress to another computer, as a file ---- */
  const a = await open(); await sh(a, 'az group create -n rg-mine -l centralindia'); await a.evaluate(() => localStorage.setItem('msdb-azure-progress-v1', JSON.stringify({ done: { 'az-900/x/y': '2027-01-01' }, xp: 40, days: [], mocks: [], quizzes: {}, labs: {} })));
  await a.goto(`${BASE}/progress/`); const [d] = await Promise.all([a.waitForEvent('download'), a.click('[data-pf-save]')]), path = await d.path(); await a.locator('#move').screenshot({ path: `${SHOTS}/portal-progress-file.png` });
  const c = await open(); await c.goto(`${BASE}/progress/`); await c.setInputFiles('[data-pf-file]', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"v":1}') }); await sees(c.locator('[data-pf-note]'), /Nothing changed/, 'a wrong file is not refused');
  await c.setInputFiles('[data-pf-file]', path); await sees(c.locator('[data-pf-note]'), /^Done/, 'the progress file does not open'); ok(await c.evaluate(() => JSON.parse(localStorage.getItem('msdb-azure-progress-v1')).xp) === 40, 'progress did not arrive');
  await c.goto(`${BASE}/portal/app/#/all`); await c.waitForSelector('#portal-app[data-ready]'); await go(c, '#/list/resource-group'); await sees(c.locator('#pp-view'), /rg-mine/, 'the practice portal did not arrive'); await Promise.all([a.context().close(), c.context().close()]);
 },
 newer: async () => {
  /* ---- the newer services, by portal: function app, Entra, monitor ---- */
  const p = await open(), { val, make, add } = form(p);
  for (const c of ['az group create -n rg-n -l centralindia', 'az storage account create -n stnew0042 -g rg-n', 'az vm create -n vm-n -g rg-n --image Ubuntu2404 --public-ip-address ""', 'az network vnet create -n vnet-a -g rg-n --address-prefixes 10.50.0.0/16']) await sh(p, c); await p.click('#pp-shellbtn');
  await make('function-app', { basics: { 'f-name': 'func-n-0042' }, storage: { 'f-storage': 'stnew0042' } }); await p.click('[data-t=act-deploy]'); await p.waitForTimeout(150); await shot(p, 'new-deploy'); await a11y(p, 'deploy form');
  await p.locator('select[name=package], [id$=package]').first().selectOption('hello.zip'); await p.locator('form button.pp-primary').first().click(); await p.waitForSelector('.pp-result[data-ok=true]'); await shot(p, 'new-func'); await go(p, '#/res/function-app/rg-n/func-n-0042/function'); ok(/hello/.test(await p.locator('.pp-table').innerText()) && await p.locator('button[data-t=new-child]').count() === 0, 'functions list'); await p.click('[data-do=try]'); await sees(p.locator('.pp-result'), /401/, 'a call without the key should be refused'); await shot(p, 'new-func-401'); await a11y(p, 'function');
  await go(p, '#/create/entra-user/basics'); ok(await p.locator('#f-group, #f-location').count() === 0 && !/Tags/.test(await p.locator('.pp-steps').innerText()), 'a user has no resource group, region or tags'); await shot(p, 'new-user-form'); await val({ 'f-name': 'meera@practice.example', 'f-displayName': 'Meera Iyer' }); await go(p, '#/create/entra-user/review'); await p.click('[data-t=create]'); await p.click('[data-t=go]'); ok(!/Sample price|Location/.test(await p.locator('.pp-facts').innerText()), 'a user shows a price or a region');
  await make('entra-group', { basics: { 'f-name': 'sg-n' } }); await add('#/res/entra-group/-/sg-n/member', { 'c-name': 'meera@practice.example' }); await shot(p, 'new-group'); await a11y(p, 'group'); await go(p, '#/res/resource-group/-/rg-n/iam'); await val({ 'r-who': 'sg-n (group)', 'r-role': 'Reader' }); await p.click('[data-form=role] button'); await go(p, '#/res/entra-user/-/meera@practice.example/test-access'); await val({ 't-resource': 'stnew0042' }); await p.click('[data-form=test] button'); await sees(p.locator('.pp-result'), /sg-n \(group\) on rg-n/, 'access through a group is not explained'); await shot(p, 'new-access');
  await make('action-group', { basics: { 'f-name': 'ag-n', 'f-group': 'rg-n' }, notifications: { 'f-emailName': 'ops', 'f-email': 'ops@practice.example' } }); await make('metric-alert', { basics: { 'f-name': 'alert-n', 'f-group': 'rg-n', 'f-scope': 'vm-n' }, condition: { 'f-threshold': '70' }, actions: { 'f-actionGroup': 'ag-n' } }); await shot(p, 'new-alert'); ok(/Global/.test(await p.locator('.pp-facts').innerText()), 'an alert has no region'); await go(p, '#/res/metric-alert/rg-n/alert-n/test-simulate'); await p.click('[data-form=test] button'); await sees(p.locator('.pp-result'), /Alert fired/, 'alert does not fire'); await shot(p, 'new-alert-fired'); await a11y(p, 'alert');
  await go(p, '#/services'); await shot(p, 'new-services'); await go(p, '#/all'); ok(!/meera/.test(await p.locator('#pp-main').innerText()), 'users are listed as resources'); await p.context().close();
 },
 data: async () => {
  /* ---- SQL, Cosmos DB, container app, peering ---- */
  const p = await open(), { val, make, add } = form(p);
  for (const c of ['az group create -n rg-n -l centralindia', 'az storage account create -n stnew0042 -g rg-n', 'az vm create -n vm-n -g rg-n --image Ubuntu2404 --public-ip-address ""', 'az network vnet create -n vnet-a -g rg-n --address-prefixes 10.50.0.0/16']) await sh(p, c); await p.click('#pp-shellbtn');
  await make('sql-server', { basics: { 'f-name': 'sql-n-0042', 'f-group': 'rg-n' } }); await add('#/res/sql-server/rg-n/sql-n-0042/database', { 'c-name': 'db1' }); await shot(p, 'new-sql'); await go(p, '#/res/sql-server/rg-n/sql-n-0042/test-connect'); await p.click('[data-form=test] button'); await sees(p.locator('.pp-result'), /40615/, 'the firewall should refuse'); await add('#/res/sql-server/rg-n/sql-n-0042/firewall-rule', { 'c-name': 'office', 'c-start': '203.0.113.25', 'c-end': '203.0.113.25' }); await go(p, '#/res/sql-server/rg-n/sql-n-0042/test-connect'); await p.click('[data-form=test] button'); await sees(p.locator('.pp-result'), /Connected/, 'the rule should let the office in'); await shot(p, 'new-sql-ok'); await a11y(p, 'sql');
  await make('cosmos-account', { basics: { 'f-name': 'cosmos-n-0042', 'f-group': 'rg-n' } }); const c = '#/res/cosmos-account/rg-n/cosmos-n-0042/database'; await add(c, { 'c-name': 'shop' }); await add(`${c}/shop`, { 'c-name': 'products', 'c-partitionKey': '/productId' }); await add(`${c}/shop/products`, { 'c-name': 'p-1', 'c-key': 'p-1' }); ok(/p-1/.test(await p.locator('#pp-main').innerText()), 'item not listed'); await shot(p, 'new-cosmos'); await a11y(p, 'cosmos');
  await make('container-app', { basics: { 'f-name': 'ca-n', 'f-group': 'rg-n' }, ingress: { 'f-ingress': 'external' } }); ok(/env-ca-n/.test(await p.locator('#pp-main').innerText()), 'no environment was made'); await shot(p, 'new-aca'); await go(p, '#/res/container-app/rg-n/ca-n/test-open'); await p.click('[data-form=test] button'); await sees(p.locator('.pp-result'), /Your container app is running/, 'the app does not open'); await a11y(p, 'container app');
  await add('#/res/virtual-network/rg-n/vnet-a/peering', { 'c-name': 'to-vm', 'c-remoteVnet': (await p.evaluate(() => JSON.parse(localStorage['msdb-portal-v1']).resources.find((r) => r.def === 'virtual-network' && r.name !== 'vnet-a').name)) }); await sees(p.locator('#pp-main'), /Initiated|to-vm/, 'no peering'); await shot(p, 'new-peering'); await a11y(p, 'peering');
  await p.context().close();
 },
 ...Object.fromEntries([0, 1].map((half) => [`shows${half + 1}`, async () => {
  /* ---- every "Show me" of every guided lab lands on something you can see ---- */
  const q = await open(); for (const lab of LABS.filter((l) => l.mode === 'guided').filter((_, i) => i % 2 === half)) { await go(q, `#/lab/${lab.id}`); await q.waitForSelector('#pp-lab:not([hidden])'); await q.waitForTimeout(250); for (const [i, t] of lab.tasks.entries()) { const show = q.locator('#pp-show'); if (!(await show.isVisible())) { ok(false, `${lab.id}: no Show me for task ${i + 1}`); break; } await show.click(); await q.waitForTimeout(350); ok(await q.locator(`[data-t="${t.show.target}"]`).first().isVisible().catch(() => false), `${lab.id} task ${i + 1}: Show me finds no ${t.show.target}`);
    if (t.portalOnly) { await q.click('[data-t=new-child]'); await q.fill('#c-name', t.portalOnly.path.at(-1)); for (const [k, v] of Object.entries(t.portalOnly.props)) await q.fill(`#c-${k}`, v); await q.locator('[data-form=child] button.pp-primary').click(); } else if (t.cli) await sh(q, t.cli); await q.waitForTimeout(200); } await sees(q.locator('#pp-lab'), /Lab complete/, `${lab.id} does not finish`); }
  await q.context().close();
 }])),
 signin: async () => {
  /* ---- sign in and profile in the top bar, and one question after 5 minutes of use ---- */
  const person = { uid: 'qa', name: 'Asha Long-Name Example', email: 'asha@example.com', photo: '' };
  const auth = (q, who) => q.evaluate((d) => window.dispatchEvent(new CustomEvent('msdb-auth', { detail: d })), who);
  const use = async (q, min) => { for (let i = 0; i < min; i++) { await q.evaluate(() => document.getElementById('portal-app').dispatchEvent(new Event('wheel'))); await q.clock.runFor(60_000); } };
  const start = async (width, height, { hash = '#/home', required = false, theme = 'light', path = '/portal/app/' } = {}) => {
    const ctx = await b.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }); await ctx.addInitScript((t) => localStorage.setItem('theme', t), theme); const q = await ctx.newPage(); watch(q, errs); q.setDefaultTimeout(8000); await q.clock.install();
    if (required) await q.route(/\/portal\/app\/$/, async (r) => { const res = await r.fetch(), body = await res.text(), next = body.replace(/(&#34;|&quot;|")required\1:false/, '$1required$1:true'); ok(next !== body, 'the test could not switch "required" on'); await r.fulfill({ response: res, body: next }); });
    await q.goto(`${BASE}${path}${hash}`); await q.waitForSelector('#portal-app[data-ready]'); await q.waitForTimeout(300); return q;
  };
  await Promise.all([[320, 640], [360, 740], [1360, 850]].map(async ([w, h]) => {
    const q = await start(w, h, { theme: w === 360 ? 'dark' : 'light' }), ask = q.locator('#pp-ask'), menu = q.locator('#pp-acctmenu'), dlg = q.locator('#signin-dlg');
    ok(await q.locator('.pp-top').evaluate((e) => e.getBoundingClientRect().height) < 125, `${w}: top bar is too high`);
    await q.click('#pp-acct'); await sees(menu, /not signed in/, 'account menu is empty'); ok(await menu.evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }), `${w}: account menu runs off the screen`);
    ok(await menu.locator('a', { hasText: 'Open profile' }).getAttribute('href') === 'https://www.msdevbuild.com/profile/', 'no profile link'); await shot(q, `account-${w}`); await a11y(q, `account ${w}`); await fits(q, `account ${w}`);
    await q.click('#pp-gobtn'); ok(await menu.isHidden(), 'two menus open at once'); await q.keyboard.press('Escape'); await q.click('#pp-acct'); await q.keyboard.press('Escape'); ok(await menu.isHidden() && await q.evaluate(() => document.activeElement.id) === 'pp-acct', 'Escape does not close the account menu');
    await q.click('#pp-acct'); await menu.locator('[data-account-signin]').click(); ok(await dlg.isVisible() && await dlg.locator('[data-provider=google]').evaluate((e) => !e.closest('[inert]')), `${w}: the sign-in window does not open in the portal`); ok(await dlg.locator('[data-provider]:visible').count() === 1, 'the portal shows sign-in options that do not work'); await shot(q, `signin-${w}`); await dlg.locator('.sid-x').click(); ok(await dlg.isHidden(), 'the sign-in window does not close');
    await use(q, 4); ok(!(await ask.isVisible()), 'asked to sign in too early'); await q.focus('#pp-q'); await q.keyboard.type('a'); await use(q, 2); await q.clock.runFor(10_000);
    ok(await ask.isVisible(), `${w}: no sign-in question after 5 minutes`); await shot(q, `ask-${w}`); await a11y(q, `ask ${w}`); await fits(q, `ask ${w}`);
    await ask.locator('[data-account-signin]').click(); ok(await dlg.isVisible() && !(await ask.isVisible()), 'the question does not lead to sign-in'); await q.keyboard.press('Escape'); await use(q, 3); ok(!(await ask.isVisible()), 'asked twice in a day');
    await q.reload(); await q.waitForSelector('#portal-app[data-ready]'); await use(q, 2); ok(!(await ask.isVisible()), 'asked again after a reload');
    await auth(q, person); await q.click('#pp-acct'); await sees(menu, /Asha/, 'name not shown after sign-in'); ok(await menu.locator('[data-account-signout]').isVisible() && await menu.locator('a', { hasText: 'Open my profile' }).count() === 1, 'signed-in menu is incomplete'); await shot(q, `account-in-${w}`); await a11y(q, `account in ${w}`); await fits(q, `account in ${w}`);
    await q.context().close();
  }));
  /* Signed in: never asked. Exam lab: never interrupted. Someone else's page: no account at all. */
  await Promise.all([
    (async () => { const q = await start(1360, 850); await auth(q, person); await use(q, 8); ok(!(await q.locator('#pp-ask').isVisible()), 'a signed-in person is asked'); await q.context().close(); })(),
    (async () => { const q = await start(360, 740, { required: true }), ask = q.locator('#pp-ask'); await use(q, 6); await q.clock.runFor(10_000); ok(await ask.isVisible() && await ask.locator('[value=later]').count() === 0, 'required sign-in does not wait'); await shot(q, 'ask-required'); await q.keyboard.press('Escape'); await q.keyboard.press('Escape'); await q.clock.runFor(10_000); ok(await ask.isVisible(), 'required sign-in can be closed'); await auth(q, person); await q.clock.runFor(10_000); ok(!(await ask.isVisible()), 'still asks after sign-in'); await q.context().close(); })(),
    (async () => { const q = await start(1360, 850, { path: '/embed/practice-portal/' }); ok(await q.locator('#pp-acct, #pp-ask').count() === 0, 'an embed has sign-in'); await q.context().close(); })(),
    (async () => { const q = await start(1360, 850, { hash: '#/lab/portal-nsg-exam' }); await q.click('#pp-lab [data-do=exam-start] >> nth=0'); await q.clock.runFor(1500); ok(await q.locator('#pp-clock').isVisible(), 'the exam did not start'); await use(q, 7); ok(!(await q.locator('#pp-ask').isVisible()), 'an exam lab was interrupted'); await q.context().close(); })(),
  ]);
 },
 breaks: async () => {
  /* ---- break card: on time, not while busy, never in a lab, quiet for a week after a coffee ---- */
  await Promise.all([['phone', 360, 740], ['desktop', 1360, 850]].map(async ([n, width, height]) => {
    const ctx = await b.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), q = await ctx.newPage(), card = q.locator('.pp-break'); watch(q, errs); q.setDefaultTimeout(8000); await q.clock.install();
    await ctx.route(/buymeacoffee/, (r) => r.fulfill({ body: 'ok' }));
    await q.goto(`${BASE}/portal/app/#/home`); await q.waitForSelector('#portal-app[data-ready]'); await q.waitForTimeout(300);
    const use = async (min) => { for (let i = 0; i < min; i++) { await q.evaluate(() => document.getElementById('portal-app').dispatchEvent(new Event('wheel'))); await q.clock.runFor(60_000); } };
    await use(6); await q.clock.runFor(10_000); await q.locator('#pp-ask [value=later]').click(); await use(13); ok(await card.count() === 0, 'break card too early'); await q.focus('#pp-q'); await use(3); ok(await card.count() === 0, 'break card while typing');
    await q.evaluate(() => document.activeElement.blur()); await use(1); ok(await card.isVisible(), 'no break card'); ok(await card.locator('.ad-host, ins').count() === 0, 'ad in the break card'); await shot(q, `break-${n}`); await a11y(q, `break ${n}`); await fits(q, `break ${n}`);
    await card.locator('[data-coffee]').click(); ok(await card.count() === 0, 'break card stays'); await use(21); ok(await card.isVisible() && await card.locator('[data-coffee]').count() === 0, 'asks again right after a coffee'); ok(await card.locator('[data-profile]').isVisible(), 'second break should invite to a profile'); await shot(q, `break2-${n}`); await q.keyboard.press('Escape'); ok(await card.count() === 0, 'Esc does not close the break card');
    await go(q, '#/lab/portal-storage-publish-image').catch(() => {}); await q.clock.runFor(1000); await use(25); ok(await card.count() === 0, 'break card in a lab'); await ctx.close();
  }));
  /* ---- every lab is listed once, under its service; a service that is planned would say so ---- */
  { const q = await open({}, '#/labs'), n = LABS.length; ok(await q.locator('.pp-labs a').count() === n && new Set(await q.locator('.pp-labs a').evaluateAll((l) => l.map((x) => x.hash))).size === n, 'not every lab is listed once'); ok(await q.locator('.pp-labtopic').count() >= 15 && !(await q.locator('.pp-labtopic h2').allInnerTexts()).some((x) => /^Labs/.test(x)), 'a lab has no service'); await shot(q, 'labs-by-service');
    await q.fill('.pp-top input', 'cosmos'); await q.waitForTimeout(250); await sees(q.locator('.pp-top'), /Cosmos DB accounts/, 'search does not find the new service'); await q.context().close(); }
  /* ---- ways out: portal home and the site's home ---- */
  for (const w of [1360, 360]) { const q = await open({ viewport: { width: w, height: 740 } }, '#/cost'); await q.click('#pp-gobtn'); const menu = await q.locator('#pp-go').innerText(); ok(/Portal home/.test(menu) && /MSDEVBUILD home/.test(menu) && /^https:\/\/www\.msdevbuild\.com/.test(await q.locator('#pp-go a', { hasText: 'MSDEVBUILD home' }).getAttribute('href')), 'Go to menu is incomplete'); ok(await q.locator('#pp-go').evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }), `${w}: Go to menu runs off the screen`); await shot(q, `goto-${w}`); await a11y(q, `goto ${w}`);
    await q.click('#pp-go a[href="#/home"]'); await q.waitForTimeout(200); ok(await q.locator('#pp-go').isHidden() && (await q.locator('#pp-h').innerText()) === 'Home', 'Portal home did not open'); await q.click('#pp-gobtn'); await q.keyboard.press('Escape'); ok(await q.locator('#pp-go').isHidden(), 'Escape does not close Go to'); await q.click('#pp-gobtn'); await q.click('#pp-go a[href="/"]'); await q.waitForURL(`${BASE}/`); ok(await q.locator('#practice-portal a[href^="/portal/app/"]').first().isVisible(), 'the home page does not promote the portal'); await q.context().close(); }
  /* ---- corrupt data ---- */
  { const ctx = await b.newContext(); await ctx.addInitScript(() => localStorage.setItem('msdb-portal-v1', '{broken')); const q = await ctx.newPage(); watch(q, errs); await q.goto(`${BASE}/portal/app/#/home`); await q.waitForSelector('.pp-toast'); await sees(q.locator('#pp-toasts'), /Started fresh/, 'corrupt data not handled'); await ctx.close(); }
 },
 /* ---- Take it to real Azure: the four steps, the download, and the places where it must not appear ---- */
 ...Object.fromEntries([['real', 1360, 850, 'light'], ['real-phone', 360, 740, 'light'], ['real-dark', 390, 844, 'dark']].map(([name, w, h, theme]) => [name, async () => {
  const p = await open({ viewport: { width: w, height: h }, hasTouch: w < 900, acceptDownloads: true }, '#/home', theme), outside = []; p.on('request', (r) => { if (!r.url().startsWith(BASE) && !/^(blob|data):/.test(r.url())) outside.push(r.url()); });
  ok(await p.locator('#pp-take').count() === 0, `${name}: button on an empty sandbox`); await go(p, '#/real'); await sees(p.locator('#pp-main'), /Build something first/, `${name}: no empty state`); await fits(p, `${name} empty`);
  for (const l of ['az group create -n rg-shop -l centralindia', 'az group create -n rg-two -l eastus', 'az storage account create -n stshop0142 -g rg-shop --sku Standard_LRS --allow-blob-public-access true', 'az storage container create -n images --account-name stshop0142 --public-access blob', 'az keyvault create -n kv-shop-0142 -g rg-shop', 'az vm create -n vm1 -g rg-shop --image Ubuntu2404 --size Standard_B2ls_v2 --generate-ssh-keys', 'az vm open-port -g rg-shop -n vm1 --port 80']) await sh(p, l);
  await p.click('#pp-shellbtn'); await go(p, '#/home'); await p.click('#pp-take'); await p.waitForSelector('#re-zip');
  ok((await p.inputValue('#re-group')) === 'rg-shop', `${name}: wrong group`); await sees(p.locator('#re-target'), /^practice-rg-shop$/, `${name}: target name`); await sees(p.locator('#re-left'), /kv-shop-0142 \(key vault\)[\s\S]*can't be exported yet/, `${name}: unsupported resource not named`);
  await sees(p.locator('#pp-view'), /opens port 22 to everyone/, `${name}: no SSH warning`); await sees(p.locator('#pp-view'), /Anyone on the internet can read blobs in images/, `${name}: no public access warning`); await sees(p.locator('#pp-view'), /Sample price/, `${name}: price not labelled`); await sees(p.locator('#pp-view'), /Self-reported/, `${name}: checklist not labelled`); ok(await p.locator('a[href="https://azure.microsoft.com/pricing/calculator/"]').count() === 1, `${name}: no calculator link`);
  await fits(p, name); await a11y(p, name); await p.screenshot({ path: `${SHOTS}/portal-${name}.png`, timeout: 30000 }); await p.locator('#pp-main').evaluate((m) => m.scrollTo(0, 700)); await shot(p, `${name}-2`); await p.locator('#re-4').scrollIntoViewIfNeeded(); await shot(p, `${name}-3`);
  // A wrong address is explained and stops the download. A right one goes into the files, and nowhere else.
  await p.fill('#re-address', '*'); await p.press('#re-address', 'Tab'); await sees(p.locator('#re-address-e'), /IPv4 address/, `${name}: * accepted`); await a11y(p, `${name} error`); await p.click('#re-zip'); await sees(p.locator('#pp-toasts'), /Not downloaded/, `${name}: downloaded with a wrong address`); ok(await p.evaluate(() => document.activeElement.id) === 're-address', `${name}: focus not on the address`);
  await p.fill('#re-address', '8.8.4.4'); await p.press('#re-address', 'Tab'); await p.waitForFunction(() => !document.querySelector('#re-address-e').textContent); ok(!/8\.8\.4\.4/.test(await p.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))), `${name}: the address was saved`);
  await p.focus('#re-zip'); const [d] = await Promise.all([p.waitForEvent('download'), p.keyboard.press('Enter')]); ok(d.suggestedFilename() === 'practice-rg-shop.zip', `${name}: file name ${d.suggestedFilename()}`);
  const dir = mkdtempSync(join(tmpdir(), 'real-')); await d.saveAs(join(dir, 'x.zip')); execFileSync('/usr/bin/unzip', ['-q', join(dir, 'x.zip'), '-d', dir]); const f = (n) => readFileSync(join(dir, 'practice-rg-shop', n), 'utf8');
  ok(/allowedAddress = '8\.8\.4\.4'/.test(f('main.bicepparam')), `${name}: address not in the file`); ok(/virtualMachines@/.test(f('resources.bicep')) && !/vaults@/.test(f('resources.bicep')), `${name}: wrong resources`); ok(/kv-shop-0142/.test(f('README.md')) && /MSDEVBUILD/.test(f('README.md')), `${name}: README`); ok(f('deploy.sh').startsWith('#!/usr/bin/env bash') && /group delete/.test(f('cleanup.sh')), `${name}: scripts`); rmSync(dir, { recursive: true });
  // The checklist belongs to this design, and a reset clears it.
  await p.focus('#re-t1'); await p.keyboard.press('Space'); await p.reload(); await p.waitForSelector('#re-zip'); ok(await p.isChecked('#re-t1') && !(await p.isChecked('#re-t0')), `${name}: ticks lost`); await p.locator('.pp-files summary').first().click(); await fits(p, `${name} files`);
  await p.focus('#re-group'); await p.selectOption('#re-group', 'rg-two'); await p.waitForFunction(() => /practice-rg-two/.test(document.querySelector('#re-target').textContent)); ok(!(await p.isChecked('#re-t1')), `${name}: ticks shared between groups`); ok(await p.evaluate(() => document.activeElement.id) === 're-group', `${name}: focus lost`); await sees(p.locator('#pp-view'), /only get the empty group/, `${name}: empty group`);
  ok(!outside.length, `${name}: asked ${outside[0]}`);
  if (name !== 'real') return p.context().close();
  // Labs: only when finished, never in an exam.
  await go(p, '#/lab/portal-nsg-allow-web'); await p.waitForSelector('#pp-lab:not([hidden])'); ok(await p.locator('#pp-take').count() === 0, 'real: button in an open lab'); await go(p, '#/real'); await p.waitForTimeout(200); ok(await p.locator('#re-zip').count() === 0, 'real: open lab can be exported');
  for (const t of LABS.find((l) => l.id === 'portal-nsg-allow-web').tasks) if (t.cli) await sh(p, t.cli); await p.click('#pp-shellbtn'); await p.click('#pp-lab #pp-take'); await p.waitForSelector('#re-zip'); await sees(p.locator('#pp-view'), /network security group/i, 'real: lab design not shown'); await shot(p, 'real-lab');
  await go(p, '#/lab/portal-nsg-exam'); await p.locator('[data-do=exam-start]').first().click(); await go(p, '#/real'); await p.waitForTimeout(200); ok(await p.locator('#re-zip').count() === 0, 'real: open in an exam'); await p.context().close();
  const q = await b.newPage(); watch(q, errs); for (const u of ['/embed/practice-portal/', '/portal/present/']) { await q.goto(`${BASE}${u}`); await q.waitForSelector('#portal-app[data-ready]'); await q.evaluate(() => { location.hash = '#/real'; }); await q.waitForTimeout(300); ok(await q.locator('#re-zip, .pp-real, #pp-take').count() === 0, `real: shown in ${u}`); } await q.close();
 }])),
 ...Object.fromEntries([
  ['phone', 360, 740, 'light'], ['phone-dark', 390, 844, 'dark'], ['small', 320, 640, 'light'], ['tablet', 820, 1180, 'light'], ['desktop-dark', 1360, 850, 'dark']].map(([name, w, h, theme]) => [name, async () => {
    const p = await open({ viewport: { width: w, height: h }, hasTouch: w < 900 }, '#/home', theme); { const q = await p.context().newPage(); await q.goto(`${BASE}/portal/?ads=debug`); await q.waitForTimeout(600); await fits(q, `${name} intro`); await q.screenshot({ path: `${SHOTS}/portal-${name}-intro.png`, fullPage: true }); await q.close(); } await go(p, '#/home'); await p.waitForSelector('#portal-app[data-ready]');
    await fits(p, `${name} home`); ok(await p.locator('.pp-footcoffee').isVisible(), `${name}: coffee link hidden`); ok(await p.evaluate(() => document.querySelector('.pp-top').offsetHeight) < 125, `${name}: top bar wraps`); await shot(p, `${name}-home`);
    await sh(p, 'az group create -n rg-web -l centralindia'); await sh(p, 'az storage account create -n stweb0142 -g rg-web --allow-blob-public-access true --tags env=dev'); await sh(p, 'az lock create -n keep -t ReadOnly -g rg-web'); await sh(p, 'az group create -n rg-v -l eastus'); await sh(p, 'az vm create -n vm-web -g rg-v --image Ubuntu2404'); await fits(p, `${name} shell`); await shot(p, `${name}-shell`); ok(await p.evaluate(() => { const l = document.querySelector('#pp-shellform label span').getBoundingClientRect(), i = document.querySelector('#pp-cmd').getBoundingClientRect(); return l.width > 4 && l.right <= i.left; }), `${name}: the input covers the $ prompt`); ok(await p.locator('.pp-rail a[href="#/create"]').isVisible(), `${name}: no Create in the menu`); for (const c of ['az ad group create --display-name sg-s --mail-nickname sg-s', 'az sql server create -n sql-s-0142 -g rg-v --enable-ad-only-auth --external-admin-name asha@practice.example', 'az cosmosdb create -n cosmos-s-0142 -g rg-v', 'az keyvault create -n kv-s-0142 -g rg-v', 'az appservice plan create -n plan-s -g rg-v --sku S1 --is-linux', 'az webapp create -n app-s-0142 -g rg-v --plan plan-s', 'az webapp deployment slot create -n app-s-0142 -g rg-v --slot staging', 'az network lb create -n lb-s -g rg-v --backend-pool-name pool', 'az network lb rule create -g rg-v --lb-name lb-s -n r --protocol Tcp --frontend-port 80 --backend-port 80 --backend-pool-name pool']) await sh(p, c); await p.press('#pp-cmd', 'Escape');
    for (const [n, r] of [['create', '#/create/storage-account/basics'], ['advanced', '#/create/storage-account/advanced'], ['review', '#/create/storage-account/review'], ['resource', '#/res/storage-account/rg-web/stweb0142'], ['iam', '#/res/storage-account/rg-web/stweb0142/iam'], ['activity', '#/res/storage-account/rg-web/stweb0142/activity'], ['settings', '#/res/storage-account/rg-web/stweb0142/settings'], ['user-form', '#/create/entra-user/basics'], ['group', '#/res/entra-group/-/sg-s/member'], ['alert-form', '#/create/metric-alert/condition'], ['sql', '#/res/sql-server/rg-v/sql-s-0142/firewall-rule'], ['cosmos', '#/res/cosmos-account/rg-v/cosmos-s-0142/test-load'], ['aca-form', '#/create/container-app/container'], ['all', '#/all'], ['cost', '#/cost'], ['labs', '#/labs'], ['services', '#/services'], ['vm', '#/res/virtual-machine/rg-v/vm-web'], ['vm-net', '#/create/virtual-machine/networking'], ['vm-config', '#/res/virtual-machine/rg-v/vm-web/settings'], ['rules', '#/res/network-security-group/rg-v/vm-webNSG/rule'], ['traffic', '#/res/network-security-group/rg-v/vm-webNSG/test-traffic'], ['subnets', '#/res/virtual-network/rg-v/vm-webVNET/subnet'], ['kv', '#/res/key-vault/rg-v/kv-s-0142/secret'], ['kv-iam', '#/res/key-vault/rg-v/kv-s-0142/iam'], ['app', '#/res/web-app/rg-v/app-s-0142'], ['slots', '#/res/web-app/rg-v/app-s-0142/slot'], ['lb', '#/res/load-balancer/rg-v/lb-s'], ['lb-rules', '#/res/load-balancer/rg-v/lb-s/rule'], ['lb-new', '#/create/load-balancer/frontend']]) { await go(p, r); await fits(p, `${name} ${n}`); await shot(p, `${name}-${n}`); if (name !== 'small') await a11y(p, `${name} ${n}`); }
    await go(p, '#/lab/portal-storage-publish-image'); await p.waitForSelector('#pp-lab:not([hidden])'); await fits(p, `${name} lab`); await shot(p, `${name}-lab`); await a11y(p, `${name} lab`);
    // A wrong name: the step says what is different. One tap runs the right command.
    ok(/Copy rg-web/.test(await p.locator('#pp-copyname').innerText()), `${name}: no name to copy`);
    await sh(p, 'az group create -n rg-wbe -l eastus'); ok(/You created rg-wbe\. This step needs the name rg-web\./.test(await p.locator('.pp-gap').innerText().catch(() => '')), `${name}: a wrong name is not explained`);
    await p.click('#pp-shellbtn'); await fits(p, `${name} lab gap`); await shot(p, `${name}-lab-gap`); await a11y(p, `${name} lab gap`);
    await p.click('[data-do=reset]:not(.pp-lab *)'); await p.click('#pp-dialog [value=ok]'); await p.waitForFunction(() => !document.querySelector('.pp-gap'));
    await p.click('#pp-lab details summary'); await p.click('#pp-runcli'); await p.waitForFunction(() => /1 of 4/.test(document.querySelector('#pp-labtoggle small').textContent)); await p.click('#pp-shellbtn');
    await p.click('[data-do=reset]:not(.pp-lab *)'); await p.click('#pp-dialog [value=ok]'); await p.waitForFunction(() => /0 of 4/.test(document.querySelector('#pp-labtoggle small').textContent));
    // "Show me" closes the panel on small screens. Finishing the step must bring it back with the next step in sight.
    await p.click('#pp-show'); await p.waitForTimeout(200); if (w < 900) ok(await p.locator('#pp-labtoggle').getAttribute('aria-expanded') === 'false', `${name}: "Show me" left the panel open`);
    await p.fill('#f-name', 'rg-web'); await p.locator('#pp-view').getByText('Review + create', { exact: true }).last().click(); await p.locator('#pp-view').getByText('Create', { exact: true }).last().click();
    await p.waitForFunction(() => /1 of 4/.test(document.querySelector('#pp-labtoggle small').textContent)); await p.waitForTimeout(150);
    ok(await p.evaluate(() => { const q = document.querySelector('#pp-lab').getBoundingClientRect(), r = document.querySelector('#pp-lab li[data-s=now]')?.getBoundingClientRect(); return !!r && r.height > 0 && r.top >= q.top && r.top < q.bottom - 40; }), `${name}: the next lab step is not shown after a step is done`); await fits(p, `${name} lab step`); await shot(p, `${name}-lab-step`);
    await go(p, '#/lab/portal-vm-exam'); await p.locator('[data-do=exam-start]').first().click(); await p.waitForTimeout(150); await fits(p, `${name} exam`); await shot(p, `${name}-exam`); await a11y(p, `${name} exam`); await p.context().close();
  }])),
};
const only = process.argv.slice(2), queue = Object.entries(PARTS).filter(([n]) => !only.length || only.includes(n));
const work = async () => { for (let x; (x = queue.shift());) { const [name, run] = x, t = Date.now(); try { await run(); } catch (e) { bad.push(`${name} stopped: ${e.message.split('\n').slice(0, 3).join(' ')} ${e.stack.match(/portal\.mjs:\d+/)?.[0]}`); } console.log(`  ${name} ${Math.round((Date.now() - t) / 1000)}s`); } };
await Promise.all([work(), work(), work()]);
await b.close();
finish('practice portal', [...new Set([...bad, ...errs])]);
