/** Lab checks look at the final state only, so the portal and Cloud Shell both pass. */
import type { Engine } from './engine';
import { eq } from './engine';
import type { CheckDef, LabDef } from './schema';
import type { Props } from './store';

const match = (want: Props | undefined, have: Props) => Object.entries(want ?? {}).every(([k, v]) => have[k] === v);

export function passes(e: Engine, c: CheckDef): boolean {
  if ('test' in c) {
    return e.list(c.resource).some((r) => {
      if (c.name && !eq(r.name, c.name)) return false;
      try { const out = e.runTest({ handler: c.test }, r, c.params); return match(c.expect, { ok: out.ok, ...out.data }); } catch { return false; }
    });
  }
  if ('child' in c) return e.list(c.of).some((r) => { const x = eq(r.group, c.in) && e.child(r, c.child); return !!x && match(c.props, x.props); });
  const hit = e.list(c.resource).some((r) => (!c.name || eq(r.name, c.name)) && (!c.group || eq(r.group, c.group)) && match(c.props, r.props) && (!c.state || r.state === c.state) && (!c.lock || e.locksOn(r).some((l) => l.level === c.lock))
    && (!c.role || e.rolesOn(r).some((x) => x.principal === c.role!.who && x.role === c.role!.role)) && Object.entries(c.tags ?? {}).every(([k, v]) => r.tags[k] === v));
  return c.absent ? !hit : hit;
}
export const taskStates = (e: Engine, lab: LabDef) => lab.tasks.map((t) => t.checks.every((c) => passes(e, c)));
