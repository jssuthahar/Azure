/**
 * Nimbus in the practice portal: explains the last error, gives lab hints one step at a time and says what
 * a screen is for. Typed questions are answered in nimbus-ask.ts. No AI service: every word comes from the resource and lab JSON or the short list below.
 */
import { html, md, type Safe } from './html';
import type { Engine, Result } from '../engine';
import type { LabDef, ResourceDef } from '../schema';
import type { ResourceState } from '../store';
import { command, href, type Going, type LabCard } from './views';

const SCREENS: Record<string, string> = {
  home: 'Start here. Create something, open what you made last, or pick a lab.', services: 'Every type of resource you can create here.', all: 'Everything you have made, in one list. A padlock means a lock applies.',
  cost: "A sample monthly bill. Change a resource's options and watch it move.", labs: 'Each lab has its own environment, so you can break things safely.',
  real: 'Download one of your resource groups as Bicep files, then create it in your own Azure subscription. Check the sample cost first, because real Azure charges you.',
  create: 'Fill in Basics first. Review + create checks every rule before anything is made.',
  overview: 'The main facts about one resource. The trail on top shows where it sits and which locks reach it.', settings: 'The options you chose at creation. Some can change later, some never.',
  activity: 'Who did what, and whether it worked. Look here first when something breaks.', iam: 'Who can do what. A role set on the resource group reaches everything inside it.',
  tags: 'Labels for finding resources and splitting the bill.', locks: 'Delete lock: you can change it but not delete it. Read-only lock: neither. Both reach everything inside a group.', export: 'The same resource as Bicep code, so you can create it again.',
};
export interface Ask { engine: Engine; page: string; def?: ResourceDef; res?: ResourceState; blade: string; result: Result | null; lab: LabDef | null; now: number; hint: number; /** Home outside a lab: what to do next. */ next?: { going: Going | null; lab?: LabCard; done: number; all: number } }

export function nimbus(a: Ask): Safe {
  const last = a.engine.state.activity[0], code = a.result && !a.result.ok ? a.result.code : last && !last.ok ? last.detail : undefined;
  const scope = a.engine.scopeDef, h = code ? [...(a.def?.help ?? []), ...scope.help, ...[...a.engine.defs.values()].flatMap((d) => d.help)].find((x) => x.code === code) : undefined;
  const child = a.def?.children.find((c) => a.blade === c.id || a.blade.startsWith(`${c.id}-`)), test = a.def?.tests.find((t) => `test-${t.id}` === a.blade);
  const about = a.page === 'res' ? child?.about ?? test?.help ?? SCREENS[(a.blade || 'overview').split('-')[0]] : a.page === 'list' ? a.def?.summary : SCREENS[a.page] ?? SCREENS.home;
  const task = a.lab && a.lab.mode !== 'exam' ? a.lab.tasks[a.now] : undefined, can = h?.section && a.res && (h.section === 'locks' || a.def?.children.some((c) => c.id === h.section) || a.def?.tabs.length);
  // A lock set on the group is removed on the group, so link to the scope that holds it.
  const holder = a.res && h?.section === 'locks' && !a.res.locks.length ? a.engine.find(scope.id, a.res.group) ?? a.res : a.res;
  // Guided labs already show the task. The others keep it back until the first hint.
  // With one task, the goal is the task, so the first hint goes straight to the pointer.
  const level = a.lab?.mode === 'guided' || (a.lab?.tasks.length === 1 && a.hint) ? a.hint : a.hint - 1;
  const n = a.next, plan = n && (n.going ? html`<p>You're on step ${n.going.step} of ${n.going.of} in <strong>${n.going.lab.title}</strong>.</p><a class="pp-btn pp-sm" href="#/lab/${n.going.lab.id}">Continue lab</a>`
    : n.lab ? html`<p>${n.done ? `You've finished ${n.done} of ${n.all} labs. Next is ` : 'New here? Begin with '}<strong>${n.lab.title}</strong>, about ${n.lab.minutes} minutes.</p><a class="pp-btn pp-sm" href="#/lab/${n.lab.id}">Start lab</a>`
      : html`<p>You've finished all ${n.all} labs. Build something of your own in the sandbox.</p>`);
  return html`
    ${code ? html`<section class="pp-n-bad"><h3>Why did that fail?</h3>${h ? html`<p>${h.why}</p><p><strong>Fix:</strong> ${h.fix}</p>${can ? html`<a class="pp-btn pp-sm" href="${href(a.engine, holder!, h.section)}">Take me there</a>` : ''}` : html`<p>The message was: ${code}</p>`}</section>` : ''}
    ${task ? html`<section><h3>${level < 0 ? 'Stuck?' : `Task ${a.now + 1}`}</h3><p>${level < 0 ? 'You have the goal. Want a pointer to the next step?' : md(task.text)}</p>${level > 0 ? html`<p>${task.hint ?? 'Read the task again slowly: every bold word is something you need to type or switch on.'}</p>` : ''}${level > 1 ? html`<p>In Cloud Shell: ${command(task)}</p>` : ''}
      ${level < 2 ? html`<button type="button" id="pp-hint" class="pp-btn pp-sm" data-do="hint">${level > 0 ? 'Show the command' : 'Give me a hint'}</button>` : ''}</section>` : ''}
    ${plan ? html`<section><h3>Your next step</h3>${plan}</section>` : ''}
    <section><h3>What is this screen?</h3><p>${about}</p>${a.def?.lessons.length ? html`<p><a href="${a.def.lessons[0].url}" target="_blank" rel="noopener">Lesson: ${a.def.lessons[0].title}<span class="sr-only"> (opens in a new tab)</span></a></p>` : ''}</section>`;
}
