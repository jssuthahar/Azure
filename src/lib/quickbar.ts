/**
 * Quick actions for anything interactive (walkthroughs, 3D scenes, labs, practice, games).
 * Mark the area with [data-fs] and put <QuickBar /> inside it. The full-screen button works
 * on its own; every other button fires a "quick" event on the area with its name.
 * The area has .is-full while it fills the screen.
 */
type Doc = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
type El = HTMLElement & { webkitRequestFullscreen?: () => void };
const d = document as Doc;
const native = () => d.fullscreenElement ?? d.webkitFullscreenElement ?? null;
const MSG = 'msdb-fill';

export const isFull = (area: HTMLElement) => native() === area || area.classList.contains('fs-fill');

/** iPhones have no full screen for page elements, so the area covers the window instead. */
function fill(area: HTMLElement, on: boolean) {
  area.classList.toggle('fs-fill', on);
  document.documentElement.classList.toggle('fs-lock', on);
  // Inside one of our own frames (a lab in a lesson), the page around it has to make the frame bigger too.
  if (parent !== window) parent.postMessage({ type: MSG, on }, location.origin);
  paint();
}

export function toggleFull(area: HTMLElement) {
  if (area.classList.contains('fs-fill')) return fill(area, false);
  if (native() === area) { (d.exitFullscreen ? d.exitFullscreen() : (d.webkitExitFullscreen?.(), undefined))?.catch?.(() => {}); return; }
  const el = area as El;
  if (el.requestFullscreen) el.requestFullscreen().catch(() => fill(area, true));
  else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  else fill(area, true);
}

function paint() {
  document.querySelectorAll<HTMLElement>('[data-fs]').forEach((area) => {
    const on = isFull(area);
    if (on === area.classList.contains('is-full') && area.dataset.fsReady) return;
    area.dataset.fsReady = '1';
    area.classList.toggle('is-full', on);
    area.querySelectorAll<HTMLButtonElement>('[data-quick="full"]').forEach((b) => {
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('[data-quick-ic]')!.textContent = on ? '✕' : '⛶';
      b.querySelector('[data-quick-tx]')!.textContent = on ? 'Exit full screen' : 'Full screen';
    });
  });
}

/** Steps forward by itself, long enough to read each step. Any other control stops it. */
export function autoPlay(area: HTMLElement, o: { last: () => boolean; next: () => void; words: () => number }) {
  const btn = area.querySelector<HTMLButtonElement>('[data-quick="play"]');
  let timer = 0;
  const set = (on: boolean) => {
    clearTimeout(timer);
    timer = 0;
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(on));
    btn.querySelector('[data-quick-ic]')!.textContent = on ? '⏸' : '▶';
    btn.querySelector('[data-quick-tx]')!.textContent = on ? 'Pause' : 'Auto play';
    if (on) wait();
  };
  const wait = () => {
    timer = window.setTimeout(() => {
      if (o.last()) return set(false);
      // Off screen or in a hidden tab: hold this step instead of running ahead.
      if (!document.hidden && area.getClientRects().length) o.next();
      wait();
    }, Math.max(4000, o.words() * 330));
  };
  area.addEventListener('quick', (e) => {
    const name = (e as CustomEvent<string>).detail;
    if (name === 'play') { const on = !timer; if (on && o.last()) area.dispatchEvent(new CustomEvent('quick', { detail: 'restart' })); set(on); }
    else if (name !== 'full') set(false);
  });
  area.addEventListener('click', (e) => { if (e.isTrusted && timer && !(e.target as HTMLElement).closest('.qb, .speak-btn')) set(false); });
}

let wired = false;
export function wireQuickBars() {
  if (wired) return;
  wired = true;
  document.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-quick]');
    const area = b?.closest<HTMLElement>('[data-fs]');
    if (!b || !area) return;
    if (b.dataset.quick === 'full') toggleFull(area);
    area.dispatchEvent(new CustomEvent('quick', { detail: b.dataset.quick }));
  });
  document.addEventListener('fullscreenchange', paint);
  document.addEventListener('webkitfullscreenchange', paint);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const area = document.querySelector<HTMLElement>('.fs-fill[data-fs]');
    if (!area) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    fill(area, false);
  }, true);
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.data?.type !== MSG) return;
    const frame = [...document.querySelectorAll('iframe')].find((f) => f.contentWindow === e.source);
    if (!frame) return;
    frame.classList.toggle('fs-fill', Boolean(e.data.on));
    document.documentElement.classList.toggle('fs-lock', Boolean(e.data.on));
  });
  paint();
}
