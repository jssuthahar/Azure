/** What the portal's own tests share: every service and lab from the repo, and a fresh environment to run them in. */
import assert from 'node:assert/strict';
import { Engine, type Handler } from '../../src/lib/portal/engine';
import { Shell } from '../../src/lib/portal/cli';
import { emptyState } from '../../src/lib/portal/store';
import { readPortalData } from '../../src/lib/portal/registry.server';
import type { LabDef } from '../../src/lib/portal/schema';
import * as storage from '../../src/lib/portal/handlers/storage';
import * as network from '../../src/lib/portal/handlers/network';
import * as vm from '../../src/lib/portal/handlers/vm';
import * as vault from '../../src/lib/portal/handlers/vault';
import * as app from '../../src/lib/portal/handlers/app';
import * as lb from '../../src/lib/portal/handlers/lb';
import * as functions from '../../src/lib/portal/handlers/functions';
import * as sql from '../../src/lib/portal/handlers/sql';
import * as cosmos from '../../src/lib/portal/handlers/cosmos';
import * as entra from '../../src/lib/portal/handlers/entra';
import * as monitor from '../../src/lib/portal/handlers/monitor';
import * as containers from '../../src/lib/portal/handlers/containers';
import * as dns from '../../src/lib/portal/handlers/dns';
import * as bastion from '../../src/lib/portal/handlers/bastion';
import * as foundry from '../../src/lib/portal/handlers/foundry';
import * as policy from '../../src/lib/portal/handlers/policy';
import * as servicebus from '../../src/lib/portal/handlers/servicebus';

export const { resources, labs } = readPortalData();
export const handlers = new Map<string, Handler>(Object.entries({ storage, network, vm, vault, app, lb, functions, sql, cosmos, entra, monitor, containers, dns, bastion, servicebus, policy, foundry }).flatMap(([p, m]) => Object.entries(m).map(([k, h]) => [`${p}.${k}`, h as Handler] as const)));
export const fresh = () => { const e = new Engine(new Map(resources.map((d) => [d.id, d])), handlers, emptyState()); return { e, sh: new Shell(e) }; };
/** Runs a command that has to work. */
export const ok = (sh: Shell, line: string) => { const r = sh.run(line); assert.equal(r.error, undefined, `${line}\n${r.error}`); return r.out ?? ''; };
/** Builds a lab's start and does every task the documented way. `each` runs before and after a task. */
export function solve(lab: LabDef, each: (x: ReturnType<typeof fresh>, task: number, done: boolean) => void = () => {}) {
  const x = fresh(); for (const c of lab.startState) ok(x.sh, c);
  lab.tasks.forEach((t, i) => {
    if (t.portalOnly || t.cli) each(x, i, false);
    if (t.portalOnly) { const o = t.portalOnly; x.e.addChild(x.e.need(o.resource, o.name), o.item, o.path.slice(0, -1), o.path.at(-1)!, o.props, 'portal'); } else if (t.cli) ok(x.sh, t.cli);
    each(x, i, true);
  });
  return x;
}
