/** The practice portal app: routing, events, Cloud Shell panel and lab panel. Loaded only when the learner opens the portal. */
import { Engine, PortalError, allFields, defaults, eq, type Handler, type Result } from '../engine';
import { clearState, labKey, loadState, saveState, SANDBOX_KEY, type Props, type ResourceState, type Activity, type State } from '../store';
import type { Soon } from '../schema';
import type { ActionDef, LabDef, ManifestEntry, ResourceDef } from '../schema';
import type { Shell, ShellResult } from '../cli';
import { taskStates } from '../checks';
import { missing, nameToCopy, snapshot } from '../near';
import { loadLab, loadResource } from './load';
import { html, icon, md, Safe } from './html';
import * as V from './views';
import { nimbus } from './nimbus';
import type { SignInOptions } from './account';
import { canInvite, closeInvite, invite } from './profile';
import { fingerprint, pack, readPacked, rebuild } from '../share';
import { readClass, TASK_KEY, writeClass, type AssignMode } from '../assign';
import { currencyOptions, getCurrency, money, setCurrency } from '../../currency';
import { saveLab } from '../../progress';
import { confetti } from '../../fun';

const ENV = 'msdb-portal-env', PASS = 70;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface Options { /** Where the portal runs. Presenter mode and assignments keep their work apart, and never count anything. */ kind: '' | 'embed' | 'present' | 'assignment'; site: string; brand: string; embedded: boolean; embed: boolean; signIn: SignInOptions | null; breaks: { everyMinutes: number; maxPerDay: number } | null; profile: { url: string; home: boolean; labComplete: boolean; breakCard: boolean }; coffee: { url: string; label: string; home: boolean; lists: boolean; real: boolean; labComplete: boolean } }

export async function start(root: HTMLElement, man: ManifestEntry[], labs: V.LabCard[], soon: Soon[], opt: Options) {
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const defs = new Map<string, ResourceDef>(), handlers = new Map<string, Handler>(), known = man.map((m) => m.id);
  const ensure = (ids: string[]) => Promise.all(ids.map((id) => loadResource(id, defs, handlers)));
  let lab: LabDef | null = null, key = SANDBOX_KEY, engine: Engine, shell: Shell | null = null, tasks: boolean[] = [], labOpen = true, /** "Show me" closed the lab panel on a small screen. */ tucked = false, /** Resources before the last change, and what the open step still misses. */ was = new Map<string, string>(), gap = '';
  let drafts: Record<string, V.Draft> = {}, ui = { adding: false, result: null as Result | null, params: {} as Props }, deploying = false, lastRoute = '', showTarget = '', setup = '', setupName = '', hint = 0, /** Tries that went wrong on the open step; `offered`: the help line was closed or used. */ misses = 0, offered = false, seen: Activity | undefined, going: V.Going | null = null, settled = false, keepResult = false;
  const scopeId = man.find((m) => m.scope)!.id, present = opt.kind === 'present', klass = opt.kind === 'assignment';
  /** The assigned lab, from the address. Kept for this tab, so a reload returns to it. */
  let task: { lab: string; mode: AssignMode; id: string } | null = null;
  const backToClass = () => { const code = task && readClass()[task.id]?.code; location.href = `/portal/assignment/${code ? `#${code}` : ''}`; };
  /** Assignments: keep the best score, and the time it was first finished. */
  function record(score: number, done: boolean) {
    if (!task || !lab) return;
    const s = readClass(), a = (s[task.id] ??= { code: '', runs: {} }), run = (a.runs[lab.id] ??= { started: Date.now(), done: false, score: 0 });
    run.score = Math.max(run.score, score); if (done && !run.done) { run.done = true; run.at = Date.now(); } writeClass(s);
  }
  let realMod: typeof import('./real') | undefined; // set when its page opens
  const finished = (id: string) => { if (!present && !klass) saveLab(id); };

  /* ---------- environment: the sandbox, or one lab ---------- */
  /** null = sandbox, a lab id, or "setup:<packed>" for something a person shared. */
  async function useEnv(id: string | null): Promise<void> {
    setup = id?.startsWith('setup:') ? id.slice(6) : ''; setupName = '';
    lab = id && !setup ? await loadLab(id) : null;
    if (lab && task?.mode === 'exam' && lab.mode !== 'exam') lab = { ...lab, mode: 'exam', timeLimit: Math.ceil(lab.minutes * 1.5) };
    key = setup ? `msdb-portal-setup-v1-${fingerprint(setup)}` : lab ? `${labKey(lab.id)}${task ? `-a-${task.id}` : present ? '-present' : ''}` : present ? `${SANDBOX_KEY}-present` : opt.embedded ? `${SANDBOX_KEY}-embed` : SANDBOX_KEY;
    let { state, recovered } = loadState(key, known);
    if (setup) {
      await ensure(known);
      try { const s = rebuild(await readPacked(setup), defs, handlers); setupName = s.title || 'Shared setup'; let saved = false; try { saved = !!localStorage.getItem(key); } catch { /* storage blocked */ } if (!saved || recovered) state = s.state; }
      catch (e) { if (!(e instanceof PortalError)) throw e; await useEnv(null); return toast(false, "Couldn't open that setup", e.message); }
    }
    try { if (id) sessionStorage.setItem(ENV, id); else sessionStorage.removeItem(ENV); } catch { /* storage blocked */ }
    await ensure([...new Set([scopeId, ...state.resources.map((r) => r.def), ...(lab?.tasks.flatMap((t) => t.checks.map((c) => ('child' in c ? c.of : c.resource))) ?? [])])]);
    engine = new Engine(defs, handlers, state, changed);
    shell = null; drafts = {}; ui = { adding: false, result: null, params: {} }; labOpen = true; tucked = false; hint = 0;
    if (lab?.startState.length && !state.resources.length && !state.activity.length) { const s = await getShell(); for (const c of lab.startState) s.run(c); }
    misses = 0; offered = false; seen = engine.state.activity[0];
    if (lab?.mode === 'exam' && $('#pp-nimbus') && !$('#pp-nimbus').hidden) toggleNimbus(false); // No help in exams, also when it was open before.
    tasks = lab ? taskStates(engine, lab) : []; was = snapshot(engine); gap = ''; tick(); record(0, false);
    $('#pp-log').replaceChildren(); print('Practice Cloud Shell. Type az --help to see what works here.', 'dim');
    if (recovered) toast(false, 'Started fresh', "Your saved environment couldn't be read, so this one is empty.");
    root.dataset.env = lab ? 'lab' : setup ? 'setup' : 'sandbox'; $('#pp-nimbusbtn')?.toggleAttribute('hidden', lab?.mode === 'exam');
  }
  async function getShell() {
    if (!shell) { const [{ Shell: S }] = await Promise.all([import('../cli'), ensure(known)]); shell = new S(engine); }
    return shell;
  }
  /** Called by the engine after every operation: save, then refresh what depends on state. */
  function changed() {
    if (!saveState(key, engine.state)) toast(false, 'Not saved', 'This browser is blocking storage, so your work ends with this tab.');
    let moved = false;
    if (lab?.mode === 'exam') tasks = taskStates(engine, lab);
    else if (lab) {
      const before = tasks, last = engine.state.activity[0], failed = !!last && last !== seen && !last.ok; seen = last; let slip = failed;
      tasks = taskStates(engine, lab); moved = tasks.some((t, i) => t !== before[i]);
      if (lab.mode === 'guided') {
        const next = snapshot(engine), open = lab.tasks[tasks.findIndex((t) => !t)];
        if (moved) gap = '';
        else if (open && (next.size !== was.size || [...next].some(([k, v]) => was.get(k) !== v))) { gap = missing(engine, open, was); if (gap) { slip = true; say(`Not done yet. ${gap}`); if (tucked) { labOpen = true; tucked = false; } } }
        was = next;
      } if (tasks.findIndex((t) => !t) !== before.findIndex((t) => !t)) { hint = 0; misses = 0; offered = false; }
      else if (slip && ++misses === 2 && nudge()) say('Want a hint? Nimbus can help with this step.');
      record(Math.round((tasks.filter(Boolean).length / tasks.length) * 100), tasks.every(Boolean));
      if (tasks.every(Boolean) && !before.every(Boolean)) { finished(lab.id); if (!calm) confetti(); say(`Lab complete. ${lab.wrap}`); }
      else tasks.forEach((t, i) => { if (t && !before[i]) say(`Task ${i + 1} done.`); });
    }
    if (lab && lab.mode !== 'exam' && tucked && moved) { labOpen = true; tucked = false; }
    chrome(); if (moved) toStep();
  }
  /** The lab panel scrolls to the step that is open now, so a finished step never leaves the next one out of sight. */
  function toStep() {
    const box = $('#pp-lab'), li = box.querySelector<HTMLElement>('[data-s=now], .pp-msg-ok'); if (!li) return;
    const q = box.getBoundingClientRect(), r = li.getBoundingClientRect();
    if (r.top < q.top || r.bottom > q.bottom) box.scrollTop += r.top - q.top - 12;
  }

  /* ---------- small pieces ---------- */
  const say = (t: string) => { $('#pp-live').textContent = ''; setTimeout(() => { $('#pp-live').textContent = t; }, 50); };
  function toast(ok: boolean, title: string, text: string) {
    const t = document.createElement('div'); t.className = 'pp-toast'; t.dataset.ok = String(ok); t.innerHTML = html`<strong>${title}</strong><span>${text}</span>`.s;
    $('#pp-toasts').replaceChildren(t); say(`${title}. ${text}`); setTimeout(() => t.remove(), ok ? 3500 : 8000);
  }
  const notify = (ok: boolean, title: string, text: string) => { engine.note(ok, title, text); toast(ok, title, text); };
  const fail = (title: string, e: unknown) => { if (!(e instanceof PortalError)) throw e; notify(false, title, `${e.code ? `${e.code}: ` : ''}${e.message}`); };
  function dialog(o: { title: string; body: Safe; ok: string; danger?: boolean; typed?: string }, then: (d: HTMLDialogElement) => void) {
    const d = $<HTMLDialogElement>('#pp-dialog'), from = document.activeElement as HTMLElement | null;
    d.innerHTML = html`<form method="dialog"><h2 id="pp-dt">${o.title}</h2>${o.body}${o.typed ? html`<div class="pp-field"><label for="pp-typed">Type <strong>${o.typed}</strong> to confirm</label><input id="pp-typed" autocomplete="off" spellcheck="false" autocapitalize="none"></div>` : ''}<div class="pp-foot"><button class="pp-btn ${o.danger ? 'pp-danger-solid' : 'pp-primary'}" value="ok" ${o.typed ? html`disabled` : ''}>${o.ok}</button><button class="pp-btn" value="cancel" formnovalidate>Cancel</button></div></form>`.s;
    const ok = d.querySelector<HTMLButtonElement>('[value=ok]')!;
    d.querySelector('#pp-typed')?.addEventListener('input', (e) => { ok.disabled = !eq((e.target as HTMLInputElement).value, o.typed); });
    d.returnValue = ''; d.onclose = () => { if (d.returnValue === 'ok') then(d); if (from?.isConnected) from.focus(); };
    d.showModal();
  }
  /** Top bar numbers, notifications and the lab panel. */
  function chrome() {
    $('#pp-cost').textContent = money(engine.total());
    const n = engine.state.notes.filter((x) => !x.read).length;
    $('#pp-unread').textContent = n ? String(n) : ''; $('#pp-bell').setAttribute('aria-label', `Notifications${n ? `, ${n} new` : ''}`);
    $('#pp-notes').innerHTML = html`<h2>Notifications</h2>${engine.state.notes.length ? html`<ul>${engine.state.notes.map((x) => html`<li data-ok="${x.ok}"><strong>${x.title}</strong><span>${x.text}</span></li>`)}</ul>` : html`<p>Nothing yet.</p>`}`.s;
    $('#pp-env').textContent = lab ? `Lab: ${lab.title}` : setup ? `Setup: ${setupName}` : 'Sandbox';
    $('#pp-reset-t').textContent = lab ? 'Restart lab' : setup ? 'Restart setup' : 'Reset environment'; $('#pp-reset-s').textContent = lab || setup ? 'Restart' : 'Reset';
    labPanel(); helper();
  }
  const coffee = (lead: string) => html`<p class="pp-coffee" data-msdb-feature="supportCoffee"><span>${lead}</span> <a href="${opt.coffee.url}" target="_blank" rel="noopener"><span aria-hidden="true">☕</span> ${opt.coffee.label}<span class="sr-only"> (opens in a new tab)</span></a></p>`;
  /** Nimbus: only when asked, and never in exam labs. */
  function helper() {
    const box = $('#pp-nimbus'); if (!box || box.hidden) return;
    const [, page = 'home', a, , , blade = ''] = parts(), entry = man.some((m) => m.id === a), res = page === 'res' && entry ? current() : undefined;
    const f = document.activeElement?.id;
    $('#pp-nimbus-b').innerHTML = nimbus({ engine, page, def: entry ? defs.get(a) : undefined, res, blade, result: ui.result, lab, now: tasks.findIndex((t) => !t), hint, next: page === 'home' && !lab && !klass ? nextUp() : undefined }).s;
    if (f === 'pp-hint') ($('#pp-hint') ?? $('#pp-nimbus-h')).focus();
  }
  function nextUp() { const done = doneLabs(), open = labs.filter((l) => !done.has(l.id)); return { going, lab: open[0], done: labs.length - open.length, all: labs.length }; }
  /** A typed question. A slow answer to an earlier question never replaces a newer one. */
  let asked = 0;
  $('#pp-askform')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const q = $<HTMLInputElement>('#pp-askq').value.trim(), box = $('#pp-nimbus-a'), mine = ++asked; if (!q) return;
    box.hidden = false; box.innerHTML = '<p>Looking…</p>';
    const out = await import('./nimbus-ask').then((m) => m.reply(q, man, lab || klass ? [] : labs, doneLabs())).catch(() => html`<p>The answers couldn't load. Check your connection and ask again.</p>`);
    if (mine === asked) { box.innerHTML = out.s; $('#pp-nimbus').scrollTop = 0; }
  });
  function toggleNimbus(open = $('#pp-nimbus').hidden) {
    $('#pp-nimbus').hidden = !open; $('#pp-nimbusbtn').setAttribute('aria-expanded', String(open)); helper(); if (open) $('#pp-nimbus-h').focus(); else $('#pp-nimbusbtn').focus();
  }
  /* ---------- embed and share ---------- */
  /** `only`: a lab id when someone shares one lab, so there is nothing to choose. */
  async function embedDialog(only = '') {
    const d = $<HTMLDialogElement>('#pp-dialog'), mine = engine.state.resources.length > 0, from = document.activeElement as HTMLElement | null;
    d.innerHTML = html`<form method="dialog"><h2 id="pp-dt">${only ? `Share lab: ${labs.find((l) => l.id === only)?.title}` : 'Embed or share'}</h2>
      <div class="pp-field" ${only ? html`hidden` : ''}><label for="em-what">What to share</label><select id="em-what">${mine ? html`<option value="mine">What I've built here</option>` : ''}<option value="">Empty practice portal</option>${labs.map((l) => html`<option value="${l.id}" ${l.id === (only || lab?.id) ? html`selected` : ''}>Lab: ${l.title}</option>`)}</select></div>
      <div class="pp-field" id="em-namebox"><label for="em-name">Name it</label><input id="em-name" maxlength="60" placeholder="Week 3: storage" autocomplete="off"></div>
      <div class="pp-field"><label for="em-link">Link</label><div class="pp-inline"><input id="em-link" readonly><button type="button" class="pp-btn pp-primary" data-do="em-copy" data-of="em-link">Copy link</button></div></div>
      <div class="pp-rowact"><a class="pp-btn" id="em-wa" target="_blank" rel="noopener">WhatsApp<span class="sr-only"> (opens in a new tab)</span></a><a class="pp-btn" id="em-mail">Email</a>${'share' in navigator ? html`<button type="button" class="pp-btn" data-do="em-native">More…</button>` : ''}</div>
      <div class="pp-field"><label for="em-code">Code for your website</label><textarea id="em-code" rows="4" readonly></textarea></div>
      <div class="pp-rowact"><button type="button" class="pp-btn" data-do="em-copy" data-of="em-code">Copy code</button><a class="pp-btn" id="em-view" target="_blank" rel="noopener">Preview<span class="sr-only"> (opens in a new tab)</span></a></div>
      <p class="pp-note" id="em-note" role="status"></p><div class="pp-foot"><button class="pp-btn">Done</button></div></form>`.s;
    const fill = async () => {
      const what = d.querySelector<HTMLSelectElement>('#em-what')!.value, name = d.querySelector<HTMLInputElement>('#em-name')!.value.trim(), q = (i: string) => d.querySelector<HTMLInputElement>(`#${i}`)!;
      q('em-namebox').hidden = what !== 'mine';
      let hash = what ? `#/lab/${what}` : '#/home', note = "Visitors don't need an account. Their work is saved in their own browser, never in yours.";
      if (what === 'mine') try { hash = `#/setup/${await pack(engine.state, name)}`; note = `Visitors start from your setup and can restart it any time. The link holds resource names and settings, so keep private details out of them. ${note}`; } catch (e) { if (!(e instanceof PortalError)) throw e; q('em-note').textContent = e.message; return; }
      const src = `${opt.site}/embed/practice-portal/${hash}`, title = `${what === 'mine' ? name || 'Practice Azure portal' : labs.find((l) => l.id === what)?.title ?? 'Practice Azure portal'} (MSDEVBUILD simulation)`;
      q('em-code').value = html`<iframe src="${src}" title="${title}" width="100%" height="720" style="border:0;border-radius:12px" loading="lazy" allow="clipboard-write; fullscreen"></iframe>`.s;
      const link = `${opt.site}/portal/app/${hash}`, a = (i: string, href: string) => { (q(i) as unknown as HTMLAnchorElement).href = href; };
      a('em-wa', `https://wa.me/?text=${encodeURIComponent(`${title}\n${link}`)}`); a('em-mail', `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(link)}`); d.dataset.title = title;
      q('em-link').value = link; (q('em-view') as unknown as HTMLAnchorElement).href = `/embed/practice-portal/${hash}`; q('em-note').textContent = note;
    };
    d.oninput = (e) => { if (/^em-(what|name)$/.test((e.target as HTMLElement).id)) void fill(); };
    d.onclose = () => { d.oninput = null; if (from?.isConnected) from.focus(); };
    await fill(); d.showModal();
  }
  /* ---------- exam labs: a clock, no ticks, and a score at the end ---------- */
  let clock = 0;
  const left = () => { const x = engine.state.lab; return !lab || !x || x.untimed ? Infinity : Math.max(0, Math.ceil((x.started + lab.timeLimit! * 60000 - Date.now()) / 1000)); };
  const clockText = () => { const s = left(); return s === Infinity ? 'No clock' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} left`; };
  function tick() {
    clearInterval(clock); if (lab?.mode !== 'exam' || !engine.state.lab || engine.state.lab.done || engine.state.lab.untimed) return;
    let was = left();
    clock = window.setInterval(() => {
      const s = left(), el = $('#pp-clock'); if (el) el.textContent = clockText();
      for (const m of [5, 1]) if (was > m * 60 && s <= m * 60) say(`${m} minute${m > 1 ? 's' : ''} left.`);
      was = s; if (!s) finishExam(true);
    }, 1000);
  }
  function startExam(untimed: boolean) { engine.state.lab = { started: Date.now(), untimed }; engine.save(); tick(); say(untimed ? 'Exam started without a clock.' : `Exam started. You have ${lab!.timeLimit} minutes.`); $('#pp-labtoggle').focus(); }
  function finishExam(timeUp = false) {
    clearInterval(clock); if (!lab || !engine.state.lab || engine.state.lab.done) return;
    const d = $<HTMLDialogElement>('#pp-dialog'); if (d.open) d.close();
    const done = taskStates(engine, lab), score = Math.round((done.filter(Boolean).length / done.length) * 100), pass = score >= PASS;
    engine.state.lab = { ...engine.state.lab, done, score }; record(score, true); if (pass) { finished(lab.id); if (!calm) confetti(); }
    labOpen = true; engine.save(); say(`${timeUp ? 'Time is up. ' : ''}Your score is ${score} percent. ${pass ? 'You passed.' : `You need ${PASS} percent to pass.`}`); $('#pp-score')?.focus();
  }
  function examPanel(l: LabDef) {
    const x = engine.state.lab;
    if (!x) return html`<p>${l.objective}</p><p>${l.tasks.length} tasks, ${l.timeLimit} minutes. You need ${PASS}% to pass. Only the final state counts.${$('#pp-nimbusbtn') ? ' Nimbus is off until you leave this exam lab.' : ''}</p><div class="pp-rowact"><button type="button" class="pp-btn pp-primary" data-do="exam-start">Start</button><button type="button" class="pp-btn" data-do="exam-start" data-untimed>Practise without the clock</button></div>`;
    if (!x.done) return html`<p>${l.objective}</p><ol>${l.tasks.map((t, i) => html`<li><span class="pp-tick" aria-hidden="true">${i + 1}</span><div><p>${md(t.text)}</p></div></li>`)}</ol><div class="pp-rowact"><button type="button" class="pp-btn pp-primary" data-do="exam-end">Finish and see score</button></div>`;
    const pass = x.score! >= PASS;
    return html`<div class="pp-msg ${pass ? 'pp-msg-ok' : 'pp-msg-bad'}"><strong id="pp-score" tabindex="-1">${x.score}%: ${pass ? 'passed' : 'not yet'}</strong><p>${pass ? l.wrap : `You need ${PASS}%. Read the review, then restart the lab.`}</p></div>
      <ol>${l.tasks.map((t, i) => html`<li data-s="${x.done![i] ? 'done' : 'miss'}"><span class="pp-tick" aria-hidden="true">${icon(x.done![i] ? 'check' : 'close')}</span><div><p>${md(t.text)}<span class="sr-only"> ${x.done![i] ? 'Done.' : 'Missed.'}</span></p>${!x.done![i] && t.cli ? html`<details><summary>One way to do it</summary><code>${t.cli}</code></details>` : ''}</div></li>`)}</ol><div class="pp-rowact">${pass ? nextLab() : ''}<button type="button" class="pp-btn" data-do="reset">Restart lab</button></div>${pass ? thanks() : ''}`;
  }
  /** The next lab in the learning order that isn't done yet. */
  function nextLab() {
    if (klass || !lab) return '';
    const at = labs.findIndex((l) => l.id === lab!.id), done = doneLabs(), n = [...labs.slice(at + 1), ...labs.slice(0, at)].find((l) => !done.has(l.id));
    return n ? html`<a id="pp-next" class="pp-btn pp-primary" href="#/lab/${n.id}">Next lab: ${n.title}</a>` : html`<a id="pp-next" class="pp-btn pp-primary" href="#/labs">All labs done. See the list</a>`;
  }
  /** The lab this person worked on last and didn't finish. Exams are left out: their clock has its own rules. */
  async function unfinished(): Promise<V.Going | null> {
    const done = doneLabs(), at = (s: State) => Math.max(0, ...s.activity.map((x) => x.at));
    const last = labs.filter((l) => l.mode !== 'exam' && !done.has(l.id)).map((l) => ({ l, s: loadState(labKey(l.id), known).state })).filter((x) => at(x.s)).sort((a, b) => at(b.s) - at(a.s))[0];
    try {
      const def = last && await loadLab(last.l.id); if (!def) return null;
      await ensure([...new Set([scopeId, ...last.s.resources.map((r) => r.def), ...def.tasks.flatMap((t) => t.checks.map((c) => ('child' in c ? c.of : c.resource)))])]);
      // A copy of the saved lab with no save function: looking at it changes nothing.
      const left = taskStates(new Engine(defs, handlers, last.s), def).findIndex((t) => !t);
      return left < 0 ? null : { lab: last.l, step: left + 1, of: def.tasks.length };
    } catch { return null; } // Home must open even when a lab file can't be loaded.
  }
  /** Where a lab opens: the resource group its first task is about, so the learner starts at the work and still finds the cause alone. */
  function labStart() {
    const c = lab?.tasks[0].checks[0], id = c && ('child' in c ? c.of : c.resource), name = c && !('child' in c) ? c.name : undefined, r = id ? engine.list(id).find((x) => !name || eq(x.name, name)) : undefined;
    if (r && defs.get(r.def)!.directory) return '#/home';
    const g = r && !engine.isScope(r) ? engine.needGroup(r.group) : engine.groups().find((x) => engine.inGroup(x.name).length);
    return g ? V.href(engine, g) : '#/home';
  }
  /** "Take it to real Azure": for your own sandbox and finished labs. Never in exams, assignments, class mode or embeds. */
  const canTake = () => opt.kind === '' && !opt.embedded && (lab ? lab.mode !== 'exam' && tasks.every(Boolean) : engine.groups().length > 0);
  const takeBtn = () => (canTake() ? html`<button type="button" id="pp-take" class="pp-btn" data-do="real">${icon('up')}Take it to real Azure</button>` : '');
  /** A card under a page people read to the end. Never in a lab, an embed or a class page. */
  const cup = (title: string, text: string) => html`<aside class="pp-cup" aria-label="Support this portal" data-msdb-feature="supportCoffee"><span class="pp-cupart" aria-hidden="true">☕</span><div><strong>${title}</strong><p>${text}</p></div><a class="pp-btn pp-primary" href="${opt.coffee.url}" target="_blank" rel="noopener">${opt.coffee.label}<span class="sr-only"> (opens in a new tab)</span></a></aside>`;
  const thanks = () => html`${opt.profile.labComplete && canInvite() ? invite(opt.profile.url, 'Nice work. Join the community') : ''}${opt.coffee.labComplete ? coffee('Did this lab help?') : ''}`;
  /** Challenge and break-fix show the goal only. Each press gives one more step of help for the next open task. */
  function goalPanel(l: LabDef, now: number) {
    const t = l.tasks[now], one = l.tasks.length === 1, step = hint && one ? hint + 1 : hint; // With one task, the goal already says it.
    return html`<p>${l.objective}</p>${step > 0 ? html`<div class="pp-hints">${one ? '' : html`<p>${md(t.text)}</p>`}${step > 1 && t.hint ? html`<p>${t.hint}</p>` : ''}${step > 2 ? html`<p>In Cloud Shell:</p>${V.command(t)}` : ''}</div>` : ''}${step < 3 ? html`<div class="pp-rowact"><button type="button" id="pp-labhint" class="pp-btn pp-sm" data-do="hint">${['Show a hint', 'Another hint', 'Show the command'][step]}</button></div>` : ''}`;
  }
  /** After two tries that went wrong, one line in the lab panel offers help, once for each step. Nimbus never opens by itself. */
  const nudge = () => (misses >= 2 && !offered && !hint && $('#pp-nimbus') ? html`<div class="pp-nudge" role="group" aria-label="Help from Nimbus"><p>Want a hint for this step?</p><button type="button" class="pp-btn pp-sm" data-do="nudge-yes">Ask Nimbus</button><button type="button" class="pp-ib" data-do="nudge-no" aria-label="No hint, thanks">${icon('close')}</button></div>` : '');
  const copyBtn = (t: LabDef['tasks'][number]) => { const n = nameToCopy(engine, t); return n ? html`<button type="button" id="pp-copyname" class="pp-btn pp-sm" data-do="copy-name" data-name="${n}">Copy ${n}</button>` : ''; };
  function labPanel() {
    const box = $('#pp-lab'); box.hidden = !lab; if (!lab) return;
    const exam = lab.mode === 'exam', run = engine.state.lab, guided = lab.mode === 'guided';
    const done = tasks.filter(Boolean).length, now = tasks.findIndex((t) => !t), all = done === tasks.length, f = (document.activeElement as HTMLElement)?.id;
    box.innerHTML = html`<div class="pp-labhead"><button type="button" id="pp-labtoggle" data-do="lab-toggle" aria-expanded="${labOpen}"><span><small>${V.MODE[lab.mode]} lab · ${!exam ? `${done} of ${tasks.length}` : !run ? `${lab.timeLimit} min` : run.done ? 'Finished' : html`<span id="pp-clock" role="timer">${clockText()}</span>`}</small><strong>${lab.title}</strong></span>${icon('up')}</button></div>
      <div class="pp-labbar" aria-hidden="true"><i style="width:${exam ? run?.score ?? 0 : (done / tasks.length) * 100}%"></i></div>
      <div class="pp-labbody" ${labOpen ? '' : html`hidden`}>${exam ? examPanel(lab) : html`${all ? html`<div class="pp-msg pp-msg-ok"><strong>Lab complete</strong><p>${lab.wrap}</p></div><div class="pp-rowact">${nextLab()}${takeBtn()}<button type="button" class="pp-btn pp-sm" data-do="reset">${icon('reset')}Start again</button></div>${thanks()}` : guided ? html`<p>${lab.objective}</p>` : goalPanel(lab, now)}${all ? '' : nudge()}
      ${guided || all ? html`<ol>${lab.tasks.map((t, i) => html`<li data-s="${tasks[i] ? 'done' : i === now ? 'now' : 'wait'}"><span class="pp-tick" aria-hidden="true">${tasks[i] ? icon('check') : i + 1}</span><div><p>${md(t.text)}${tasks[i] ? html`<span class="sr-only"> Done.</span>` : ''}</p>${i === now ? html`${t.hint ? html`<small>${t.hint}</small>` : ''}${gap ? html`<p class="pp-gap"><strong>Not done yet.</strong> ${gap}</p>` : ''}<div class="pp-rowact">${t.show ? html`<button type="button" id="pp-show" class="pp-btn pp-sm pp-primary" data-do="show" data-i="${i}">Show me</button>` : ''}${copyBtn(t)}<details><summary>With Cloud Shell</summary>${V.command(t)}${t.cli ? html`<button type="button" id="pp-runcli" class="pp-btn pp-sm" data-do="run-cli" data-i="${i}">${icon('shell')}Run this command</button>` : ''}</details></div>` : ''}</div></li>`)}</ol>` : ''}`}
      <div class="pp-rowact"><a href="#/leave-lab">${klass ? 'Back to the assignment' : 'Leave lab'}</a>${opt.embed ? html`<button type="button" class="pp-btn pp-sm" data-do="embed" data-lab="${lab.id}">${icon('code')}Share this lab</button>` : ''}</div></div>`.s;
    if (f && box.querySelector(`[id="${f}"]`)) box.querySelector<HTMLElement>(`[id="${f}"]`)!.focus();
  }

  /* ---------- routing ---------- */
  const draft = (d: ResourceDef) => (drafts[d.id] ??= { name: '', group: engine.groups().length === 1 ? engine.groups()[0].name : '', newGroup: !engine.groups().length && !d.directory, location: engine.groups()[0]?.location ?? 'centralindia', props: defaults(allFields(d)), tags: [], touched: [] });
  const check = (d: ResourceDef, x: V.Draft) => engine.validate({ def: d.id, ...x });
  const current = () => { const [, , def, g, name] = parts(); return engine.find(def, name, g === '-' ? undefined : g); };
  const parts = () => location.hash.split('/').map((p) => { try { return decodeURIComponent(p); } catch { return p; } });

  async function route() {
    const h = location.hash;
    if (!h.startsWith('#/')) return;
    const [, page, a, b, c, blade = '', ...path] = parts(), entry = man.find((m) => m.id === a) ?? null;
    if (klass) {
      if (page === 'lab' && labs.some((l) => l.id === a) && /^(practice|exam)$/.test(b) && /^[a-z0-9]{4,16}$/.test(c)) { task = { lab: a, mode: b as AssignMode, id: c }; try { sessionStorage.setItem(TASK_KEY, JSON.stringify(task)); } catch { /* storage blocked */ } }
      else if (!task || ['lab', 'labs', 'leave-lab', 'setup', 'leave-setup'].includes(page)) return backToClass();
    }
    if (page === 'lab') { if (!labs.some((l) => l.id === a)) return go('#/labs'); await useEnv(a); return go(labStart(), true); }
    if (page === 'setup') { await useEnv(`setup:${a}`); return go('#/home', true); }
    if (page === 'leave-lab' || page === 'leave-setup') { await useEnv(null); return go(page === 'leave-lab' ? '#/labs' : '#/home', true); }
    if (page === 'first') {
      const r = engine.list(a)[0]; lastRoute = ''; // Already on that page? Then it still has to point at the button.
      if (!r) { showTarget = ''; toast(false, 'Not ready yet', 'Finish the task before this one first.'); return go('#/home', true); }
      return go(V.href(engine, r, b, c ? [c, ...(blade ? [blade] : []), ...path] : []), true);
    }
    const fresh = h !== lastRoute; lastRoute = h;
    if (fresh) { ui.adding = false; if (!keepResult) { ui.result = null; ui.params = {}; } keepResult = false; deploying = false; }
    if (entry) await ensure([entry.id]);
    let v: V.View;
    if (page === 'create' && !entry) v = V.createAny(man);
    else if (page === 'services') { v = V.services(man, engine, soon, a, opt.coffee.lists && !lab ? cup('Which service should come next?', 'Every service here is free to practice. A coffee helps build the ones on the Coming soon list.') : ''); if (a && fresh) showTarget = `soon:${a}`; }
    else if (page === 'labs') v = V.labsView(labs, doneLabs(), soon, opt.embed, opt.coffee.lists && !lab ? cup('Did a lab help you today?', 'All labs are free, with no account and no bill. A coffee helps write the next one.') : '');
    else if (page === 'all' || (page === 'list' && entry)) v = V.list(engine, page === 'all' ? null : entry, man);
    else if (page === 'cost') v = V.cost(engine, html`<label class="pp-field"><span>Currency</span><select id="pp-currency">${new Safe(currencyOptions())}</select></label>`);
    else if (page === 'real' && (canTake() || (!lab && opt.kind === '' && !opt.embedded))) { realMod = await import('./real'); if (location.hash !== h) return; v = realMod.real(engine, key, opt.brand); if (opt.coffee.real && engine.groups().length) v.body = html`${v.body}${cup('From practice to real Azure', 'If these files saved you some time, you can say thanks with a coffee.')}`; }
    else if (page === 'create' && entry) { const d = defs.get(a)!, x = draft(d); if (b === 'review') x.touched = ['name', 'group', ...allFields(d).map((f) => f.id)]; v = V.create(engine, d, x, b ?? 'basics', check(d, x)); }
    else if (page === 'res' && entry) { const r = current(); v = r ? V.resource(engine, r, blade, path, ui) : { title: 'Not found', body: html`<div class="pp-empty"><p>${c} doesn't exist here. It may have been deleted.</p><a class="pp-btn" href="#/all">All resources</a></div>` }; }
    else { going = lab || opt.kind ? null : await unfinished(); if (location.hash !== h) return; v = V.home(engine, man, labs, doneLabs(), !!lab, opt.embed, lab ? '' : takeBtn(), going); v.body = html`${v.body}${opt.profile.home && !lab && canInvite() ? invite(opt.profile.url) : ''}${opt.embed ? html`<div class="pp-bar pp-homebar" ${setup ? '' : html`data-narrow`}><button type="button" class="pp-btn" data-do="embed">${icon('code')}Embed or share</button>${setup ? html`<a class="pp-btn" href="#/leave-setup">Back to my sandbox</a>` : ''}</div>` : ''}${opt.coffee.home ? coffee('This portal is free for everyone.') : ''}`; }
    paint(v, fresh);
  }
  /** No ad came, or something blocks it: a coffee card takes the empty place. Not for supporters, and never beside an ad. */
  let adWait = 0;
  function noAd() {
    const ad = $('#pp-ad'), ins = ad?.querySelector<HTMLElement>('ins'), asked = Number(ad?.dataset.asked ?? 0); if (!ad) return;
    if (ins && !asked) ad.dataset.asked = String(Date.now());
    $('#pp-main').toggleAttribute('data-noad', !ad.hidden && !!ins && (ins.dataset.adStatus === 'unfilled' || (ins.dataset.adStatus !== 'filled' && !!asked && Date.now() - asked > 4500)));
  }
  function paint(v: V.View, fresh: boolean) {
    const main = $('#pp-main'), id = (document.activeElement as HTMLElement)?.id;
    $('#pp-view').innerHTML = html`<h1 id="pp-h" tabindex="-1">${v.title}</h1>${v.body}`.s;
    const cur = $<HTMLSelectElement>('#pp-currency'); if (cur) cur.value = getCurrency();
    const page = parts()[1] ?? 'home';
    // The one small ad: never in a lab, an exam, a form or a shared setup, and only beside screens people read.
    const ad = $('#pp-ad'), reading = ['home', 'services', 'labs', 'all', 'cost'].includes(page) || (page === 'res' && ['', 'overview'].includes(parts()[5] ?? ''));
    if (ad) { ad.hidden = !!lab || !!setup || !reading; document.dispatchEvent(new Event('msdb-ad-check')); noAd(); clearTimeout(adWait); adWait = window.setTimeout(noAd, 5000); }
    root.querySelectorAll('.pp-rail a').forEach((l) => { const on = l.getAttribute('href') === location.hash || l.getAttribute('href') === `#/${page}`; if (on) l.setAttribute('aria-current', 'page'); else l.removeAttribute('aria-current'); });
    document.title = `${v.title} | Practice portal`;
    // Inside someone else's page, taking focus on load would pull their page down to the frame.
    if (fresh) { main.scrollTop = 0; if (!opt.embedded || settled) $('#pp-h').focus({ preventScroll: true }); settled = true; } else if (id) (main.querySelector(`[id="${id}"]`) as HTMLElement | null)?.focus();
    if (showTarget && fresh) glow();
    chrome();
  }
  const go = (h: string, replace = false) => { if (location.hash === h) void route(); else if (replace) { history.replaceState(null, '', h); void route(); } else location.hash = h; };
  const refresh = () => route();
  const doneLabs = () => { try { return new Set(Object.keys(JSON.parse(localStorage.getItem('msdb-azure-progress-v1') ?? '{}').labs ?? {})); } catch { return new Set<string>(); } };
  function glow() {
    const el = $(`[data-t="${showTarget}"]`); showTarget = ''; if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); el.classList.add('pp-glow');
    (el.matches('button,a,input,select') ? el : el.querySelector<HTMLElement>('input,select,button'))?.focus({ preventScroll: true });
    setTimeout(() => el.classList.remove('pp-glow'), 5000);
  }

  /* ---------- create ---------- */
  async function deploy(d: ResourceDef) {
    const x = draft(d), paintStep = (n: number, done: ResourceState | null = null, err = '') => paint(V.deploying(d, x, n, done, engine, err, done ? engine.list().filter((r) => r !== done && !had.has(r)) : []), true);
    if (check(d, x).length || deploying) return refresh();
    deploying = true; const had = new Set(engine.list()); let n = 1; const pause = () => wait(calm ? 250 : 900), at = location.hash;
    const gone = () => location.hash !== at;
    paintStep(n); await pause();
    try {
      if (x.newGroup && x.group && d.id !== scopeId) { engine.create({ def: scopeId, name: x.group, location: x.location }, 'portal'); if (!gone()) paintStep(++n); await pause(); }
      const r = engine.create({ def: d.id, name: x.name, group: x.group, location: x.location, props: { ...x.props }, tags: Object.fromEntries(x.tags) }, 'portal');
      delete drafts[d.id]; notify(true, 'Deployment succeeded', `${d.name} ${r.name} is ready.`);
      if (!gone()) paintStep(n + 1, r);
    } catch (e) { const m = e instanceof PortalError ? `${e.code ? `${e.code}: ` : ''}${e.message}` : String(e); notify(false, 'Deployment failed', m); if (!gone()) paintStep(n, null, m); }
    deploying = false;
  }

  /* ---------- events ---------- */
  root.addEventListener('submit', (ev) => {
    const f = ev.target as HTMLFormElement, kind = f.dataset.form; if (!kind) return;
    ev.preventDefault();
    const d = defs.get(parts()[2])!;
    if (kind === 'create') return void (f.querySelector('[data-t=create]') ? deploy(d) : go(f.querySelector<HTMLAnchorElement>('.pp-foot a:nth-last-child(1)')!.getAttribute('href')!));
    const r = current()!, [, , , , , , ...path] = parts(), val = (id: string) => f.querySelector<HTMLInputElement>(`#${id}`)!.value.trim();
    const attempt = (err: string, ok: string, fn: () => void) => {
      try { fn(); toast(true, ok, r.name); ui.adding = false; void refresh(); } catch (e) {
        if (!(e instanceof PortalError)) throw e;
        $(`#${err}`).textContent = `${e.code ? `${e.code}: ` : ''}${e.message}`; chrome();
      }
    };
    if (kind === 'child') { const c = engine.childDef(d, f.dataset.child!); attempt('c-error', `${c.name} added`, () => engine.addChild(r, c.id, path, val('c-name'), V.readFields(f, c.fields, 'c-'), 'portal')); }
    if (kind === 'child-edit') { const p = JSON.parse(f.dataset.path!) as string[]; attempt('e-error', 'Saved', () => engine.updateChild(r, p, V.readFields(f, engine.childDef(d, engine.needChild(r, p).def).fields, 'e-'), 'portal')); }
    if (kind === 'settings') attempt('s-error', 'Saved', () => engine.update(r, V.readFields(f, allFields(d)), 'portal'));
    if (kind === 'tags') attempt('g-error', 'Tags saved', () => engine.setTags(r, Object.fromEntries(V.readTags(f)), 'portal'));
    if (kind === 'lock') attempt('l-error', 'Lock added', () => engine.addLock(r, { name: val('l-name'), level: val('l-level') as 'ReadOnly' }, 'portal'));
    if (kind === 'role') attempt('r-error', 'Role added', () => engine.addRole(r, val('r-who'), val('r-role'), 'portal'));
    if (kind === 'test') { const t = d.tests.find((x) => x.id === f.dataset.test)!; runTest(r, t.id, V.readFields(f, t.fields, 't-')); }
  });
  function runTest(r: ResourceState, id: string, p: Record<string, string | number | boolean>) {
    const t = engine.def(r.def).tests.find((x) => x.id === id)!;
    ui.params = p;
    try { ui.result = engine.runTest(t, r, p); say(`${ui.result.title}. ${ui.result.data?.why ?? ''}`); void refresh().then(() => $('.pp-result')?.scrollIntoView({ block: 'nearest' })); } catch (e) { if (!(e instanceof PortalError)) throw e; $('#t-error').textContent = e.message; }
  }
  root.addEventListener('input', (ev) => {
    const el = ev.target as HTMLInputElement;
    if (el.id === 'pp-q') return search(el.value);
    const f = el.closest<HTMLFormElement>('[data-form=create]'); if (!f) return;
    const d = defs.get(parts()[2])!, x = draft(d);
    if (el.id === 'f-name') x.name = el.value.trim(); else if (el.id === 'f-group') x.group = el.value.trim(); else if (el.id === 'f-location') x.location = el.value;
    else if (el.dataset.tag) x.tags = V.readTags(f); else Object.assign(x.props, V.readFields(f, allFields(d)));
    // Another network has other subnets: start with its first one.
    const fs = allFields(d), kids = fs.filter((y) => y.child?.of === el.name && !y.system);
    for (const k of kids) x.props[k.id] = engine.target(k, fs, x.props, x.group)?.children.find((c) => c.def === k.child!.id)?.name ?? '';
    $('#pp-summary').innerHTML = V.summary(engine, d, x).s;
    // Several checkboxes can be one field: its message belongs to the whole set.
    const box = el.closest<HTMLElement>('.pp-many') ?? el; if (x.touched.includes(box.id.slice(2))) showError(d, x, box);
    if (kids.length || fs.some((y) => y.dependsOn?.field === el.name)) void refresh();
  });
  const showError = (d: ResourceDef, x: V.Draft, el: HTMLElement) => {
    const msg = check(d, x).find((p) => p.field === el.id.slice(2))?.message ?? '', out = $(`[id="${el.id}-e"]`);
    if (out) out.textContent = msg; if (!el.matches('fieldset')) el.setAttribute('aria-invalid', String(!!msg));
  };
  root.addEventListener('focusout', (ev) => {
    const el = ev.target as HTMLInputElement; if (!el.closest?.('[data-form=create]') || !el.id.startsWith('f-') || !el.value || el.closest('.pp-many')) return;
    const d = defs.get(parts()[2])!, x = draft(d); x.touched.push(el.id.slice(2)); showError(d, x, el);
  });
  root.addEventListener('change', (ev) => {
    const el = ev.target as HTMLSelectElement;
    if (el.id === 'pp-blade') go(el.value);
    if (realMod && el.dataset.realTick) realMod.tick(realMod.listId(engine, key), Number(el.dataset.realTick), (ev.target as HTMLInputElement).checked); // at once, so closing the page right after can't lose it
    else if (realMod && (el.id === 're-group' || el.id === 're-address')) { if (el.id === 're-group') realMod.form.group = el.value; else realMod.form.address = el.value.trim(); void refresh(); }
    if (el.id === 'pp-currency') { setCurrency(el.value as never); void refresh(); }
  });
  root.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-do]');
    if (!(ev.target as HTMLElement).closest('.pp-pop')) closePops(b?.dataset.do);
    if (!b) return;
    const r = parts()[1] === 'res' ? current() : undefined, d = r && engine.def(r.def), act = b.dataset.do!;
    const guard = (title: string, fn: () => void, ok: string) => { try { fn(); toast(true, ok, r!.name); void refresh(); } catch (e) { fail(title, e); } };
    if (act === 'group-new' || act === 'group-pick') { const x = draft(defs.get(parts()[2])!); x.newGroup = act === 'group-new'; x.group = ''; void refresh().then(() => $('#f-group').focus()); }
    if (act === 'child-add') { ui.adding = !ui.adding; void refresh().then(() => ui.adding && $('#c-name').focus()); }
    if (act === 'child-del') { const p = JSON.parse(b.dataset.path!) as string[]; dialog({ title: `Delete ${p.at(-1)}?`, body: html`<p>Anything inside it is deleted too.</p>`, ok: 'Delete', danger: true }, () => guard('Delete failed', () => engine.removeChild(r!, p, 'portal'), 'Deleted')); }
    if (act === 'lock-del') guard('Could not remove the lock', () => engine.removeLock(r!, b.dataset.name!, 'portal'), 'Lock removed');
    if (act === 'role-del') guard('Could not remove the role', () => engine.removeRole(r!, b.dataset.who!, b.dataset.role!, 'portal'), 'Role removed');
    if (act === 'try') { const t = d!.tests.find((x) => x.id === b.dataset.test)!; ui.params = { [t.fields[0].id]: b.dataset.url! }; ui.result = engine.runTest(t, r!, ui.params); keepResult = true; go(V.href(engine, r!, `test-${t.id}`)); }
    if (act === 'action') runAction(r!, d!.actions.find((x) => x.id === b.dataset.action)!);
    if (act === 'copy') void navigator.clipboard.writeText($('#pp-bicep').textContent!).then(() => toast(true, 'Copied', 'Bicep is on your clipboard.'), () => toast(false, 'Not copied', 'Select the text and copy it instead.'));
    if (act === 'delete') {
      const inside = engine.isScope(r!) ? engine.inGroup(r!.name) : [];
      dialog({ title: `Delete ${r!.name}?`, body: inside.length ? html`<p>This also deletes ${inside.length} resource${inside.length > 1 ? 's' : ''}: ${inside.map((x) => x.name).join(', ')}.</p>` : html`<p>This can't be undone.</p>`, ok: 'Delete', danger: true, typed: inside.length ? r!.name : undefined }, () => {
        try { const left = engine.remove(r!, 'portal'); notify(true, 'Deleted', `${d!.name} ${r!.name} was deleted.${left ? ` ${left.text}` : ''}`); go(engine.isScope(r!) ? `#/list/${r!.def}` : '#/all'); } catch (e) { fail('Delete failed', e); }
      });
    }
    if (act === 'reset') dialog({ title: lab ? 'Restart this lab?' : setup ? 'Restart this setup?' : 'Reset environment?', body: html`<p>${lab || setup ? 'It goes back to its starting point.' : 'This deletes every practice resource in your sandbox. Your lab progress and XP stay.'}</p>`, ok: lab || setup ? 'Restart' : 'Reset', danger: true }, () => { clearState(key); void import('./real').then((m) => m.forget(key)); void useEnv(lab?.id ?? (setup ? `setup:${setup}` : null)).then(() => { toast(true, 'Ready', 'You have a clean environment.'); go('#/home'); }); });
    if (act === 'new-class') dialog({ title: 'Reset for the next class?', body: html`<p>This empties the sandbox and every lab you showed in presenter mode.</p>`, ok: 'Reset', danger: true }, () => { try { Object.keys(localStorage).filter((k) => k.startsWith('msdb-portal-') && k.endsWith('-present')).forEach((k) => localStorage.removeItem(k)); } catch { /* storage blocked */ } void useEnv(null).then(() => { toast(true, 'Ready', 'Everything is empty for the next class.'); go('#/home'); }); });
    if (act === 'goto') { const p = $('#pp-go'), open = p.hidden; closePops('goto'); p.hidden = !open; b.setAttribute('aria-expanded', String(open)); }
    if (act === 'account') { const p = $('#pp-acctmenu'), open = p.hidden; closePops('account'); p.hidden = !open; b.setAttribute('aria-expanded', String(open)); }
    if (act === 'bell') { closePops('bell'); const p = $('#pp-notes'), open = p.hidden; p.hidden = !open; b.setAttribute('aria-expanded', String(open)); if (open) { engine.state.notes.forEach((x) => { x.read = true; }); engine.save(); } }
    if (act === 'shell') void toggleShell();
    if (act === 'lab-toggle') { labOpen = !labOpen; tucked = false; labPanel(); }
    if (act === 'show') { const s = lab!.tasks[Number(b.dataset.i)].show!; showTarget = s.target; if (innerWidth < 900) { labOpen = false; tucked = true; labPanel(); } if (location.hash === s.route) glow(); else go(s.route); }
    if (act === 'copy-name') { const n = b.dataset.name!; void navigator.clipboard.writeText(n).then(() => { b.textContent = 'Copied'; say(`${n} copied.`); setTimeout(() => { b.textContent = `Copy ${n}`; }, 2000); }, () => toast(false, 'Not copied', 'Type the name instead.')); }
    if (act === 'run-cli') { const line = lab!.tasks[Number(b.dataset.i)].cli; void (async () => { if ($('#pp-shell').hidden) await toggleShell(true); $<HTMLInputElement>('#pp-cmd').value = line; $<HTMLFormElement>('#pp-shellform').requestSubmit(); })(); }
    if (act === 'real') { if (innerWidth < 900) labOpen = false; labPanel(); go('#/real'); }
    if (act === 'real-zip') void import('./real').then((m) => { const d = m.download(engine, opt.brand); if (d.ok) return toast(true, 'Downloaded', `${d.name}. Open README.md first.`); toast(false, 'Not downloaded', 'Fix the address under Review, or leave it empty.'); $('#re-address').focus(); });
    if (act === 'embed') void embedDialog(b.dataset.lab);
    if (act === 'em-native') { const d = $<HTMLDialogElement>('#pp-dialog'); navigator.share({ title: d.dataset.title, url: d.querySelector<HTMLInputElement>('#em-link')!.value }).catch(() => { /* closed without sharing */ }); }
    if (act === 'em-copy') { const el = $<HTMLInputElement>(`#${b.dataset.of}`), was = b.textContent!; el.select(); void navigator.clipboard.writeText(el.value).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = was; }, 2000); }, () => { b.textContent = 'Press Ctrl/⌘ + C'; }); }
    if (act === 'invite-close') { closeInvite(); root.querySelectorAll('.pp-invite').forEach((x) => x.remove()); $('#pp-h').focus(); }
    if (act === 'nimbus') toggleNimbus();
    if (act === 'nudge-yes' || act === 'nudge-no') { offered = true; if (act === 'nudge-yes') { hint = Math.max(hint, 1); toggleNimbus(true); } labPanel(); if (act === 'nudge-no') $('#pp-labtoggle').focus(); }
    if (act === 'hint') { hint++; labPanel(); helper(); if (b.id === 'pp-labhint' && !$('#pp-labhint')) $('#pp-labtoggle').focus(); }
    if (act === 'exam-start') startExam('untimed' in b.dataset);
    if (act === 'exam-end') dialog({ title: 'Finish the lab?', body: html`<p>Your environment is scored as it is now.</p>`, ok: 'Finish' }, () => finishExam());
  });
  function runAction(r: ResourceState, a: ActionDef) {
    const run = (p = {}) => { try { ui.result = engine.runAction(r, a, p, 'portal'); say(`${ui.result.title}. ${ui.result.text}`); void refresh(); } catch (e) { fail(`${a.label} failed`, e); } };
    if (!a.fields.length) return run();
    dialog({ title: a.label, body: html`<p>${a.help}</p>${V.simplified(a.simplified)}${a.fields.map((f) => V.field(f, r.props[f.id] ?? f.default, { pre: 'a-', refs: V.refOptions(engine, f, a.fields, {}, r.group, r) }))}`, ok: a.label }, (dlg) => run(V.readFields(dlg, a.fields, 'a-')));
  }

  /* ---------- search ---------- */
  function closePops(except = '') {
    if (except !== 'bell') { $('#pp-notes').hidden = true; $('#pp-bell').setAttribute('aria-expanded', 'false'); }
    if (except !== 'goto' && $('#pp-go')) { $('#pp-go').hidden = true; $('#pp-gobtn').setAttribute('aria-expanded', 'false'); }
    if (except !== 'account' && $('#pp-acctmenu')) { $('#pp-acctmenu').hidden = true; $('#pp-acct').setAttribute('aria-expanded', 'false'); }
    $('#pp-found').hidden = true;
  }
  function search(q: string) {
    const s = q.trim().toLowerCase(), box = $('#pp-found');
    const found = s ? V.findServices(man, s) : [], service = (x: (typeof found)[number]) => ({ h: `#/list/${x.m.id}`, i: x.m.icon, t: x.m.plural, k: 'Service' });
    const exact = found.filter((x) => x.rank === 0), topics = new Set(exact.map((x) => x.m.plural));
    const hits = !s ? [] : [
      // "vm" means the service, even when a resource of yours has vm in its name.
      ...exact.map(service),
      ...engine.state.resources.filter((r) => r.name.toLowerCase().includes(s)).map((r) => ({ h: V.href(engine, r), i: defs.get(r.def)!.icon, t: r.name, k: defs.get(r.def)!.name })),
      ...found.filter((x) => x.rank > 0 && x.rank < 4).map(service),
      ...(klass ? [] : labs).filter((l) => l.title.toLowerCase().includes(s) || topics.has(l.topic ?? '')).map((l) => ({ h: `#/lab/${l.id}`, i: 'lab', t: l.title, k: 'Lab' })),
      ...found.filter((x) => x.rank === 4).map(service),
      ...(s ? V.findSoon(soon.filter((x) => !x.resource), s) : []).map((x) => ({ h: `#/services/${encodeURIComponent(x.name)}`, i: x.icon, t: x.name, k: 'Coming soon' })),
    ].slice(0, 8);
    box.hidden = !s;
    box.innerHTML = (hits.length ? html`<ul>${hits.map((x) => html`<li><a href="${x.h}">${icon(x.i)}<span>${x.t}</span><small>${x.k}</small></a></li>`)}</ul>` : html`<p>No match for "${q}". This portal has ${man.filter((m) => !m.supporting).map((m) => m.plural.toLowerCase()).join(', ')} so far.</p>`).s;
  }
  $('.pp-search').addEventListener('keydown', (ev) => {
    const l = [...root.querySelectorAll<HTMLElement>('#pp-found a')], i = l.indexOf(document.activeElement as HTMLElement);
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); (l[i + (ev.key === 'ArrowDown' ? 1 : -1)] ?? $('#pp-q')).focus(); }
    if (ev.key === 'Enter' && document.activeElement?.id === 'pp-q' && l[0]) { ev.preventDefault(); l[0].click(); }
    if (ev.key === 'Escape') { closePops(); $('#pp-q').focus(); }
  });

  /* ---------- Cloud Shell ---------- */
  const input = $<HTMLInputElement>('#pp-cmd'), log = $('#pp-log');
  let pending: (() => ShellResult) | null = null, hist = -1;
  function print(text: string, kind = '') { if (!text) return; const p = document.createElement('pre'); p.className = kind; p.textContent = text; log.append(p); log.scrollTop = log.scrollHeight; }
  async function toggleShell(open = $('#pp-shell').hidden) { $('#pp-shell').hidden = !open; $('#pp-shellbtn').setAttribute('aria-expanded', String(open)); if (open) { input.focus(); await getShell(); } else $('#pp-shellbtn').focus(); }
  const show = (o: ShellResult) => { if (o.clear) log.replaceChildren(); if (o.confirm) { print(o.confirm.question); pending = o.confirm.then; } print(o.out ?? ''); print(o.error ?? '', 'err'); print(o.note ?? '', 'dim'); };
  $('#pp-shellform').addEventListener('submit', async (ev) => {
    ev.preventDefault(); const line = input.value; input.value = ''; hist = -1; print(`$ ${line}`, 'cmd');
    if (pending) { const then = pending; pending = null; if (/^y(es)?$/i.test(line.trim())) { try { show(then()); } catch (e) { if (!(e instanceof PortalError)) throw e; print(`(${e.code}) ${e.message}`, 'err'); } } else print('Cancelled. Nothing was changed.'); }
    else { if (!line.trim()) return; /* a password never stays in the history */ engine.state.history.push(line.replace(/(--(?:admin-)?password[= ]+)("[^"]*"|'[^']*'|\S+)/gi, '$1***')); show((await getShell()).run(line)); engine.save(); }
    // The screen behind shows the same state, unless someone is in the middle of a form there.
    if (!deploying && !root.querySelector('#pp-main form[data-form=create]')) void refresh();
  });
  input.addEventListener('keydown', async (ev) => {
    const h = engine.state.history;
    if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') { ev.preventDefault(); hist = Math.max(-1, Math.min(h.length - 1, hist + (ev.key === 'ArrowUp' ? 1 : -1))); input.value = hist < 0 ? '' : h[h.length - 1 - hist]; }
    if (ev.key === 'Escape') void toggleShell(false);
    // Tab completes only when there is something to complete, so keyboard users can always move on.
    if (ev.key === 'Tab' && !ev.shiftKey && input.value.trim() && shell) {
      const l = shell.complete(input.value); if (!l.length) return;
      ev.preventDefault(); const word = input.value.split(/\s+/).at(-1)!; let pre = l[0]; for (const x of l) while (!x.startsWith(pre)) pre = pre.slice(0, -1);
      input.value = input.value.slice(0, input.value.length - word.length) + pre + (l.length === 1 ? ' ' : ''); if (l.length > 1 && pre === word) print(l.join('   '), 'dim');
    }
  });

  /* ---------- start ---------- */
  let saved: string | null = null; try { saved = sessionStorage.getItem(ENV); } catch { /* storage blocked */ }
  if (klass && !/^#\/lab\//.test(location.hash)) { try { task = JSON.parse(sessionStorage.getItem(TASK_KEY) ?? 'null'); } catch { /* start from the address */ } }
  // An assignment never falls back to the learner's own sandbox.
  if (klass) saved = task && labs.some((l) => l.id === task!.lab) ? task.lab : null;
  await useEnv(saved?.startsWith('setup:') || labs.some((l) => l.id === saved) ? saved : null);
  window.addEventListener('hashchange', () => { closePops(); $<HTMLInputElement>('#pp-q').value = ''; void route(); });
  // Another tab changed the same environment.
  window.addEventListener('storage', (ev) => { if (ev.key === key) void useEnv(lab?.id ?? (setup ? `setup:${setup}` : null)).then(refresh); });
  root.addEventListener('keydown', (ev) => { const pop = ev.key === 'Escape' && (ev.target as HTMLElement).closest('.pp-gowrap, .pp-bellwrap, .pp-acctwrap'); if (pop) { closePops(); pop.querySelector('button')?.focus(); } });
  root.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && (ev.target as HTMLElement).closest('#pp-nimbus')) toggleNimbus(false); });
  await route();
  if (opt.signIn) void import('./account').then(({ startAccount }) => startAccount(root, opt.signIn!, { say, toast, busy: () => deploying || $<HTMLDialogElement>('#pp-dialog').open || (lab?.mode === 'exam' && !!engine.state.lab && !engine.state.lab.done) }));
  if (opt.breaks) void import('./break').then(({ startBreaks }) => startBreaks(root, { ...opt.breaks!, coffee: opt.coffee, profileUrl: opt.profile.breakCard ? opt.profile.url : '' }, {
    busy: () => !!lab || deploying || root.querySelector('dialog[open]') !== null || !!document.activeElement?.closest('input, textarea, select') || ['create', 'real'].includes(parts()[1]),
    lesson: () => (defs.get(parts()[2]) ?? [...defs.values()].reverse()[0])?.lessons[0], say,
  }));
}
