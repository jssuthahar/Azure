/**
 * Site search in the browser (ARIA combobox), used by the home page search and
 * the top bar search. Rows come from src/lib/search-index.ts and cover every
 * live exam. `examSlug` lifts that exam's results to the top of the list.
 */
export interface SearchHit { t: string; k: string; u: string; m: string; x?: string }

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const KIND: Record<string, number> = { Course: 0, Lesson: 1, Tool: 2, Compare: 3, Term: 4 };
/** "ai300" and "AI 300" both find AI-300. */
const normalize = (s: string) => s.trim().toLowerCase().replace(/\b([a-z]{2})[\s-]?(\d{3})\b/g, '$1-$2');

function score(r: SearchHit, q: string, words: string[], examSlug?: string) {
  const t = r.t.toLowerCase();
  const all = `${t} ${r.m.toLowerCase()} ${(r.x ?? '').toLowerCase()}`;
  if (!words.every((w) => all.includes(w))) return -1;
  let s = 10; // a match on the exam code or key terms alone still counts
  if (t === q) s += 100;
  else if (t.startsWith(q)) s += 60;
  else if (t.includes(q)) s += 40;
  s += words.filter((w) => t.includes(w)).length * 10;
  if (examSlug && r.u.startsWith(`/${examSlug}/`)) s += 25;
  return s - (KIND[r.k] ?? 5);
}

export function mountSearch(root: HTMLElement, getRows: () => SearchHit[] | Promise<SearchHit[]>, examSlug?: string) {
  const input = root.querySelector<HTMLInputElement>('[data-ss-input]')!;
  const list = root.querySelector<HTMLUListElement>('[data-ss-list]')!;
  const status = root.querySelector<HTMLElement>('[data-ss-status]')!;
  const form = root.querySelector<HTMLFormElement>('[data-ss-form]') ?? (root as HTMLFormElement);
  let hits: SearchHit[] = [];
  let sel = -1;
  let ticket = 0;

  const close = () => { ticket++; list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); sel = -1; };
  const paintSel = () => {
    list.querySelectorAll<HTMLElement>('.ss-opt').forEach((o, i) => o.setAttribute('aria-selected', String(i === sel)));
    const cur = list.querySelector<HTMLElement>(`#${input.id}-o${sel}`);
    if (cur) { input.setAttribute('aria-activedescendant', cur.id); cur.scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
  };
  const none = (text: string) => `<li class="ss-none" role="presentation">${text}</li>`;
  const render = async () => {
    const q = normalize(input.value);
    if (!q) { hits = []; close(); status.textContent = ''; return; }
    const mine = ++ticket;
    let rows: SearchHit[] | null = null;
    try { rows = await getRows(); } catch { /* offline: explained below */ }
    if (mine !== ticket) return; // a newer keystroke, or the box closed, while rows were loading
    const words = q.split(/\s+/).filter(Boolean);
    hits = (rows ?? []).map((r) => [r, score(r, q, words, examSlug)] as const).filter(([, s]) => s >= 0).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([r]) => r);
    sel = hits.length ? 0 : -1;
    list.innerHTML = hits.length
      ? hits.map((r, i) => `<li id="${input.id}-o${i}" role="option" class="ss-opt" aria-selected="${i === 0}" data-u="${esc(r.u)}"><span class="ss-kind" data-k="${esc(r.k)}">${esc(r.k)}</span><span class="ss-txt"><span class="ss-t">${esc(r.t)}</span><span class="ss-m">${esc(r.m)}</span></span></li>`).join('')
      : none(rows ? `No match for “${esc(input.value.trim())}”. Try an exam code such as AZ-104, a service name such as Blob Storage or a term such as IaaS.` : 'Search couldn’t load. Check your connection and try again.');
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    status.textContent = hits.length ? `${hits.length} result${hits.length > 1 ? 's' : ''}` : rows ? 'No results' : 'Search could not load';
    paintSel();
  };
  const go = (i: number) => { const r = hits[i]; if (r) location.href = r.u; };

  input.addEventListener('input', render);
  input.addEventListener('focus', () => { if (input.value.trim()) render(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && hits.length) { e.preventDefault(); if (list.hidden) void render(); else { sel = (sel + 1) % hits.length; paintSel(); } }
    else if (e.key === 'ArrowUp' && hits.length && !list.hidden) { e.preventDefault(); sel = (sel - 1 + hits.length) % hits.length; paintSel(); }
    else if (e.key === 'Escape' && !list.hidden) { e.stopPropagation(); close(); }
  });
  list.addEventListener('mousedown', (e) => e.preventDefault());
  list.addEventListener('click', (e) => { const o = (e.target as HTMLElement).closest<HTMLElement>('.ss-opt'); if (o?.dataset.u) location.href = o.dataset.u; });
  form.addEventListener('submit', async (e) => { e.preventDefault(); const at = sel; await render(); go(at < 0 ? 0 : Math.min(at, hits.length - 1)); });
  input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input) close(); }, 120));
}
