/**
 * --query for the practice Cloud Shell: the parts of JMESPath that Azure's own examples use.
 * Names, dots, [0], [], [*], filters [?a=='b'], lists [a, b], objects {Name:a}, pipes, && || !, and a few functions.
 * Anything else says so. Language: https://learn.microsoft.com/cli/azure/query-azure-cli
 */
import { PortalError } from './engine';

type J = unknown;
type Fn = (v: J) => J;
interface Tok { t: string; v: string }
const bad = (q: string, why = '') => new PortalError(`argument --query: '${q}' isn't understood here.${why ? ` ${why}` : ''} Try something like "[].name" or "[?location=='centralindia'].{Name:name}".`);
const truthy = (v: J) => !(v === null || v === undefined || v === false || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && v && !Array.isArray(v) && !Object.keys(v).length));
const same = (a: J, b: J) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const get = (v: J, k: string): J => (v && typeof v === 'object' && !Array.isArray(v) && Object.hasOwn(v, k) ? (v as Record<string, J>)[k] : null);

function lex(q: string): Tok[] {
  const out: Tok[] = []; let s = q;
  while (s) {
    const m = /^(\s+)|^([A-Za-z_][\w]*)|^"([^"]*)"|^'([^']*)'|^`([^`]*)`|^(-?\d+)|^(\[\?|\[\]|&&|\|\||==|!=|<=|>=|[.[\]{}()|,:*<>!@&])/.exec(s);
    if (!m) throw bad(q);
    if (m[2] !== undefined) out.push({ t: 'id', v: m[2] }); else if (m[3] !== undefined) out.push({ t: 'id', v: m[3] });
    else if (m[4] !== undefined) out.push({ t: 'str', v: m[4] }); else if (m[5] !== undefined) out.push({ t: 'lit', v: m[5] });
    else if (m[6] !== undefined) out.push({ t: 'num', v: m[6] }); else if (m[7]) out.push({ t: m[7], v: m[7] });
    s = s.slice(m[0].length);
  }
  return out;
}

export function query(value: J, q: string): J {
  const toks = lex(q); let i = 0;
  const at = (t: string) => toks[i]?.t === t, take = (t: string) => { if (!at(t)) throw bad(q); return toks[i++].v; }, eat = (t: string) => (at(t) ? (i++, true) : false);
  /** What follows a list applies to each item, and empty answers are left out. */
  const each = (list: Fn, rest: Fn): Fn => (v) => { const l = list(v); return Array.isArray(l) ? l.map(rest).filter((x) => x !== null && x !== undefined) : null; };
  const pipe = (): Fn => { let f = or(); while (eat('|')) { const a = f, b = or(); f = (v) => b(a(v)); } return f; };
  const or = (): Fn => { let f = and(); while (eat('||')) { const a = f, b = and(); f = (v) => { const x = a(v); return truthy(x) ? x : b(v); }; } return f; };
  const and = (): Fn => { let f = compare(); while (eat('&&')) { const a = f, b = compare(); f = (v) => { const x = a(v); return truthy(x) ? b(v) : x; }; } return f; };
  const compare = (): Fn => {
    const a = unary(), op = ['==', '!=', '<', '<=', '>', '>='].find(at); if (!op) return a;
    i++; const b = unary();
    return (v) => { const x = a(v), y = b(v); if (op === '==') return same(x, y); if (op === '!=') return !same(x, y); if (typeof x !== 'number' || typeof y !== 'number') return null; return op === '<' ? x < y : op === '<=' ? x <= y : op === '>' ? x > y : x >= y; };
  };
  const unary = (): Fn => { if (eat('!')) { const f = unary(); return (v) => !truthy(f(v)); } return tail(primary()); };
  const primary = (): Fn => {
    if (at('str')) { const s = take('str'); return () => s; }
    if (at('lit')) { const s = take('lit'); let x: J; try { x = JSON.parse(s); } catch { x = s; } return () => x; }
    if (eat('@')) return (v) => v;
    if (eat('(')) { const f = pipe(); take(')'); return f; }
    if (at('[') || at('[]') || at('[?') || at('{')) return (v) => v;
    const name = take('id');
    if (eat('(')) return call(name);
    return (v) => get(v, name);
  };
  const call = (name: string): Fn => {
    const args: Fn[] = []; let by = false;
    while (!at(')')) { if (eat('&')) by = true; args.push(or()); if (!eat(',')) break; }
    take(')');
    const [a, b] = args, list = (v: J) => (Array.isArray(v) ? v : []);
    if (!by && name === 'length' && args.length === 1) return (v) => { const x = a(v); return Array.isArray(x) || typeof x === 'string' ? x.length : x && typeof x === 'object' ? Object.keys(x).length : 0; };
    if (!by && name === 'contains' && b) return (v) => { const x = a(v), y = b(v); return Array.isArray(x) ? x.some((z) => same(z, y)) : typeof x === 'string' && x.includes(String(y)); };
    if (!by && (name === 'starts_with' || name === 'ends_with') && b) return (v) => { const x = String(a(v) ?? ''), y = String(b(v)); return name === 'starts_with' ? x.startsWith(y) : x.endsWith(y); };
    if (!by && name === 'sort' && args.length === 1) return (v) => [...list(a(v))].sort();
    if (!by && name === 'join' && b) return (v) => list(b(v)).join(String(a(v)));
    if (by && name === 'sort_by' && b) return (v) => [...list(a(v))].sort((x, y) => { const p = b(x) as string, r = b(y) as string; return p < r ? -1 : p > r ? 1 : 0; });
    throw bad(q, `The function ${name}() isn't in this simulator.`);
  };
  const tail = (f: Fn): Fn => {
    for (;;) {
      const prev = f;
      if (eat('[]')) return each((v) => { const l = prev(v); return Array.isArray(l) ? l.flat() : null; }, tail((v) => v));
      if (eat('[?')) { const test = or(); take(']'); return each((v) => { const l = prev(v); return Array.isArray(l) ? l.filter((x) => truthy(test(x))) : null; }, tail((v) => v)); }
      if (at('[') && toks[i + 1]?.t === '*' && toks[i + 2]?.t === ']') { i += 3; return each(prev, tail((v) => v)); }
      if (at('[') && toks[i + 1]?.t === 'num' && toks[i + 2]?.t === ']') { const n = Number(toks[i + 1].v); i += 3; f = (v) => { const l = prev(v); return Array.isArray(l) ? l.at(n) ?? null : null; }; continue; }
      if (at('[') || at('{')) { const pick = many(); f = (v) => pick(prev(v)); continue; }
      if (eat('.')) { if (at('[') || at('{')) { const pick = many(); f = (v) => pick(prev(v)); continue; } const k = take('id'); if (eat('(')) { const c = call(k); f = (v) => c(prev(v)); } else f = (v) => get(prev(v), k); continue; }
      return f;
    }
  };
  const many = (): Fn => {
    if (eat('{')) { const l: [string, Fn][] = []; do { const k = take('id'); take(':'); l.push([k, or()]); } while (eat(',')); take('}'); return (v) => (v === null || v === undefined ? null : Object.fromEntries(l.map(([k, f]) => [k, f(v) ?? null]))); }
    take('['); const l: Fn[] = []; do l.push(or()); while (eat(',')); take(']'); return (v) => (v === null || v === undefined ? null : l.map((f) => f(v) ?? null));
  };
  const f = pipe(); if (i < toks.length) throw bad(q);
  return f(value) ?? null;
}
