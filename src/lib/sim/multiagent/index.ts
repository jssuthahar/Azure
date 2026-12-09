/**
 * AI-500 multi-agent commands for the simulated Cloud Shell. cli.ts asks
 * these modules first; each returns null for anything it doesn't handle.
 */
import type { World } from '../world';
import type { AdminOut } from '../admin/kit';
import * as arch from './arch';
import * as build from './build';
import * as tools from './tools';
import * as evaluate from './evaluate';
import * as secure from './secure';

const AREAS = [arch, build, tools, evaluate, secure];
export function az(tokens: string[], w: World): AdminOut | null {
  for (const a of AREAS) { const r = a.az(tokens, w); if (r) return r; }
  return null;
}
export function shell(tokens: string[], w: World): AdminOut | null {
  for (const a of AREAS) { const r = a.shell(tokens, w); if (r) return r; }
  return null;
}
export const COMPLETIONS = AREAS.flatMap((a) => a.COMPLETIONS);
