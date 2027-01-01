/**
 * Sign-in inside the portal: the account menu, and one friendly question after a few minutes of use.
 * It uses the site's own sign-in window (SignInDialog) and the shared MSDEVBUILD account. Only on /portal/app/:
 * never in embeds, class pages or while an exam lab runs. Settings: MONETIZATION.portal.signIn.
 */
import { hint, type Hint } from '../../cloud/account';
import { html, icon } from './html';

const KEY = 'msdb-portal-signin-v1';
export interface SignInOptions { on: boolean; afterMinutes: number; /** true = after the free minutes the portal waits for a sign-in. */ required: boolean; profile: string }
interface Saved { day?: string; /** Seconds of use today. */ used?: number; /** "Not now" today. */ later?: boolean }

export function startAccount(root: HTMLElement, o: SignInOptions, ctx: { busy: () => boolean; say: (t: string) => void; toast: (ok: boolean, title: string, text: string) => void }) {
  const btn = root.querySelector<HTMLButtonElement>('#pp-acct')!, menu = root.querySelector<HTMLElement>('#pp-acctmenu')!, ask = root.querySelector<HTMLDialogElement>('#pp-ask')!;
  let who: Hint | null = hint();
  const newTab = html`<span class="sr-only"> (opens in a new tab)</span>`;
  function paint() {
    btn.innerHTML = html`${who ? html`<span class="pp-initial" aria-hidden="true">${[...(who.name || '?').trim()][0]?.toUpperCase() ?? '?'}</span>` : html`${icon('user')}<span class="pp-acctlabel" aria-hidden="true">Sign in</span>`}`.s;
    btn.setAttribute('aria-label', who ? `Your account: ${who.name}` : 'Sign in or open your profile'); btn.title = who ? 'Your account' : 'Sign in';
    menu.innerHTML = html`${who ? html`<p><strong>${who.name}</strong><small>Your progress syncs across your devices.</small></p>` : html`<p><strong>You're not signed in</strong><small>Sign in free to keep your XP, finished labs and certificate on every device.</small></p><button type="button" class="pp-btn pp-primary" data-account-signin>Sign in</button>`}
      <a href="${o.profile}" target="_blank" rel="noopener">${icon('user')}${who ? 'Open my profile' : 'Open profile'}${newTab}</a>
      <a href="/progress/" target="_blank" rel="noopener">${icon('check')}My progress${newTab}</a>
      ${who ? html`<button type="button" class="pp-btn" data-account-signout>${icon('exit')}Sign out</button>` : ''}`.s;
  }
  paint();
  window.addEventListener('msdb-auth', (e) => {
    const before = who; who = (e as CustomEvent<Hint | null>).detail ?? null; paint();
    if (who && !before) { if (ask.open) ask.close(); ctx.toast(true, 'Signed in', `Welcome, ${who.name}.`); }
  });
  // The site's sign-in window opens by itself. The menu and the question only step aside.
  root.addEventListener('click', (e) => { if (!(e.target as HTMLElement).closest('[data-account-signin], [data-account-signout]')) return; menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (ask.open) ask.close(); });

  if (!o.on) return;
  let mem: Saved = {};
  const today = () => new Date().toDateString(), read = (): Saved => { let s = mem; try { s = JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? mem; } catch { /* storage blocked */ } return s.day === today() ? s : { day: today() }; };
  const write = (s: Saved) => { mem = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked: counts for this visit */ } };
  let last = Date.now();
  for (const t of ['pointerdown', 'keydown', 'wheel', 'touchmove']) root.addEventListener(t, () => { last = Date.now(); }, { passive: true });
  const signing = document.querySelector<HTMLDialogElement>('#signin-dlg');
  const due = () => { const s = read(); return !who && (s.used ?? 0) >= o.afterMinutes * 60 && (o.required || !s.later); };
  function open() {
    ask.innerHTML = html`<form method="dialog"><h2 id="pp-ask-h">${o.required ? 'Sign in to keep going' : 'Keep your progress?'}</h2>
      <p>You've practised for ${o.afterMinutes} minutes. Nice start! Sign in free to keep your XP, finished labs and certificate on every device.</p>
      <p class="pp-note">What you built stays in this browser.${o.required ? '' : ' You can go on without an account.'}</p>
      <div class="pp-foot"><button type="button" class="pp-btn pp-primary" data-account-signin>Sign in</button>${o.required ? '' : html`<button class="pp-btn" value="later">Not now</button>`}</div></form>`.s;
    ask.returnValue = ''; ask.showModal();
  }
  ask.addEventListener('cancel', (e) => { if (o.required) e.preventDefault(); });
  // Any way of closing it counts as an answer for today. When sign-in is required, it comes back if the sign-in window is closed.
  ask.addEventListener('close', () => { if (!o.required) write({ ...read(), later: true }); });
  setInterval(() => {
    const idle = Date.now() - last;
    // Only minutes someone is really here: page visible and used in the last 2 minutes.
    if (!who && document.visibilityState === 'visible' && idle < 120_000 && !ask.open) { const s = read(); if ((s.used ?? 0) < o.afterMinutes * 60) write({ ...s, used: (s.used ?? 0) + 5 }); }
    // It waits for a pause of 3 seconds, so it never opens in the middle of a word.
    if (due() && !ask.open && !signing?.open && !root.querySelector('.pp-break') && idle >= 3000 && !ctx.busy()) open();
  }, 5000);
}
