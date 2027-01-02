/**
 * Schema for the practice portal's JSON files (src/data/portal). The build validates
 * every file with it (see registry.server.ts) and fails on any error. Client code imports
 * the types only, so the validator never ships to the browser.
 */
import { z } from 'astro/zod';

/** One sentence on what the real service does that this one doesn't. Shown with a Simplified label. */
const simplified = z.string().optional();
const handlerName = z.string().regex(/^[a-z]+\.[A-Za-z]+$/, 'handler names look like "storage.openUrl"');
const regex = z.string().refine((s) => { try { new RegExp(s); return true; } catch { return false; } }, 'not a valid regular expression');
/** `code` is a real Azure error code. Leave it out when the wording is the simulator's own. */
const errorText = z.object({ code: z.string().optional(), text: z.string() }).strict();

export const fieldSchema = z.object({
  id: z.string(), label: z.string(),
  type: z.enum(['text', 'number', 'select', 'toggle', 'reference']),
  /** `arm` adds Bicep values that come with this option, such as the parts of an image. */
  options: z.array(z.object({ value: z.string(), label: z.string(), arm: z.record(z.union([z.string(), z.number(), z.boolean()])).optional() }).strict()).optional(),
  default: z.union([z.string(), z.number(), z.boolean()]).optional(),
  required: z.boolean().optional(),
  validation: z.object({ pattern: regex.optional(), min: z.number().optional(), max: z.number().optional(), message: z.string() }).strict().optional(),
  dependsOn: z.object({ field: z.string(), equals: z.union([z.string(), z.boolean()]).optional(), not: z.string().optional(), /** Any of these values. */ in: z.array(z.string()).optional() }).strict().optional(),
  /** A select that takes several values. They are kept in one text with commas, in the order of the options. */
  many: z.boolean().optional(),
  /** What Cloud Shell says when the value isn't one of the options, instead of listing them. */
  cliHint: z.string().optional(),
  /** Resource id a reference field points to. `child` narrows it to an item inside the resource chosen in field `of` (a subnet of a VNet). */
  ref: z.string().optional(), child: z.object({ id: z.string(), of: z.string() }).strict().optional(),
  /** The create form can make this one too: the value "(new)", or a name that doesn't exist yet. */
  allowNew: z.boolean().optional(),
  /** Cloud Shell flag and Bicep property path. */
  cli: z.string().startsWith('--').optional(),
  arm: z.string().optional(),
  help: z.string().optional(),
  /** Cloud Shell sometimes has another default, or no default, for the same setting. */
  cliDefault: z.union([z.string(), z.number(), z.boolean()]).optional(), cliRequired: z.boolean().optional(),
  /** Said after the create command when this flag was left out, where the command's default may surprise. */
  cliNote: z.string().optional(),
  /** Used while creating and then forgotten: another resource holds the answer. */
  createOnly: z.boolean().optional(),
  /** A select whose options come from the environment: who can hold a role, items inside this resource, or one of its settings. */
  source: z.string().regex(/^(principals|people|items:[a-z-]+|prop:\w+)$/).optional(),
  /** Bicep: a `source` field that links to another part of the same resource, by the name of that part's array. */
  armItem: z.string().optional(),
  /** Bicep values to write when a toggle is on. Nothing is written when it is off. */
  armTrue: z.record(z.union([z.string(), z.boolean()])).optional(),
  /** Never shown in a list, like the value of a secret. */
  secret: z.boolean().optional(),
  /** The Cloud Shell flag exists on one of the two commands only, or has another name on the update command. */
  cliOn: z.enum(['create', 'update']).optional(), cliUpdate: z.string().startsWith('--').optional(),
  /** When this toggle is on, the resource has an identity of its own that can hold roles. */
  principal: z.boolean().optional(),
  /** Filled in by the simulator, never by a form. */
  system: z.boolean().optional(),
  /** Bicep: write the other resource's ID itself, not an object with an "id". */
  armId: z.boolean().optional(),
  /** Bicep: this reference is part of the same resource, so export its name and skip the other one. */
  armOwned: z.boolean().optional(),
  /** With armOwned: settings of that other resource to write here too, by field and property path. */
  armFrom: z.record(z.string()).optional(),
  /** Azure fills this in, so `az … show` prints it and Bicep leaves it out. */
  armRead: z.boolean().optional(),
  /** Bicep: where the values go when there is more than one, such as two ports. */
  armMany: z.string().optional(),
  /** false = leave it out of the table. */
  column: z.boolean().optional(),
  /** false = fixed once created. */
  editable: z.boolean().optional(),
  /** A value can only change to another one in the same group. */
  changeGroups: z.array(z.array(z.string())).optional(),
  changeError: errorText.optional(),
}).strict().superRefine((f, c) => {
  const bad = (message: string) => c.addIssue({ code: 'custom', message: `${f.id}: ${message}` });
  if (f.type === 'select' && !f.options?.length && !f.source) bad('select needs options');
  if (f.source && f.type !== 'select') bad('source is for select fields');
  if (f.many && (!f.options || f.default !== undefined)) bad('many is for select fields with options and no default');
  if (f.type === 'select' && f.default !== undefined && !f.source && !f.options?.some((o) => o.value === f.default)) bad('default is not one of the options');
  if (f.type === 'toggle' && f.default !== undefined && typeof f.default !== 'boolean') bad('toggle default must be true or false');
  if (f.type === 'reference' && !f.ref) bad('reference needs "ref"');
  if (f.allowNew && f.type !== 'reference') bad('allowNew is for reference fields');
  if (f.changeGroups && !f.changeError) bad('changeGroups needs changeError');
});

const plane = z.enum(['control', 'data']);
/** Sample monthly figure in USD = (baseUsd + per.usd for every per.units of a number field) x each matching multiplier. */
const price = { baseUsd: z.number(), multiply: z.record(z.record(z.number())).default({}), per: z.object({ field: z.string(), units: z.number().positive(), usd: z.number() }).strict().optional() };
const childBase = z.object({
  id: z.string(), name: z.string(), plural: z.string(),
  cliGroup: z.string(),
  /** Flag that names this child when a command targets something inside it. */
  parentFlag: z.string().startsWith('--').optional(),
  createVerb: z.string().default('create'), updateVerb: z.string().default('update'), createLabel: z.string().optional(),
  deleteVerb: z.string().default('delete'),
  /** Flag for the item's own name when the real command doesn't use --name, and for the resource when it isn't the usual one. */
  nameFlag: z.string().startsWith('--').optional(), resourceFlag: z.string().startsWith('--').optional(),
  /** Whether the commands need --resource-group. The default: unless the resource's name is unique in all of Azure. */
  grouped: z.boolean().optional(),
  /** Only these commands exist in the real CLI. */
  cliOnly: z.array(z.enum(['create', 'list', 'show', 'update', 'delete'])).optional(),
  /** Items written as NAME=VALUE: the flag that sets them, the flag that names the ones to delete, and the field that holds the value. */
  pairs: z.object({ set: z.string(), remove: z.string(), field: z.string() }).strict().optional(),
  /** Creating a name that exists changes it, as "set" does. */
  upsert: z.boolean().default(false),
  /** The name is the name of another resource, or of a person ("people"): the form lists them. */
  nameFrom: z.string().optional(),
  /** These items only appear as the result of something else. Says what, in one or two sentences. */
  madeBy: z.string().optional(),
  /** What one item adds to the price of its resource. */
  cost: z.object(price).strict().optional(),
  /** Who may list, read or write these items. Roles on the resource alone may not be enough. */
  access: handlerName.optional(),
  /** Flags the real command needs but the simulator has no use for (shown in help, accepted, never acted on). */
  ignoredFlags: z.array(z.string()).default([]),
  /** Management locks apply to control-plane calls only. */
  planes: z.object({ create: plane, update: plane, delete: plane }).strict(),
  nameRule: regex, nameError: errorText, nameExample: z.string().optional(),
  /** One line Nimbus uses to explain this screen. */
  about: z.string().optional(),
  /** The real portal's menu: the group heading, and the item's name where it differs from `plural`. */
  menu: z.string().default('Settings'), menuLabel: z.string().optional(),
  /** One menu item per value of a field, such as inbound and outbound rules. */
  views: z.object({ field: z.string(), list: z.array(z.object({ value: z.string(), label: z.string() }).strict()).min(2) }).strict().optional(),
  fields: z.array(fieldSchema).default([]),
  guard: handlerName.optional(),
  /** Runs after an item was added or removed, so that another resource can react, such as the far side of a peering. */
  after: handlerName.optional(),
  /** Shown when something still uses this item: {name} and {user} are filled in. */
  inUseError: errorText.optional(),
  /** Items Azure adds itself, such as an NSG's default rules. They can't be changed. */
  builtIn: z.array(z.object({ name: z.string(), props: z.record(z.union([z.string(), z.number(), z.boolean()])) }).strict()).default([]),
  sortBy: z.string().optional(),
  /** Bicep: the array on the parent that holds these items. */
  arm: z.string().optional(),
  /** Bicep: these items are resources of their own. The path under the parent's type, with fixed names in between: blobServices/default/containers. */
  armResource: z.string().regex(/^[a-zA-Z]+(\/[a-zA-Z]+\/[a-zA-Z]+)?$/).optional(),
  /** A URL learners can copy and try: {resource} and {path} are filled in, and `test` names the test that opens it. */
  link: z.object({ url: z.string(), test: z.string() }).strict().optional(),
}).strict();
type ChildIn = z.input<typeof childBase> & { children?: ChildIn[] };
export type ChildDef = z.output<typeof childBase> & { children: ChildDef[] };
export const childSchema: z.ZodType<ChildDef, z.ZodTypeDef, ChildIn> = childBase.extend({ children: z.lazy(() => childSchema.array().default([])) }).strict() as never;

export const resourceSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().regex(/^[a-z][a-z0-9-]*$/), name: z.string(), plural: z.string(), category: z.string(), icon: z.string(),
  summary: z.string().max(90),
  /** Other words people search for, in small letters: short names (vm), older names, what it is for. */
  search: z.array(z.string().regex(/^[a-z0-9 ]+$/)).default([]),
  /** The name on Home and Create a resource, when the real one is unclear beside the others. */
  tileName: z.string().optional(),
  /** A supporting piece: listed under All services, not on Home. */
  supporting: z.boolean().default(false),
  armType: z.string().regex(/^Microsoft\.\w+\/\w+/), apiVersion: z.string().regex(/^(\d{4}-\d\d-\d\d|v1\.0|TODO-VERIFY)$/),
  /** Roles offered here on top of the general ones. */
  roles: z.array(z.string()).default([]),
  cliGroup: z.string(), parentFlag: z.string().startsWith('--').optional(),
  nameRule: regex, nameScope: z.enum(['global', 'subscription', 'resourceGroup', 'parent']), nameError: errorText,
  /** Names other customers already hold, so learners meet the "taken" error. */
  takenNames: z.array(z.string()).default([]), takenError: errorText.optional(), nameExample: z.string().optional(),
  /** What the real create form calls the name. */
  nameLabel: z.string().default('Name'),
  /** `menu`: where these settings live once the resource exists. Without it they sit under Settings > Configuration. */
  tabs: z.array(z.object({ id: z.string(), label: z.string(), menu: z.object({ group: z.string(), label: z.string() }).strict().optional(), fields: z.array(fieldSchema) }).strict()),
  children: z.array(childSchema).default([]),
  /** Fixed values every Bicep export needs, by property path. {name} and {location} are filled in; write a dot inside a name as \. */
  armFixed: z.record(z.union([z.string(), z.boolean()])).default({}), armNote: z.string().optional(),
  /** Set when "Take it to real Azure" can export this. `rule` names extra checks in src/lib/portal/takeout/rules.ts. */
  takeout: z.object({ rule: z.string().optional(), /** Bicep path of the address Azure gives it. The deployment prints it. */ address: z.string().optional() }).strict().optional(),
  ignoredFlags: z.array(z.string()).default([]),
  /** Lives in the directory, not in a subscription: no resource group, region, tags, locks or price. "user" and "group" can hold roles, and a group passes them on to its "member" items. */
  directory: z.enum(['user', 'group']).optional(),
  /** Belongs to its resource group and describes it, like a policy assignment: no region, tags, locks, roles or price. */
  extension: z.boolean().default(false),
  /** The service has no region of its own. */
  globalLocation: z.boolean().optional(),
  /** Where the real commands differ from the usual create, list, show, update and delete with --name and --location. */
  cliNames: z.object({ create: z.string().startsWith('--'), use: z.string().startsWith('--') }).strict().optional(),
  cliVerbs: z.array(z.enum(['create', 'list', 'show', 'update', 'delete'])).optional(),
  /** The create command's own flag for the region, which is then required. "none" = it has no such flag and uses the group's region. */
  locationFlag: z.union([z.string().startsWith('--'), z.literal('none')]).optional(),
  /** false = the real update command has no --tags. */
  updateTags: z.boolean().default(true),
  /** One flag of the create command that fills several fields, such as --condition "avg Percentage CPU > 80". */
  cliParts: z.array(z.object({ flag: z.string().startsWith('--'), pattern: regex, into: z.array(z.string()).min(1), example: z.string(), error: z.string(), required: z.boolean().default(false) }).strict()).default([]),
  /** Flags that take JSON, such as --params '{"tagName":{"value":"env"}}'. Each name fills the first of its fields that is in use. */
  cliJson: z.array(z.object({ flag: z.string().startsWith('--'), into: z.record(z.array(z.string()).min(1)) }).strict()).default([]),
  /** Commands that look at the environment and belong to no single resource, such as az policy state list. They never change anything. */
  reports: z.array(z.object({ cli: z.string(), help: z.string(), handler: handlerName, /** Takes --resource-group. */ grouped: z.boolean().default(false), fields: z.array(fieldSchema).default([]), simplified }).strict()).default([]),
  /** Short options where this service differs from the usual ones. "" means the real command has none. */
  cliShort: z.record(z.string()).default({}),
  /** What --show-details adds to list and show: the real name of each value, and the line on the overview it comes from. */
  cliDetails: z.record(z.string()).default({}),
  /** Whether the real `az … delete` asks "are you sure". */
  cliConfirm: z.boolean().default(true),
  inUseError: errorText.optional(),
  /** Special behaviour: `check` adds form problems, `create` makes companions, `remove` tidies up, `facts` adds lines to the overview, `gate` may refuse any create or change in the environment. */
  hooks: z.object({ check: handlerName.optional(), create: handlerName.optional(), remove: handlerName.optional(), facts: handlerName.optional(), gate: handlerName.optional() }).strict().default({}),
  facts: z.array(z.object({ label: z.string(), value: z.string() }).strict()).default([]),
  actions: z.array(z.object({
    id: z.string(), label: z.string(), cli: z.string().optional(), /** The flag that names the resource when --name means something else. */ resourceFlag: z.string().startsWith('--').optional(), help: z.string(), handler: handlerName, plane,
    /** A shortcut that only the command line has. */ cliOnly: z.boolean().default(false), simplified,
    kind: z.enum(['read', 'change']), fields: z.array(fieldSchema).default([]), ignoredFlags: z.array(z.string()).default([]),
  }).strict()).default([]),
  states: z.object({
    initial: z.string(), list: z.array(z.object({ id: z.string(), label: z.string(), cli: z.string().optional(), tone: z.enum(['ok', 'warn', 'off']).default('ok') }).strict()),
    changes: z.array(z.object({ action: z.string(), from: z.array(z.string()), to: z.string() }).strict()),
  }).strict().nullable().default(null),
  tests: z.array(z.object({ id: z.string(), label: z.string(), help: z.string(), simplified, handler: handlerName, shell: z.string().optional(), /** The URLs this tool understands. */ match: regex.optional(), fields: z.array(fieldSchema) }).strict()).default([]),
  cost: z.object({ ...price, basis: z.string() }).strict(),
  labs: z.array(z.string()).default([]),
  /** What Nimbus says about an error code. `section` links to that section of the resource. */
  help: z.array(z.object({ code: z.string(), why: z.string(), fix: z.string(), section: z.string().optional() }).strict()).default([]),
  lessons: z.array(z.object({ title: z.string(), url: z.string().regex(/^\/.*\/$/) }).strict()).default([]),
  sourceUrl: z.array(z.string().url().startsWith('https://learn.microsoft.com/')).min(1),
  lastChecked: z.string().regex(/^\d{4}-\d\d-\d\d$/),
}).strict();

const check = z.union([
  z.object({ resource: z.string(), name: z.string().optional(), group: z.string().optional(), props: z.record(z.union([z.string(), z.boolean(), z.number()])).optional(), tags: z.record(z.string()).optional(), state: z.string().optional(), lock: z.enum(['CanNotDelete', 'ReadOnly']).optional(), role: z.object({ who: z.string(), role: z.string() }).strict().optional(), absent: z.boolean().optional() }).strict(),
  z.object({ child: z.array(z.string()), of: z.string(), in: z.string(), props: z.record(z.union([z.string(), z.boolean()])).optional() }).strict(),
  z.object({ test: handlerName, resource: z.string(), /** Any one of that type when left out. */ name: z.string().optional(), params: z.record(z.string()), expect: z.record(z.union([z.string(), z.boolean(), z.number()])) }).strict(),
]);
export const labSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().regex(/^portal-[a-z0-9-]+$/), title: z.string(), mode: z.enum(['guided', 'challenge', 'break-fix', 'exam']),
  exams: z.array(z.string()), minutes: z.number(), objective: z.string(), wrap: z.string(),
  /** Cloud Shell commands that build the starting environment. */
  startState: z.array(z.string()).default([]),
  tasks: z.array(z.object({
    text: z.string(), hint: z.string().optional(), /** Empty when the command before it already covers this task. */ cli: z.string(), checks: z.array(check).min(1),
    /** Azure has no az command for this step. Says what to add, so the tests can do it the portal way. */
    portalOnly: z.object({ resource: z.string(), name: z.string(), item: z.string(), path: z.array(z.string()).min(1), props: z.record(z.union([z.string(), z.number(), z.boolean()])).default({}) }).strict().optional(),
    show: z.object({ route: z.string(), target: z.string() }).strict().optional(),
  }).strict()).min(1),
  timeLimit: z.number().nullable().default(null),
}).strict().superRefine((l, c) => {
  if (l.mode === 'exam' && !l.timeLimit) c.addIssue({ code: 'custom', message: 'exam labs need timeLimit (minutes)' });
  if (l.mode === 'guided') l.tasks.forEach((t, i) => { if (!t.show) c.addIssue({ code: 'custom', message: `guided task ${i + 1} needs "show"` }); });
});

export type FieldDef = z.output<typeof fieldSchema>;
export type ResourceDef = z.output<typeof resourceSchema>;
export type LabDef = z.output<typeof labSchema>;
export type CheckDef = z.output<typeof check>;
export type ActionDef = ResourceDef['actions'][number];
export type TestDef = ResourceDef['tests'][number];
/** What the page needs before any resource file is loaded. */
export interface ManifestEntry { id: string; name: string; plural: string; category: string; icon: string; summary: string; armType: string; /** The type that holds others: the resource group. */ scope: boolean; supporting: boolean; directory: boolean; search: string[]; tileName?: string; /** Its place in lab-path.json: everyday services first. */ order: number }

/** src/data/portal/coming-soon.json: services and labs that are planned, shown as "Coming soon". Delete a lab here when its file exists. */
export const soonSchema = z.array(z.object({
  name: z.string(), category: z.string(), icon: z.string(), summary: z.string(),
  /** Other words people type in the search box, such as aks or redis. */
  search: z.array(z.string()).default([]),
  /** Set when the resource already works and only its labs are missing. */
  resource: z.string().optional(),
  labs: z.array(z.object({ title: z.string(), mode: z.enum(['guided', 'challenge', 'break-fix', 'exam']) }).strict()),
}).strict());
export type Soon = z.infer<typeof soonSchema>[number];
