/**
 * "Take a short break" card: every N minutes of active use, at most a few times a day. Follows the site's pop-up
 * rules (KindPrompts): never while typing, in a dialog or in a lab, never for supporters, never blocks the screen.
 * It never holds a Google ad: AdSense forbids ads in pop-ups and floating boxes. It links to a lesson instead.
 */
import { html } from './html';
import { canInvite, closeInvite, profileLink } from './profile';
import { isSupporter } from '../../monetization/supporter';

const KEY = 'msdb-portal-break-v1', WEEK = 7 * 86_400_000;
interface Saved { day?: string; shown?: number; /** When the coffee link was last opened: a thank-you week without asking. */ thanked?: number; /** What the last card asked for, so the two take turns. */ last?: 'coffee' | 'profile' }
export interface BreakOptions { everyMinutes: number; maxPerDay: number; coffee: { url: string; label: string }; /** Empty = never invite to a profile. */ profileUrl: string }

export function startBreaks(root: HTMLElement, o: BreakOptions, ctx: { busy: () => boolean; lesson: () => { title: string; url: string } | undefined; say: (t: string) => void }) {
  if (isSupporter()) return;
  const read = (): Saved => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; } };
  const write = (s: Saved) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked */ } };
  let active = 0, last = Date.now(), card: HTMLElement | null = null;
  const touch = () => { last = Date.now(); };
  for (const t of ['pointerdown', 'keydown', 'wheel']) root.addEventListener(t, touch, { passive: true });
  setInterval(() => {
    // Count only minutes someone is really here: page visible and used in the last 2 minutes.
    if (document.visibilityState !== 'visible' || Date.now() - last > 120_000 || card) return;
    active += 5;
    if (active >= o.everyMinutes * 60 && !ctx.busy()) show();
  }, 5000);

  function show() {
    const today = new Date().toDateString(), s = read(), shown = s.day === today ? s.shown ?? 0 : 0;
    active = 0;
    if (shown >= o.maxPerDay) return;
    const may = { coffee: Date.now() - (s.thanked ?? 0) > WEEK, profile: !!o.profileUrl && canInvite() };
    const pick = may.coffee && (s.last !== 'coffee' || !may.profile) ? 'coffee' : may.profile ? 'profile' : undefined, ask = pick === 'coffee', join = pick === 'profile';
    write({ ...s, day: today, shown: shown + 1, last: pick ?? s.last });
    const lesson = ctx.lesson();
    card = document.createElement('aside');
    card.className = 'pp-break'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-labelledby', 'pp-break-h');
    card.innerHTML = html`<h2 id="pp-break-h">Time for a short break?</h2><p>You've been practising for ${o.everyMinutes} minutes. Your work is saved.</p>
      ${ask ? html`<p data-msdb-feature="supportCoffee">This portal is free for everyone. If it helps you, a coffee keeps it running and helps students who can't pay.</p>` : ''}${join ? html`<p>Join the community: create your free MSDEVBUILD profile, earn certificates and show them in one place.</p>` : ''}
      <div class="pp-rowact">${ask ? html`<a class="pp-btn pp-primary" data-coffee data-msdb-feature="supportCoffee" href="${o.coffee.url}" target="_blank" rel="noopener"><span aria-hidden="true">☕</span> ${o.coffee.label}<span class="sr-only"> (opens in a new tab)</span></a>` : ''}
      ${join ? profileLink(o.profileUrl, true) : ''}
      ${lesson ? html`<a class="pp-btn" href="${lesson.url}" target="_blank" rel="noopener">Read the lesson<span class="sr-only">: ${lesson.title} (opens in a new tab)</span></a>` : ''}
      <button type="button" class="pp-btn" data-close>Keep going</button></div>`.s;
    root.append(card); ctx.say("Time for a short break? You've been practising for a while. Your work is saved.");
    card.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t.closest('[data-coffee]')) write({ ...read(), thanked: Date.now() });
      if (t.closest('[data-profile]')) closeInvite();
      if (t.closest('a, [data-close]')) close();
    });
    document.addEventListener('keydown', esc);
  }
  const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
  function close() { const had = card?.contains(document.activeElement); card?.remove(); card = null; document.removeEventListener('keydown', esc); if (had) root.querySelector<HTMLElement>('#pp-h')?.focus(); }
}
