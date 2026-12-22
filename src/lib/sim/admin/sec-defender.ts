/**
 * SC-500: Microsoft Defender for Cloud plans in the simulated Cloud Shell
 * (EDUCATION ONLY). Shared by every SC-500 area, so labs in identity, data,
 * compute and posture can all turn plans on and read the result.
 *
 *   az security pricing create -n <plan> --tier standard|free [--subplan P1|P2|DefenderForStorageV2] [--extensions name=X isEnabled=True]
 *   az security pricing show -n <plan>
 *   az security pricing list
 *
 * Plan names and sub-plans follow Microsoft.Security/pricings on Microsoft Learn.
 * Events: sec.pricing { name, tier, subplan, extensions }.
 * Other SC-500 modules read the state with `planOn(w, 'KeyVaults')`.
 */
import { SimError, adm, lc, many, one, out, req, run, SUB_ID, type AdminOut, type Cmd, type Parsed, type World } from './kit';

interface Plan { label: string; subplans?: string[]; dflt?: string }
/** Every plan the simulator knows, keyed by its API name. */
export const PLANS: Record<string, Plan> = {
  CloudPosture: { label: 'Defender CSPM' },
  VirtualMachines: { label: 'Defender for Servers', subplans: ['P1', 'P2'], dflt: 'P2' },
  AppServices: { label: 'Defender for App Service' },
  StorageAccounts: { label: 'Defender for Storage', subplans: ['DefenderForStorageV2', 'PerTransaction'], dflt: 'DefenderForStorageV2' },
  SqlServers: { label: 'Defender for Azure SQL Databases' },
  SqlServerVirtualMachines: { label: 'Defender for SQL servers on machines' },
  OpenSourceRelationalDatabases: { label: 'Defender for open-source relational databases' },
  CosmosDbs: { label: 'Defender for Azure Cosmos DB' },
  KeyVaults: { label: 'Defender for Key Vault' },
  Arm: { label: 'Defender for Resource Manager' },
  Containers: { label: 'Defender for Containers' },
  Api: { label: 'Defender for APIs', subplans: ['P1', 'P2', 'P3', 'P4', 'P5'], dflt: 'P1' },
  AI: { label: 'Defender for AI services' },
};

interface PlanState { tier: 'Free' | 'Standard'; subplan?: string; extensions: Record<string, boolean>; since?: string }
const state = (w: World): Record<string, PlanState> => (adm(w).secPricing ??= {});
const planName = (n?: string) => Object.keys(PLANS).find((k) => lc(k) === lc(n));

/** True when the plan is on (Standard tier). Use from any SC-500 module. */
export function planOn(w: World, plan: string): boolean {
  return state(w)[plan]?.tier === 'Standard';
}
/** The sub-plan in force, when the plan is on. */
export const subplanOf = (w: World, plan: string) => (planOn(w, plan) ? state(w)[plan]?.subplan : undefined);

function view(name: string, s: PlanState | undefined) {
  const tier = s?.tier ?? 'Free';
  return {
    id: `/subscriptions/${SUB_ID}/providers/Microsoft.Security/pricings/${name}`,
    name,
    pricingTier: tier,
    subPlan: tier === 'Standard' ? (s?.subplan ?? null) : null,
    extensions: Object.entries(s?.extensions ?? {}).map(([n, on]) => ({ name: n, isEnabled: on ? 'True' : 'False' })),
    enablementTime: tier === 'Standard' ? s?.since ?? null : null,
    freeTrialRemainingTime: tier === 'Standard' ? 'P30D' : 'PT0S',
    type: 'Microsoft.Security/pricings',
  };
}

/** `--extensions name=X isEnabled=True [name=Y isEnabled=False]` */
function readExtensions(p: Parsed): Record<string, boolean> {
  const toks = many(p, '--extensions').flatMap((t) => t.split(/\s+/)).filter(Boolean);
  const outx: Record<string, boolean> = {};
  let cur: string | null = null;
  for (const t of toks) {
    const [k, v] = t.split('=');
    if (lc(k) === 'name') cur = v;
    else if (lc(k) === 'isenabled' && cur) { outx[cur] = !/^(false|0|no)$/i.test(v ?? 'true'); cur = null; }
  }
  if (cur) outx[cur] = true;
  return outx;
}

const T: Record<string, Cmd | ((p: Parsed, w: World) => AdminOut)> = {
  'security pricing create': (p, w) => {
    req(p, [['--name', '-n'], ['--tier', '']]);
    const name = planName(one(p, '--name'));
    if (!name) throw new SimError(`Unknown pricing name '${one(p, '--name')}'. Valid names: ${Object.keys(PLANS).join(', ')}.`, 'InvalidPricingName');
    const tierIn = lc(one(p, '--tier'));
    if (tierIn !== 'standard' && tierIn !== 'free') throw new SimError(`--tier must be 'standard' or 'free'.`, 'InvalidArgumentValue');
    const plan = PLANS[name];
    const s = state(w);
    if (tierIn === 'free') {
      s[name] = { tier: 'Free', extensions: {} };
      w.emit('sec.pricing', { name, tier: 'Free' });
      return out(p, view(name, s[name]));
    }
    let subplan = one(p, '--subplan');
    if (subplan) {
      const match = plan.subplans?.find((x) => lc(x) === lc(subplan));
      if (!match) throw new SimError(plan.subplans ? `Sub-plan '${subplan}' isn't valid for ${name}. Use one of: ${plan.subplans.join(', ')}.` : `${name} has no sub-plans.`, 'InvalidSubPlan');
      subplan = match;
    } else subplan = plan.dflt;
    const extensions = { ...(s[name]?.extensions ?? {}), ...readExtensions(p) };
    // Microsoft.Security/pricings: these Defender for Servers extensions exist on Plan 2 only.
    if (name === 'VirtualMachines' && subplan === 'P1') {
      const p2only = ['FileIntegrityMonitoring', 'AgentlessVmScanning'].filter((x) => extensions[x]);
      if (p2only.length) throw new SimError(`${p2only.join(' and ')} ${p2only.length > 1 ? 'are' : 'is'} available on Defender for Servers Plan 2 only. Use --subplan P2, or turn the extension off.`, 'ExtensionNotSupportedForSubPlan');
    }
    s[name] = { tier: 'Standard', subplan, extensions, since: new Date().toISOString().slice(0, 19) + 'Z' };
    w.emit('sec.pricing', { name, tier: 'Standard', subplan, extensions });
    return out(p, view(name, s[name]));
  },
  'security pricing show': (p, w) => {
    req(p, [['--name', '-n']]);
    const name = planName(one(p, '--name'));
    if (!name) throw new SimError(`Unknown pricing name '${one(p, '--name')}'.`, 'InvalidPricingName');
    w.emit('sec.pricing.show', { name });
    return out(p, view(name, state(w)[name]));
  },
  'security pricing list': (p, w) => {
    const rows = Object.keys(PLANS).map((n) => view(n, state(w)[n]));
    w.emit('sec.pricing.list', {});
    return out(p, { value: rows }, rows.map((r) => ({ Name: r.name, PricingTier: r.pricingTier, SubPlan: r.subPlan ?? '', Plan: PLANS[r.name].label })), ['Name', 'PricingTier', 'SubPlan', 'Plan']);
  },
};

export function az(tokens: string[], w: World): AdminOut | null {
  if (lc(tokens[0]) !== 'security') return null;
  const r = run(T, tokens, w);
  // Same refusal event as the other SC-500 modules, so a lab can check the learner saw it.
  if (r?.error) w.emit('sec.refused', { area: 'defender', code: /^\((\w+)\)/.exec(r.error)?.[1] ?? 'Error', line: `az ${tokens.join(' ')}` });
  return r;
}
export function shell(_tokens: string[], _w: World): AdminOut | null { return null; }
export const COMPLETIONS: string[] = Object.keys(T).map((k) => `az ${k}`);
