/** Tiny escaping template tag. Every ${value} is escaped unless it came from html`` itself. */
export class Safe { constructor(public s: string) {} toString() { return this.s; } }
const esc = (v: unknown) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const out = (v: unknown): string => (v === null || v === undefined || v === false || v === true ? '' : Array.isArray(v) ? v.map(out).join('') : v instanceof Safe ? v.s : esc(v));
export const html = (t: TemplateStringsArray, ...v: unknown[]) => new Safe(t.reduce((a, s, i) => a + s + (i >= v.length ? '' : typeof v[i] === 'boolean' && s.endsWith('="') ? String(v[i]) : out(v[i])), ''));
/** **bold** in lab text. */
export const md = (s: string) => new Safe(esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'));

/** Our own line icons (not Azure's artwork). */
const P: Record<string, string> = {
  home: 'M4 11l8-7 8 7M6 10v9h12v-9', add: 'M12 5v14M5 12h14', grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  group: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M9 9h6v6H9z', storage: 'M4 5h16v5H4zM4 14h16v5H4zM7.5 7.5h.01M7.5 16.5h.01M11 7.5h6M11 16.5h6',
  cost: 'M12 3a9 9 0 100 18 9 9 0 000-18zM9 15l6-6M9.5 9.5h.01M14.5 14.5h.01', lab: 'M9 4h6M10 4v6l-5 8a1.5 1.5 0 001.3 2h11.4a1.5 1.5 0 001.3-2l-5-8V4M8 15h8',
  shell: 'M4 5h16v14H4zM7.5 9.5L10 12l-2.5 2.5M12.5 15H16', bell: 'M6 16V11a6 6 0 1112 0v5l1.5 2h-15zM10 20.5h4', reset: 'M5 12a7 7 0 107-7c-2.300 0-4.200 1-5.500 2.500M6 3.500v4.500h4.500', search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4.500 4.500',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3', sub: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9', close: 'M6 6l12 12M18 6L6 18', exit: 'M14 4h5v16h-5M11 8l-4 4 4 4M7 12h9', trash: 'M5 7h14M10 4h4M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5',
  vm: 'M4 5h16v11H4zM9 20h6M12 16v4M8 12.500l2.500-3 2 2 3.500-3.500', nsg: 'M12 3l7 3v5.500c0 4.500-3 7.500-7 9.500-4-2-7-5-7-9.500V6zM9 12l2.200 2.200L15 10', network: 'M9.500 4h5v4h-5zM3.500 16h5v4h-5zM15.500 16h5v4h-5zM12 8v4M6 16v-4h12v4', nic: 'M4 7h16v9H4zM8 16v3M12 16v3M16 16v3M8 11.500h3',
  ip: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3.500 12h17M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18', disk: 'M4 7c0-4 16-4 16 0v10c0 4-16 4-16 0zM4 7c0 4 16 4 16 0M4 12c0 4 16 4 16 0',
  user: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4.500 20c0-8 15-8 15 0', people: 'M9 5a3.500 3.500 0 100 7 3.500 3.500 0 000-7zM2.500 19c0-7 13-7 13 0M16 5.500a3 3 0 010 6M17.500 14c2.500.5 4 2 4 5', alert: 'M12 4l9 16H3zM12 10v4.500M12 17h.01', box: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8', bolt: 'M13 3L5 13.500h6L10 21l8-10.500h-6z',
  code: 'M9 7l-5 5 5 5M15 7l5 5-5 5', check: 'M5 12.500l4.500 4.500L19 7.500', pin: 'M12 21s7-6.500 7-11.500a7 7 0 10-14 0C5 14.500 12 21 12 21zM12 7.500a2 2 0 100 4 2 2 0 000-4z', up: 'M6 15l6-6 6 6', open: 'M10 5H5v14h14v-5M13 5h6v6M19 5l-8 8',
};
export const icon = (n: string, cls = '') => new Safe(`<svg class="pp-i ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n] ?? P.grid}"/></svg>`);
