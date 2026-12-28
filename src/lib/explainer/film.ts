/**
 * film(): explainer videos described as a scene instead of hand-written CSS.
 *
 * A scene is a grid of nodes (people, services, stores), optional frames around
 * them (a region, a zone, a network) and steps that say what appears, what is
 * active, what fails and what travels between nodes. The same grid is used in
 * the 16:9 and the 9:16 layout. Every step's full state is worked out up front,
 * so seeking to any step always shows the right picture.
 *
 *   nodes:  { app: 'app|Web app|East US|0,1' }        icon|name|note|column,row
 *   frames: ['East US|0,0,1,2']                        label|column,row,column,row
 *   steps:  on (appear), off (leave), hot, ok, warn, down, dim (this step only),
 *           note (stays), tag (this step only, "text" or "text!ok|bad|warn"),
 *           send ("from>to label", add "!ok|bad|warn" for the colour)
 *
 * A line that would pass behind an unrelated box goes around it. If the traffic
 * really does pass through that box (a firewall), list it in `through`.
 *
 * Keep names under about 20 characters and notes under about 28.
 * `npm run qa -- films` checks fit and overlap for every step in both layouts.
 */
import { I } from './icons';
import type { XApi } from './player';
import type { ExplainerSpec } from './types';

type Tone = 'info' | 'ok' | 'bad' | 'warn';
export interface FilmStep {
  title: string; key?: string; desc: string; status: string; say: string;
  on?: string; off?: string; hot?: string; ok?: string; warn?: string; down?: string; dim?: string;
  note?: Record<string, string>; tag?: Record<string, string>; send?: string[];
}
export interface FilmSpec {
  id: string; lesson: string;
  main: string; sub: string; summary: string;
  nodes: Record<string, string>;
  frames?: string[];
  /** Nodes that lines may pass behind, because the traffic really goes through them. */
  through?: string;
  steps: FilmStep[];
  end: [title: string, sub: string];
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const words = (s = '') => s.split(/\s+/).filter(Boolean);
const toned = (s: string): [string, Tone] => {
  const m = s.match(/^(.*?)\s*!(ok|bad|warn)$/);
  return m ? [m[1], m[2] as Tone] : [s, 'info'];
};
const STATES = ['hot', 'ok', 'warn', 'down', 'dim'] as const;
const FLIGHT = 1600;

const CSS = `
  @S .fl{ position:relative; width:100%; height:100%; }
  @S .fl-wires{ position:absolute; inset:0; width:100%; height:100%; z-index:1; }
  @S .fl-w{ fill:none; stroke:var(--x-line); stroke-width:4; stroke-linejoin:round; vector-effect:non-scaling-stroke; opacity:0; transition:opacity .3s; }
  @S .fl-w.fl-used{ opacity:.9; }
  @S .fl-w.fl-live{ opacity:1; stroke:var(--x-a1); stroke-dasharray:12 14; animation:xv-dash 1.1s linear infinite; }
  @S .fl-w.fl-live.fl-t-ok{ stroke:var(--x-ok); } @S .fl-w.fl-live.fl-t-bad{ stroke:var(--x-bad); } @S .fl-w.fl-live.fl-t-warn{ stroke:var(--x-warn); }
  @S .fl-frame{ position:absolute; z-index:0; border:2px dashed rgb(58 160 255 / .38); border-radius:30px; background:rgb(58 160 255 / .04); }
  @S .fl-frame b{ position:absolute; top:-17px; left:28px; padding:2px 14px; border-radius:9px; background:var(--x-bg); color:var(--x-a1); font-family:var(--x-mono); font-size:21px; font-weight:700; white-space:nowrap; }
  @S .fl-n{ position:absolute; z-index:3; transform:translate(-50%,-50%) scale(.86); opacity:0; transition:opacity .3s, transform .36s cubic-bezier(.22,1.4,.36,1); }
  @S .fl-n.fl-in{ opacity:1; transform:translate(-50%,-50%); }
  @S .fl-n.fl-in.fl-dim{ opacity:.32; }
  @S .fl-c{ position:relative; display:flex; align-items:center; gap:16px; padding:18px 18px; border-radius:22px; border:2px solid var(--x-line); background:linear-gradient(180deg,var(--x-panel),var(--x-panel-2)); box-shadow:0 14px 40px rgb(0 0 0 / .4); transition:border-color .3s, box-shadow .3s, filter .3s; }
  @S .fl-i{ width:58px; height:58px; border-radius:16px; flex-shrink:0; display:grid; place-items:center; background:rgb(58 160 255 / .12); color:var(--x-a1); transition:background .3s,color .3s; }
  @S .fl-i svg{ width:34px; height:34px; }
  @S .fl-x{ min-width:0; flex:1; } @S .fl-x b{ display:block; color:#fff; font-size:27px; font-weight:800; line-height:1.15; letter-spacing:-.3px; }
  @S .fl-x small{ display:block; margin-top:5px; color:var(--x-dim); font-size:21px; font-weight:600; line-height:1.2; }
  @S .fl-x small:empty{ display:none; }
  @S .fl-hot .fl-c{ border-color:var(--x-a1); box-shadow:0 0 0 1px var(--x-a1),0 0 44px rgb(58 160 255 / .32); } @S .fl-hot .fl-i{ background:var(--x-a1); color:#0e1420; }
  @S .fl-ok .fl-c{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok),0 0 40px rgb(63 185 80 / .26); } @S .fl-ok .fl-i{ background:rgb(63 185 80 / .2); color:var(--x-ok); }
  @S .fl-warn .fl-c{ border-color:var(--x-warn); box-shadow:0 0 0 1px var(--x-warn),0 0 40px rgb(240 166 74 / .24); } @S .fl-warn .fl-i{ background:rgb(240 166 74 / .2); color:var(--x-warn); }
  @S .fl-down .fl-c{ border-color:var(--x-bad); filter:saturate(.55); } @S .fl-down .fl-i{ background:rgb(244 74 106 / .2); color:var(--x-bad); }
  @S .fl-tag{ position:absolute; z-index:2; top:-19px; right:14px; padding:4px 13px; border-radius:100px; background:var(--x-a1); color:#0e1420; font-size:19px; font-weight:800; white-space:nowrap; opacity:0; transform:scale(.7); transition:opacity .25s,transform .3s cubic-bezier(.22,1.5,.36,1); }
  @S .fl-tag.fl-in{ opacity:1; transform:none; } @S .fl-tag.fl-t-ok{ background:var(--x-ok); } @S .fl-tag.fl-t-bad{ background:var(--x-bad); } @S .fl-tag.fl-t-warn{ background:var(--x-warn); }
  @S .fl-fly{ position:absolute; z-index:6; left:var(--x4); top:var(--y4); transform:translate(-50%,-50%); padding:7px 15px; border-radius:100px; background:var(--x-a1); color:#0e1420; font-family:var(--x-mono); font-size:20px; font-weight:800; white-space:nowrap; box-shadow:0 0 30px rgb(58 160 255 / .6); opacity:0; animation:fl-fly ${FLIGHT}ms linear both; }
  @S .fl-fly.fl-t-ok{ background:var(--x-ok); box-shadow:0 0 30px rgb(63 185 80 / .6); } @S .fl-fly.fl-t-bad{ background:var(--x-bad); box-shadow:0 0 30px rgb(244 74 106 / .6); } @S .fl-fly.fl-t-warn{ background:var(--x-warn); box-shadow:0 0 30px rgb(240 166 74 / .6); }
  @keyframes fl-fly{ 0%{ left:var(--x0); top:var(--y0); opacity:0; } 12%{ opacity:1; } 24%{ left:var(--x1); top:var(--y1); } 44%{ left:var(--x2); top:var(--y2); } 64%{ left:var(--x3); top:var(--y3); } 84%{ left:var(--x4); top:var(--y4); opacity:1; } 100%{ left:var(--x4); top:var(--y4); opacity:0; } }
  @L .fl-tall .fl-c{ flex-direction:column; text-align:center; gap:12px; padding:22px 14px; } @L .fl-tall .fl-i{ width:74px; height:74px; border-radius:20px; } @L .fl-tall .fl-i svg{ width:44px; height:44px; }
  @L .fl-tall .fl-x{ width:100%; } @L .fl-tall .fl-x b{ font-size:31px; } @L .fl-tall .fl-x small{ font-size:23px; } @L .fl-tall .fl-tag{ font-size:22px; } @L .fl-tall .fl-fly{ font-size:23px; }
  @media (prefers-reduced-motion:reduce){ @S .fl-w.fl-live{ animation:none; } @S .fl-fly{ display:none; } }
  @P .fl-c{ flex-direction:column; text-align:center; gap:10px; padding:18px 12px; }
  @P .fl-x{ width:100%; } @P .fl-i{ width:70px; height:70px; } @P .fl-i svg{ width:42px; height:42px; } @P .fl-x b{ font-size:31px; } @P .fl-x small{ font-size:25px; } @P .fl-frame b{ font-size:24px; top:-20px; } @P .fl-tag{ font-size:21px; right:8px; } @P .fl-fly{ font-size:23px; }
`;

export function film(f: FilmSpec): ExplainerSpec & { through: string[] } {
  const nodes = Object.entries(f.nodes).map(([key, v]) => {
    const [icon, name, note, at] = v.split('|');
    const [c, r] = at.split(',').map(Number);
    if (!(icon in I)) throw new Error(`film ${f.id}: no icon "${icon}"`);
    return { key, icon: icon as keyof typeof I, name, note, c, r };
  });
  const byKey = new Map(nodes.map((n) => [n.key, n]));
  const need = (k: string) => { const n = byKey.get(k); if (!n) throw new Error(`film ${f.id}: no node "${k}"`); return n; };
  const cols = Math.max(...nodes.map((n) => n.c)) + 1;
  const rows = Math.max(...nodes.map((n) => n.r)) + 1;
  const px = (c: number) => +(((c + 0.5) / cols) * 100).toFixed(2);
  const py = (r: number) => +(((r + 0.5) / rows) * 100).toFixed(2);

  type P = [c: number, r: number];
  const open = new Set(words(f.through).map((k) => need(k).key));
  /** Straight if nothing is in the way, else through the gaps between the boxes. */
  const route = (a: (typeof nodes)[number], b: (typeof nodes)[number], stage: Set<string>): P[] => {
    const dx = b.c - a.c, dy = b.r - a.r;
    const blocked = nodes.some((n) => {
      if (n === a || n === b || !stage.has(n.key) || open.has(n.key)) return false;
      // Does the line cross this box (about .45 of a cell to each side)?
      for (let t = 0.02; t < 1; t += 0.02) if (Math.abs(a.c + dx * t - n.c) < 0.45 && Math.abs(a.r + dy * t - n.r) < 0.42) return true;
      return false;
    });
    const A: P = [a.c, a.r], B: P = [b.c, b.r];
    if (!blocked) return [A, B];
    const side = (v: number, max: number) => (v + 0.5 < max ? v + 0.5 : v - 0.5);
    if (!dx) { const g = side(a.c, cols - 0.5); return [A, [g, a.r], [g, b.r], B]; }
    if (!dy) { const g = side(a.r, rows - 0.5); return [A, [a.c, g], [b.c, g], B]; }
    const gc = a.c + Math.sign(dx) * 0.5, gr = b.r - Math.sign(dy) * 0.5;
    return [A, [gc, a.r], [gc, gr], [b.c, gr], B];
  };
  /** Five points for the flight, keeping every corner. */
  const five = (pts: P[]) => {
    const q = [...pts];
    while (q.length < 5) {
      let at = 0, best = -1;
      for (let i = 0; i < q.length - 1; i++) { const d = Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]); if (d > best) { best = d; at = i; } }
      q.splice(at + 1, 0, [(q[at][0] + q[at + 1][0]) / 2, (q[at][1] + q[at + 1][1]) / 2]);
    }
    return q;
  };
  const draw = (pts: P[]) => 'M' + pts.map(([c, r]) => `${px(c)} ${py(r)}`).join('L');

  // Work out each step's complete picture once.
  const wires = new Map<string, [string, string]>();
  const seen = new Set<string>();
  const used = new Set<string>();
  const notes: Record<string, string> = Object.fromEntries(nodes.map((n) => [n.key, n.note]));
  const states = f.steps.map((s) => {
    words(s.on).forEach((k) => seen.add(need(k).key));
    words(s.off).forEach((k) => seen.delete(need(k).key));
    for (const [k, v] of Object.entries(s.note ?? {})) notes[need(k).key] = v;
    const cls: Record<string, string> = {};
    for (const st of STATES) words(s[st]).forEach((k) => { cls[need(k).key] = st; });
    const send = (s.send ?? []).map((line) => {
      const [body, tone] = toned(line);
      const [, a, b, label] = body.match(/^(\w+)>(\w+)\s*(.*)$/) ?? [];
      if (!a) throw new Error(`film ${f.id}: bad send "${line}"`);
      [a, b].forEach((k) => { need(k); if (!seen.has(k)) throw new Error(`film ${f.id}, "${s.title}": "${k}" isn't on stage`); });
      const id = [a, b].sort().join('-');
      if (!wires.has(id)) wires.set(id, [a, b]);
      return { id, a: need(a), b: need(b), label, tone, pts: route(need(a), need(b), seen) };
    });
    const usedNow = [...used].filter((id) => id.split('-').every((k) => seen.has(k)));
    const usedPath = Object.fromEntries(usedNow.map((id) => { const [a, b] = wires.get(id)!; return [id, draw(route(need(a), need(b), seen))]; }));
    send.forEach((x) => used.add(x.id));
    const tags = Object.fromEntries(Object.entries(s.tag ?? {}).map(([k, v]) => [need(k).key, toned(v)]));
    return { seen: new Set(seen), notes: { ...notes }, cls, send, used: usedPath, tags };
  });

  // Up to three rows leave room for bigger, stacked boxes on the wide layout.
  const html = `<div class="fl${rows <= 3 ? ' fl-tall' : ''}">
    ${(f.frames ?? []).map((v) => {
      const [label, at] = v.split('|');
      const [c0, r0, c1, r1] = at.split(',').map(Number);
      const l = (c0 / cols) * 100 + 0.6, t = (r0 / rows) * 100 + 2.6, w = ((c1 - c0 + 1) / cols) * 100 - 1.2, h = ((r1 - r0 + 1) / rows) * 100 - 3.6;
      return `<div class="fl-frame" style="left:${l}%;top:${t}%;width:${w}%;height:${h}%"><b>${esc(label)}</b></div>`;
    }).join('')}
    <svg class="fl-wires" viewBox="0 0 100 100" preserveAspectRatio="none">${[...wires].map(([id, [a, b]]) => `<path class="fl-w" data-w="${id}" d="${draw([[need(a).c, need(a).r], [need(b).c, need(b).r]])}"/>`).join('')}</svg>
    ${nodes.map((n) => `<div class="fl-n" data-n="${n.key}" style="left:${px(n.c)}%;top:${py(n.r)}%;width:${(cols === 1 ? 62 : cols === 2 ? 40 : 93 / cols - 3).toFixed(1)}%"><div class="fl-c"><span class="fl-i">${I[n.icon]}</span><span class="fl-x"><b>${esc(n.name)}</b><small>${esc(n.note)}</small></span><span class="fl-tag"></span></div></div>`).join('')}
  </div>`;

  const run = (i: number) => (m: XApi) => {
    const s = states[i], was = states[i - 1];
    const root = m.q('.fl')!;
    root.querySelectorAll('.fl-fly').forEach((e) => e.remove());
    let fresh = 0;
    for (const n of nodes) {
      const el = m.q(`[data-n="${n.key}"]`)!;
      const isIn = s.seen.has(n.key);
      STATES.forEach((st) => el.classList.toggle(`fl-${st}`, s.cls[n.key] === st));
      el.querySelector('small')!.textContent = s.notes[n.key];
      const [text, tone] = s.tags[n.key] ?? ['', 'info'];
      const tag = el.querySelector('.fl-tag')!;
      tag.className = `fl-tag fl-t-${tone}${text ? ' fl-in' : ''}`;
      if (text) tag.textContent = text;
      if (isIn && !was?.seen.has(n.key) && !m.instant) {
        const at = fresh++;
        m.after(at * 170, () => { el.classList.add('fl-in'); m.sfx.blip(at); });
      } else el.classList.toggle('fl-in', isIn);
    }
    m.qa('.fl-w').forEach((w) => {
      const live = s.send.find((x) => x.id === w.dataset.w);
      const old = s.used[w.dataset.w!];
      w.setAttribute('class', `fl-w${live ? ` fl-live fl-t-${live.tone}` : old ? ' fl-used' : ''}`);
      // Dashes run the way the message travels.
      if (live || old) w.setAttribute('d', live ? draw(live.pts) : old);
    });
    if (m.instant) return;
    const failed = Object.entries(s.cls).filter(([, c]) => c === 'down').map(([k]) => k);
    failed.filter((k) => was?.cls[k] !== 'down').forEach((k) => m.after(420, () => { m.shake(`[data-n="${k}"] .fl-c`); m.sfx.error(); }));
    const gap = FLIGHT - 250;
    const cycle = (sound: boolean) => s.send.forEach((x, j) => m.after(j * gap, () => {
      if (!x.label) return;
      const e = document.createElement('span');
      e.className = `fl-fly fl-t-${x.tone}`;
      e.textContent = x.label;
      e.style.cssText = five(x.pts).map(([c, r], k) => `--x${k}:${px(c)}%;--y${k}:${py(r)}%`).join(';');
      e.addEventListener('animationend', () => e.remove());
      root.appendChild(e);
      if (sound) x.tone === 'bad' ? m.after(FLIGHT * 0.8, () => m.sfx.error()) : x.tone === 'ok' ? m.after(FLIGHT * 0.8, () => m.sfx.lock()) : m.sfx.data(j);
    }));
    if (s.send.length) {
      m.after(fresh * 170 + 350, () => { cycle(true); m.every(s.send.length * gap + 900, () => cycle(false)); });
    } else if (!fresh) m.sfx.pop();
  };

  return {
    id: f.id, lesson: f.lesson, title: { main: f.main, sub: f.sub }, summary: f.summary, html, css: CSS,
    stages: f.steps.map(({ title, key, desc, status, say }, i) => ({ title, key, desc, status, say, run: run(i) })),
    end: { title: f.end[0], sub: f.end[1] }, through: words(f.through),
  };
}
