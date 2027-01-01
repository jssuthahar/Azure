/** Special behaviour for key vaults: who may touch secrets, and the access test. */
import { ME, type Engine, type Handler, type Result } from '../engine';
import type { ResourceState } from '../store';

/** Owner and Contributor manage the vault, not what is in it (Learn: key-vault/general/rbac-guide). */
const WRITE = ['Key Vault Administrator', 'Key Vault Secrets Officer'], READ = [...WRITE, 'Key Vault Secrets User'], LIST = [...READ, 'Key Vault Reader'];
const DENIED = { ok: false, title: 'Forbidden', text: 'Caller is not authorized to perform action on resource.', code: 'ForbiddenByRbac' };

export const access: Handler = ({ engine, res, op }) => { if (!engine.hasRole(res, ME, op === 'write' ? WRITE : op === 'read' ? READ : LIST)) return DENIED; };
/** Purge protection can be switched on, never off. */
export const check: Handler = ({ res, params }) => {
  if (res.props.purgeProtection === true && params.purgeProtection !== true) return { ok: false, title: 'Not allowed', text: "Purge protection can't be turned off once it is on.", data: { field: 'purgeProtection' } };
};
export const remove: Handler = ({ res }) => ({ ok: true, title: 'Soft deleted', text: `In Azure, ${res.name} stays recoverable for ${res.props.retentionDays} days and nobody can reuse its name until then. This simulator frees the name at once.` });

/** One read of a secret by one identity. Shared with web apps, which read secrets the same way. */
export function readAs(e: Engine, vault: ResourceState, who: string, name: string): Result {
  const data = { canWrite: e.hasRole(vault, who, WRITE) }, ok = e.hasRole(vault, who, READ);
  if (!ok) return { ...DENIED, data: { ...data, access: 'Deny', why: `${who} has no role here that can read secret values. ${e.hasRole(vault, who, ['Key Vault Reader']) ? 'Key Vault Reader shows names, not values.' : 'Key Vault Secrets User is the smallest one that can.'}` } };
  const s = vault.children.find((c) => c.name === name);
  if (!s) return { ok: false, title: 'Not found', text: `There is no secret named '${name}' in ${vault.name}.`, data: { ...data, access: 'Allow', why: 'The role is right, but the name is not.' } };
  if (!s.props.enabled) return { ok: false, title: 'Disabled', text: `'${name}' is turned off, so its value can't be read.`, data: { ...data, access: 'Allow', why: 'Turn the secret on, or store a new value.' } };
  return { ok: true, title: 'Allowed', text: `${who} can read ${name}.`, data: { ...data, access: 'Allow', why: data.canWrite ? 'The role can also change secrets. To only read, use Key Vault Secrets User.' : 'The role can read secrets and nothing more.' } };
}
export const readSecret: Handler = ({ engine, res, params }) => readAs(engine, res, String(params.who), String(params.secret ?? '').trim());
