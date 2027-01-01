/** "Take it to real Azure": check, review, download, checklist. Loaded only when the learner opens it. */
import type { Engine } from '../engine';
import type { ResourceState } from '../store';
import { money } from '../../currency';
import { BUDGETS, CALCULATOR, KINDS, TAG, makeFiles, makePlan, type Plan } from '../takeout/plan';
import { addressProblem } from '../takeout/rules';
import { zip } from '../takeout/zip';
import { html, icon } from './html';
import { href, table, type View } from './views';

const TICKS = 'msdb-portal-real-v1';
const STEPS: [string, string][] = [
  ['Set a budget alert', 'Do this first. An alert only sends a message. It doesn\'t stop spending.'],
  ['Deploy', 'Run deploy.sh. Read the preview before you type deploy.'],
  ['Test', 'Try the commands under "Expected result" in README.md.'],
  ['Clean up', 'Run cleanup.sh, then check that the group is gone.'],
];
/** What the learner typed and ticked. The address stays in memory and is never saved. */
export const form = { group: '', address: '' };
type Ticks = Record<string, number[]>;
const readTicks = (): Ticks => { try { const t = JSON.parse(localStorage.getItem(TICKS) ?? '{}'); return t && typeof t === 'object' && !Array.isArray(t) ? t : {}; } catch { return {}; } };
const ticked = (id: string) => { const l = readTicks()[id]; return Array.isArray(l) ? l : []; };
export function tick(id: string, step: number, on: boolean) {
  const all = readTicks(); all[id] = [...ticked(id).filter((x) => x !== step), ...(on ? [step] : [])];
  try { localStorage.setItem(TICKS, JSON.stringify(all)); } catch { /* storage blocked: the ticks last for this visit */ }
}
/** A reset empties the environment, so its checklist starts again too. */
export const forget = (env: string) => { const all = readTicks(); for (const k of Object.keys(all)) if (k.startsWith(`${env}|`)) delete all[k]; try { localStorage.setItem(TICKS, JSON.stringify(all)); } catch { /* storage blocked */ } };

/** The chosen group: the last choice, or the first one with something in it. */
const groupOf = (e: Engine): ResourceState | undefined => e.groups().find((g) => g.name === form.group) ?? e.groups().find((g) => e.inGroup(g.name).length) ?? e.groups()[0];
export const listId = (e: Engine, env: string) => `${env}|${groupOf(e)?.name ?? ''}`;
const price = (p: Plan) => money(p.usd);
const out = (url: string, text: string) => html`<a href="${url}" target="_blank" rel="noopener">${text}<span class="sr-only"> (opens in a new tab)</span></a>`;
const step = (n: number, title: string, body: unknown) => html`<section class="pp-card pp-real" aria-labelledby="re-${n}"><h2 id="re-${n}"><span class="pp-tick" aria-hidden="true">${n}</span>${title}</h2>${body}</section>`;

export function real(e: Engine, env: string, brand: string): View {
  const g = groupOf(e), title = 'Take it to real Azure';
  if (!g) return { title, body: html`<div class="pp-empty"><p>Nothing to take yet. Build something first.</p><a class="pp-btn pp-primary" href="#/services">${icon('add')}Create a resource</a></div>` };
  const p = makePlan(e, g), wrong = addressProblem(form.address), files = makeFiles(p, wrong ? '' : form.address, price(p), brand), done = ticked(listId(e, env)), groups = e.groups();
  const type = (r: ResourceState) => e.def(r.def).name, kinds = Object.entries(KINDS).filter(([k]) => p.warnings.some((w) => w.kind === k));
  return { title, body: html`<p>Deploy what you built in your own Azure subscription. You run the files yourself: this site never connects to Azure.</p>
    ${step(1, 'Check', html`
      ${groups.length > 1 ? html`<div class="pp-field"><label for="re-group">Resource group</label><select id="re-group" aria-describedby="re-group-h">${groups.map((x) => html`<option ${x === g ? html`selected` : ''}>${x.name}</option>`)}</select><small id="re-group-h">One download covers one group.</small></div>` : ''}
      <p>In Azure, <strong>${g.name}</strong> becomes the new group <strong id="re-target">${p.target}</strong>, with the tag <code>createdBy=${TAG}</code>.</p>
      ${p.items.length ? html`<h3>Goes with you</h3>${table(['Name', 'Type'], p.items.map(({ r, partOf }) => [html`<a class="pp-rl" href="${href(e, r)}">${icon(e.def(r.def).icon)}${r.name}</a>`, html`${type(r)}${partOf ? html`<small> part of ${partOf}</small>` : ''}`]), 'Resources in the export')}` : html`<p>Nothing in this group can be exported yet. You only get the empty group.</p>`}
      ${p.left.length ? html`<h3>Left out</h3><ul class="pp-plain" id="re-left">${p.left.map((l) => html`<li><strong>${l.what}</strong><span>${l.why}</span></li>`)}</ul>` : html`<p id="re-left" class="pp-note">Nothing is left out.</p>`}`)}
    ${step(2, 'Review', html`
      <div class="pp-msg pp-msg-bad"><strong>This can cost real money.</strong> Sample price: ${price(p)} a month if it all runs. It isn't Azure's price. Use the ${out(CALCULATOR, 'Azure pricing calculator')}.</div>
      ${kinds.map(([k, label]) => html`<h3>${label}</h3><ul class="pp-plain">${p.warnings.filter((w) => w.kind === k).map((w) => html`<li><span>${w.text}</span></li>`)}</ul>`)}
      ${p.need.address ? html`<div class="pp-field"><label for="re-address">Address that may use SSH or RDP (optional)</label><input id="re-address" value="${form.address}" placeholder="203.0.113.25" autocomplete="off" spellcheck="false" autocapitalize="none" aria-describedby="re-address-h re-address-e" ${wrong ? html`aria-invalid="true"` : ''}><small id="re-address-h">Your own public IP address. Empty means closed for everyone. It goes only into your download.</small><small class="pp-err" id="re-address-e" role="alert">${wrong}</small></div>` : ''}`)}
    ${step(3, 'Download', html`
      <p>${p.need.key ? 'The VM uses your SSH key. deploy.sh reads the public key from your computer, so never paste a key here.' : 'There are no passwords or keys in these files.'}</p>
      <div class="pp-foot"><button type="button" class="pp-btn pp-primary" id="re-zip" data-do="real-zip">Download ${p.folder}.zip</button></div>
      <div class="pp-files">${Object.entries(files).map(([n, t]) => html`<details><summary>${n}</summary><pre class="pp-code" tabindex="0" aria-label="${n}">${t}</pre></details>`)}</div>`)}
    ${step(4, 'Checklist', html`
      <p><span class="pp-tag">Self-reported</span> You tick these yourself. We can't see your Azure.</p>
      <ul class="pp-checks">${STEPS.map(([t, d], i) => html`<li><label><input type="checkbox" id="re-t${i}" data-real-tick="${i}" ${done.includes(i) ? html`checked` : ''}><span><strong>${t}</strong><small>${d}</small></span></label>${i === 0 ? html`<small>${out(BUDGETS, 'How to create a budget')}</small>` : ''}</li>`)}</ul>
      <p class="pp-note">After you clean up, look at your costs again the next day. Cost data can arrive a day late.</p>`)}` };
}
/** Hands the ZIP to the browser. Returns the field that needs attention first, if any. */
export function download(e: Engine, brand: string): { ok: boolean; name: string } {
  const g = groupOf(e)!, p = makePlan(e, g); if (p.need.address && addressProblem(form.address)) return { ok: false, name: '' };
  const files = makeFiles(p, form.address, price(p), brand), blob = new Blob([zip(Object.fromEntries(Object.entries(files).map(([n, t]) => [`${p.folder}/${n}`, t])))], { type: 'application/zip' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${p.folder}.zip`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  return { ok: true, name: a.download };
}
