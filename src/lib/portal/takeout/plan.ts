/**
 * "Take it to real Azure": turns one resource group of the simulator into Bicep and two scripts a learner runs
 * in their own subscription. Everything comes from the shared state. Nothing here talks to Azure.
 */
import { allFields, eq, type Engine } from '../engine';
import type { ChildDef, FieldDef } from '../schema';
import type { ChildState, Props, ResourceState } from '../store';
import { Raw, bicepBlocks, ownedBy, q, show } from '../bicep';
import { RULES, userParam, type Ctx, type WarningKind } from './rules';
import deploySh from './deploy.sh?raw';
import cleanupSh from './cleanup.sh?raw';

export const TAG = 'msdevbuild-practice', CALCULATOR = 'https://azure.microsoft.com/pricing/calculator/', BUDGETS = 'https://learn.microsoft.com/azure/cost-management-billing/costs/tutorial-acm-create-budgets';
export const KINDS: Record<WarningKind, string> = { cost: 'Cost', public: 'Public access', ports: 'Open ports', names: 'Names', changed: 'Different in Azure' };
export interface Plan {
  e: Engine; group: ResourceState; /** The name the group gets in Azure. */ target: string; folder: string;
  items: { r: ResourceState; /** Described inside this resource. */ partOf?: string }[];
  left: { what: string; why: string }[]; warnings: { kind: WarningKind; text: string }[]; tests: { run: string; expect: string }[];
  need: Ctx['need']; /** Sample price a month, in USD, with everything running. */ usd: number;
  keepItem: (r: ResourceState, c: ChildState) => boolean; keep: Set<ResourceState>;
}
/** "Public IP address" in the middle of a sentence: public IP address. */
const small = (s: string) => s.replace(/\b[A-Z][a-z]+/g, (w) => w.toLowerCase());
const safeName = (s: string) => s.replace(/[^A-Za-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'design';

/** What can go, what can't and why, and what to think about first. */
export function makePlan(e: Engine, group: ResourceState): Plan {
  const all = e.inGroup(group.name), left: Plan['left'] = [], warnings: Plan['warnings'] = [], tests: Plan['tests'] = [], need: Ctx['need'] = { key: false, address: false, users: [] };
  const leave = (what: string, why: string) => left.push({ what, why }), label = (r: ResourceState) => `${r.name} (${small(e.def(r.def).name)})`;
  const keep = new Set(all), owned = ownedBy(e, all), rule = (r: ResourceState) => RULES[e.def(r.def).takeout?.rule ?? ''];
  const out = (r: ResourceState, why: string) => { keep.delete(r); leave(label(r), why); };
  for (const r of all) { const why = !e.def(r.def).takeout ? "This service can't be exported yet." : rule(r)?.skip?.(e, r); if (why) out(r, why); }
  /** Links of one resource or item: the field, what it points to, and whether that goes too. */
  const links = (fields: FieldDef[], p: Props) => fields.filter((f) => f.type === 'reference' && f.arm && !f.armOwned && p[f.id]).map((f) => { const to = e.target(f, fields, p, group.name); return { f, to, name: to?.name ?? String(p[f.id]), ok: !!to && keep.has(to), must: !!(f.required || f.system) }; });
  // Leaving one out can take away what another one needs, so repeat until nothing changes.
  for (let before = -1; before !== keep.size;) {
    before = keep.size;
    for (const r of [...keep]) {
      const owner = owned.get(r), gone = links(allFields(e.def(r.def)), r.props).find((l) => l.must && !l.ok);
      if (owner && !keep.has(owner)) out(r, `It belongs to ${owner.name}, which isn't exported.`);
      else if (gone) out(r, `It needs ${gone.name}, which isn't exported${gone.to && !eq(gone.to.group, group.name) ? ` because it is in the resource group ${gone.to.group}` : ''}.`);
    }
  }
  const why = (l: ReturnType<typeof links>[number]) => (l.to && !eq(l.to.group, group.name) ? `${l.name} is in the resource group ${l.to.group}. One export covers one group.` : `${l.name} isn't exported.`);
  const dropped = new Set<ChildState>();
  for (const r of keep) {
    const d = e.def(r.def);
    for (const l of links(allFields(d), r.props)) if (!l.ok) leave(`The link from ${r.name} to ${l.name}`, why(l));
    const walk = (list: ChildState[], defs: ChildDef[], top: boolean) => defs.forEach((c) => {
      const mine = list.filter((x) => x.def === c.id); if (!mine.length) return;
      if (!top || !(c.arm || c.armResource)) { leave(`${mine.length} ${small(mine.length === 1 ? c.name : c.plural)} in ${r.name}: ${mine.slice(0, 5).map((x) => x.name).join(', ')}${mine.length > 5 ? ' and more' : ''}`, 'The export makes the place, not what you put in it. Add your own after you deploy.'); return; }
      for (const x of mine) { for (const l of links(c.fields, x.props)) if (!l.ok) { if (l.must) { dropped.add(x); leave(`${c.name} ${x.name} of ${r.name}`, why(l)); } else leave(`The link from ${x.name} to ${l.name}`, why(l)); } walk(x.children, c.children, false); }
    });
    walk(r.children, d.children, true);
  }
  for (const r of [group, ...keep]) {
    if (r.locks.length) leave(`Lock ${r.locks.map((l) => l.name).join(', ')} on ${r.name}`, 'A lock would stop the clean-up script.');
    if (r.roles.length) leave(`Role assignments on ${r.name}`, 'They name practice people who don\'t exist in your Azure.');
  }
  for (const r of keep) if (!owned.has(r)) rule(r)?.review?.({ e, r, leave, need, warn: (kind, text) => warnings.push({ kind, text }), test: (run, expect) => tests.push({ run, expect }), exported: (x) => keep.has(x) });
  const regions = [...new Set([...keep].map((r) => r.location).filter((l) => l !== group.location))];
  if (regions.length) warnings.push({ kind: 'changed', text: `Some resources stay in their own region: ${regions.join(', ')}. Changing the location in main.bicepparam doesn't move them.` });
  const order = Object.keys(KINDS); warnings.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  return {
    e, group, left, warnings, tests, need, keep, target: `practice-${group.name}`.slice(0, 90).replace(/\.+$/, ''), folder: `practice-${safeName(group.name)}`,
    items: all.filter((r) => keep.has(r)).map((r) => ({ r, partOf: owned.get(r)?.name })), keepItem: (_, c) => !dropped.has(c),
    usd: [...keep].reduce((s, r) => s + e.cost({ ...r, state: e.def(r.def).states?.initial ?? r.state }), 0),
  };
}

const withTag = (t: Record<string, string>) => ({ ...Object.fromEntries(Object.entries(t).filter(([k]) => k.toLowerCase() !== 'createdby')), createdBy: TAG });
const HEAD = '// Made by the MSDEVBUILD practice portal from your own design. Independent, not made or endorsed by Microsoft.';

/** The files of the download, by name. `address` is the one address that may use SSH or RDP, or ''. */
export function makeFiles(p: Plan, address: string, price: string, brand: string): Record<string, string> {
  const { e, group, keep, need } = p, list = e.inGroup(group.name).filter((r) => keep.has(r)), global = (r: ResourceState) => e.def(r.def).nameScope === 'global';
  const ctx = (r: ResourceState): Ctx => ({ e, r, need, warn: () => {}, leave: () => {}, test: () => {}, exported: (x) => keep.has(x) });
  // The same name in the same subscription and group every time, and another one for everybody else.
  const unique = (r: ResourceState) => new Raw(`'${r.name.slice(0, 11)}\${uniqueString(nameSeed, ${q(r.name)})}'`);
  const { symbols, blocks } = bicepBlocks(e, list, group.name, {
    notes: false, tags: (r) => withTag(r.tags), location: (r) => (r.location === group.location ? new Raw('location') : r.location), name: (r) => (global(r) ? unique(r) : r.name),
    keepLink: (to) => keep.has(to), keepItem: p.keepItem, edit: (r, t) => RULES[e.def(r.def).takeout?.rule ?? '']?.edit?.(ctx(r), t), editItem: (r, c, t) => RULES[e.def(r.def).takeout?.rule ?? '']?.editItem?.(r, c, t),
  });
  const body = blocks.join('\n\n'), uses = (s: string) => new RegExp(`\\b${s}\\b`).test(body.replace(/'(?:[^'\\]|\\.)*'/g, (x) => (x.includes('${') ? x : ''))), key = need.key, admin = uses('adminAddress'), /** Not when every resource has a region of its own. */ region = /(: |\{)location\b/.test(body), names = list.filter(global), ips = list.filter((r) => e.def(r.def).takeout?.address);
  const USER = "@description('The user name you sign in with on the VM.')\n", KEY = "@description('Your SSH public key. deploy.sh reads it from your computer. Never put a private key here.')\n", ADDRESS = "@description('The one address that may use SSH or RDP, such as 203.0.113.25. Empty = nobody.')\n", REGION = "@description('The Azure region.')\n";
  const resources = [HEAD, region && `${REGION}param location string`, names.length && "@description('Makes names unique in all of Azure.')\nparam nameSeed string", key && `${KEY}param sshPublicKey string`, ...need.users.map((_, i) => `${USER}param ${userParam(i)} string`), admin && `${ADDRESS}param allowedAddress string`,
    admin && "// Everyone is never an allowed address, whatever the parameter says.\nvar adminAddress = contains(['*', 'any', 'internet'], toLower(allowedAddress)) || endsWith(allowedAddress, '/0') ? '' : allowedAddress", body,
    ips.length && `output publicAddresses array = ${show(ips.map((r) => ({ name: r.name, address: new Raw(`${symbols.get(r)}.${e.def(r.def).takeout!.address}`) })), '')}`,
    names.length && `output uniqueNames array = ${show(names.map((r) => ({ practiceName: r.name, azureName: new Raw(`${symbols.get(r)}.name`) })), '')}`].filter(Boolean).join('\n\n');
  const has = list.length > 0, scope = e.scopeDef;
  const main = [`${HEAD}\n// This file makes the resource group.${has ? ' resources.bicep holds what goes inside.' : ''}`, "targetScope = 'subscription'",
    "@description('A new resource group, used only for this practice design.')\n@minLength(1)\n@maxLength(90)\nparam resourceGroupName string", `${REGION}param location string`, key && `${KEY}@minLength(80)\nparam sshPublicKey string`, ...need.users.map((_, i) => `${USER}param ${userParam(i)} string`), admin && `${ADDRESS}param allowedAddress string = ''`,
    `resource group '${scope.armType}@${scope.apiVersion}' = ${show({ name: new Raw('resourceGroupName'), location: new Raw('location'), tags: withTag(group.tags) }, '')}`,
    has && `module resources 'resources.bicep' = ${show({ scope: new Raw('group'), params: { ...(region ? { location: new Raw('location') } : {}), ...(names.length ? { nameSeed: new Raw("'${subscription().id}/${resourceGroupName}'") } : {}), ...(key ? { sshPublicKey: new Raw('sshPublicKey') } : {}), ...Object.fromEntries(need.users.map((_, i) => [userParam(i), new Raw(userParam(i))])), ...(admin ? { allowedAddress: new Raw('allowedAddress') } : {}) } }, '')}`,
    ips.length && 'output publicAddresses array = resources.outputs.publicAddresses', names.length && 'output uniqueNames array = resources.outputs.uniqueNames'].filter(Boolean).join('\n\n');
  const params = ["using './main.bicep'", '// Example values. You can change them.', `param resourceGroupName = ${q(p.target)}`, `param location = ${q(group.location)}`,
    key && "// Your public key comes from your computer when deploy.sh runs. Don't paste a key here.\nparam sshPublicKey = readEnvironmentVariable('SSH_PUBLIC_KEY')",
    ...need.users.map((u, i) => `param ${userParam(i)} = ${q(u)}`),
    admin && `// Your own public IP address, such as 203.0.113.25. Empty = SSH and RDP stay closed.\nparam allowedAddress = ${q(address.trim())}`].filter(Boolean).join('\n\n');
  return { 'main.bicep': `${main}\n`, ...(has ? { 'resources.bicep': `${resources}\n` } : {}), 'main.bicepparam': `${params}\n`, 'README.md': readme(p, { has, key, admin, address: address.trim(), price, brand }), 'deploy.sh': deploySh, 'cleanup.sh': cleanupSh };
}

const LEARN = 'https://learn.microsoft.com/azure';
function readme(p: Plan, o: { has: boolean; key: boolean; admin: boolean; address: string; price: string; brand: string }): string {
  const { e } = p, code = (s: string) => `\`${s.replaceAll('`', "'")}\``, list = (l: string[]) => l.map((x) => `- ${x}`).join('\n');
  const fill = (s: string) => s.replaceAll('<resource group>', `"${p.target}"`);
  return `# ${p.target}: your practice design in real Azure

You built this in the MSDEVBUILD practice portal. These files create it in your own Azure subscription.
This is an independent learning tool. It is not made or endorsed by Microsoft.

> **This can cost real money.** You pay from the moment you deploy until you run \`cleanup.sh\`.

## What you need

- An Azure subscription where you can create resource groups.
- A place to run the scripts. Pick one:
  - Azure Cloud Shell in the Azure portal, set to Bash. Upload the ZIP and run \`unzip ${p.folder}.zip\`. There is nothing to install.
  - Your own computer with Bash and the [Azure CLI](https://learn.microsoft.com/cli/azure/install-azure-cli), version 2.76 or later. On Windows, use WSL.
${o.key ? `- An SSH key pair. To make one, run \`ssh-keygen -t ed25519\`. \`deploy.sh\` reads only the public key, \`~/.ssh/id_ed25519.pub\` or \`~/.ssh/id_rsa.pub\`. For another file, run \`SSH_PUBLIC_KEY_FILE=path/to/key.pub bash deploy.sh\`.
- If you make the key in Cloud Shell, keep a copy. Cloud Shell without storage forgets your files.
` : ''}
## What it creates

One new resource group, ${code(p.target)}, in ${code(p.group.location)}. The group, and every resource that can have tags, gets the tag \`createdBy=${TAG}\`.

${p.items.length ? list(p.items.map(({ r, partOf }) => `${code(r.name)}: ${small(e.def(r.def).name)}${partOf ? `, as part of ${code(partOf)}` : ''}`)) : 'The group is empty, because your design has nothing in it that can be exported.'}

## What is left out

${p.left.length ? list(p.left.map((x) => `${x.what}: ${x.why}`)) : 'Nothing. Your whole design is here.'}

## Read this first

${p.warnings.length ? list(p.warnings.map((w) => `**${KINDS[w.kind]}:** ${w.text}`)) : '- Nothing special about this design.'}
${o.admin ? `
SSH and RDP are ${o.address ? `open to ${code(o.address)} only` : 'closed for everyone'}. To change that, set \`allowedAddress\` in \`main.bicepparam\` to your own public IP address and run \`deploy.sh\` again. Never use \`*\`.
` : ''}
## Cost

Sample price: about ${o.price} a month if it runs all month. That is a figure from the simulator, not a price from Azure. Work out the real one with the [Azure pricing calculator](${CALCULATOR}).

Set a [budget alert](${BUDGETS}) before you deploy. An alert only sends a message. It doesn't stop spending, and cost data can be a day late.

## Steps

1. Sign in: \`az login\`
2. Deploy: \`bash deploy.sh\`
   It shows your subscription, checks the files with Azure, shows a preview and then waits. Nothing is created until you type \`deploy\`.
3. Test it. See below.
4. Clean up: \`bash cleanup.sh\`
   It lists what is in the group and deletes the group only after you type its name.

## Expected result

\`deploy.sh\` ends with "Done" and shows the addresses and names Azure gave you. Then try:

${[...(o.has ? [{ run: 'az resource list -g <resource group> -o table', expect: `The resources listed above${p.items.some((i) => i.partOf) ? ', disks included' : ''}.` }] : [{ run: 'az group show -n <resource group> -o table', expect: 'The resource group.' }]), ...p.tests].map((t) => `- \`${fill(t.run)}\`\n  ${t.expect}`).join('\n')}

Real Azure can answer differently from the simulator. If it does, real Azure is right.

## If it fails

- "not available" or "quota": your subscription can't use that VM size in this region. Clean up first if something was created. Then change \`location\` in \`main.bicepparam\` and try again.
- After a failed deployment, run \`bash cleanup.sh\`. Some resources can exist already.
- To deploy a changed design, clean up the old one first.

## Clean up

Run \`bash cleanup.sh\`. It works only on the group named in \`main.bicepparam\`, and only if the group has the tag \`createdBy=${TAG}\`. A record of the deployment stays in your subscription's history. It costs nothing.

## Learn more

- [Deploy Bicep files to a subscription](${LEARN}/azure-resource-manager/bicep/deploy-to-subscription)
- [Preview changes with what-if](${LEARN}/azure-resource-manager/bicep/deploy-what-if)
- [Delete a resource group](${LEARN}/azure-resource-manager/management/delete-resource-group)

${o.brand}
`;
}
