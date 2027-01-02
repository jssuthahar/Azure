# How to add a new resource to the practice portal

One JSON file gives a resource its create form, overview, settings, Cloud Shell commands, cost, locks, roles, tags, Bicep export and a place in search. You write code only for behaviour that no other resource has.

## 1. Check the facts on Microsoft Learn

Look up the name rule, options, defaults, error codes, the `az` command and the latest API version. Keep each URL. If you can't confirm something:

- leave out the error `code` and use your own wording, or
- write `TODO-VERIFY` as the API version and tell the owner.

Never add a retired SKU.

## 2. Create `src/data/portal/resources/<id>.json`

Copy the closest file: `storage-account.json` for a service with items inside, `virtual-machine.json` for one that starts and stops, `disk.json` for a simple one. The file name must match `id`. The fields are explained in `src/lib/portal/schema.ts`.

| Part | What it gives you |
| --- | --- |
| `nameRule`, `nameScope`, `nameError` | Name checks. `global` means unique across all of Azure |
| `tabs[].fields` | The form, the settings page and the `az` flags (`cli`) |
| `arm` on a field | Bicep and JSON output. `[]` in the path means an array |
| `children` | Items inside, such as subnets or containers, with their own commands |
| `actions`, `states` | Buttons and `az` verbs that change the state |
| `tests` | A "try it" form, such as Test connection |
| `cost` | A sample monthly price: `baseUsd` times each matching multiplier |
| `inUseError` | Stops a delete while something else uses the resource |
| `supporting: true` | Keeps small parts, such as a disk, off Home |
| `search` | Other words people type in the search box: `vm`, `nsg`, an older name. An exact match comes first |
| `tileName` | A clearer name on Home and Create a resource, such as Entra user |
| `help` | What Nimbus says about an error code |

A field that points to another resource has `"type": "reference"` and `ref`. Add `allowNew` if the form may create it too, and `child` to pick an item inside it, such as a subnet.

More options for items and fields (all general, all described in `schema.ts`):

| Option | Use it when |
| --- | --- |
| `source` on a select | The choices are in the environment: `principals` (people and app identities), `items:probe` (items of this resource) or `prop:name`. An item that another one points to can't be deleted |
| `roles`, `principal` | The resource has its own roles, or an identity that can hold roles |
| `access` | Owning the resource isn't enough to see what is inside, as with secrets |
| `secret` | A value no list may show |
| `armTrue`, `armItem` | Bicep for a toggle, or for a link between two parts of one resource |
| `nameFlag`, `resourceFlag`, `deleteVerb`, `cliOnly`, `cliOn` | The real `az` command has other flags or verbs |
| `pairs`, `upsert` | Items written as NAME=VALUE, and `set` commands that create or change |
| `nameFrom` | The item is another resource, such as a server in a pool, or a person (`people`) |
| `after` | Another resource must react when an item is added or removed, such as the other side of a peering |
| `madeBy` | Items that only appear as the result of something else, such as functions after a deploy |
| `cost` on an item, `per` | Items that cost money themselves, or a price that follows a number |
| `directory`, `globalLocation` | The service has no resource group and region (Entra ID), or no region (alerts) |
| `cliNames`, `cliVerbs`, `locationFlag`, `updateTags`, `cliUpdate` | The real commands use other flags, or some commands don't exist |
| `cliParts` | One flag fills several fields, such as `--condition "avg Percentage CPU > 80"` |
| `cliJson` | One flag takes JSON, such as `--params '{"tagName":{"value":"env"}}'`. Each name fills the first of its fields that is in use |
| `many` (on a select) | Several values, shown as checkboxes, kept as one text with commas in the order of the options |
| `dependsOn.in` | The field is there for any of these values |
| `extension` | Belongs to its resource group and describes it, like a policy assignment: no region, tags, locks, roles or price |
| `reports` | Read-only commands that belong to no single resource, such as `az policy state list` |
| `armId` | Bicep wants the plain resource ID |
| `cliDetails` | `list` and `show` have `--show-details` (`-d`): the real value names, and the overview line each one comes from |
| `cliNote` on a field | The command's default may surprise, such as a dearer VM size. Cloud Shell prints the note when the flag is left out |
| `cliOnly` on an action | A command-line shortcut that the portal has no button for, such as `az vm open-port` |
| `cliShort` | A short option differs from the usual one. `""` means the real command has none. Each command only knows the short options of its own flags |
| `armFrom` | A resource described inside this one, such as a VM's own disk, has settings Bicep wants here |
| `armResource` on an item | In Bicep the item is a resource of its own, such as a blob container or a peering |
| `armRead` | Azure fills the value in, so `az … show` prints it and Bicep leaves it out |
| `takeout` | "Take it to real Azure" can export the service. See section 7 |
| `simplified` on an action or test | One sentence on what Azure does and this simulator doesn't. Shown with a Simplified label and in `--help` |

`--query` works on every command that prints data (`src/lib/portal/query.ts`). It knows the common parts of JMESPath and refuses the rest.

## 3. Add a handler only if you need one

Put it in `src/lib/portal/handlers/<name>.ts` and name it in the JSON as `"<name>.<function>"`. A handler gets the engine, the resource and the values, and returns a result.

- `guard`: refuse an item, such as two rules with one priority
- `hooks.check`: refuse a whole form
- `access`: who may list, read or write the items inside
- `hooks.create`: make the other resources it needs. If one fails, all of them are undone
- `hooks.remove`, `hooks.facts`: tidy up after a delete, add lines to the overview
- `hooks.gate`: may refuse any create, settings change, tag change or action that changes settings, on any resource (`on` is the resource as it would be). Azure Policy uses it. It is skipped while a shared link is opened

Don't name a resource inside `engine.ts`, `cli.ts` or `ui/`. If the engine has to change, tell the owner why first.

## 4. Add labs in `src/data/portal/labs/`

One file per lab, named `portal-<topic>.json`, listed in the resource's `labs`. Modes: `guided`, `challenge`, `break-fix`, `exam` (needs `timeLimit`). Checks look at the final state, so the portal and Cloud Shell both pass. Every task needs a `cli` solution. Leave it empty only if the command before it already covers the task, or set `portalOnly` when Azure has no command for it.

The order of labs, and the **Next lab** button, come from `src/data/portal/lab-path.json`: a list of services, simplest first. Add a new service with labs there, or the build stops.

A lab opens at the resource group of its first task, or at Home when nothing exists yet. Don't open it at the broken resource: that gives the answer away. With one task, the first hint must point at the cause, because the goal already says what to do.

Every lab that isn't an exam also needs its own page in `src/data/portal-lab-pages.ts`.

## 5. Take it off "Coming soon"

`src/data/portal/coming-soon.json` lists the services and labs that are planned. Remove each lab there once its file exists, and the whole entry when nothing is left. Each entry has a `category`, an `icon`, a one-line `summary`, `search` words and at least one lab. It was filled on 2 January 2027 with the Azure services the portal doesn't have yet. Leave out services Microsoft has retired or closed to new customers. The check fails if a finished lab or service is still listed.

## 6. Test

```bash
npm run check:portal               # half a minute: schema, rules, every command, every lab, every Bicep export
npm run dev                        # then open /portal/app/
npm run build && npm run preview -- --port 4399
node scripts/qa/portal.mjs         # in another terminal: the browser walk (one part: add its name, such as data)
npm run verify                     # before you call it done
```

A new handler file must be added to `scripts/qa/portal-kit.ts`. The tests create, use and delete the resource by Cloud Shell and solve each lab for you. Add a short portal walk for it to `scripts/qa/portal.mjs`.

## 7. Let it go to real Azure

"Take it to real Azure" (`#/real`, code in `src/lib/portal/takeout/`) turns one resource group into a ZIP: `main.bicep` (makes the group), `resources.bicep` (what goes inside), `main.bicepparam`, `README.md`, `deploy.sh` and `cleanup.sh`. It exports a service only when its JSON has `"takeout": {}`. Everything else is named under "Left out".

1. Check every setting on Microsoft Learn. Each field needs a Bicep path, or a rule that handles it. The test fails if one would be dropped in silence.
2. Add `"takeout": { "rule": "name" }` if the service needs more, and write the rule in `takeout/rules.ts`: `skip` (why this one can't go), `review` (cost, public access, open ports, names), `edit` (safety limits).
3. Add a design to `scripts/qa/portal-takeout.ts`. It is compiled with Microsoft's Bicep CLI, so that must be installed: `az bicep install`.

Rules that never change:

- No passwords, keys, tokens or subscription IDs in a file or a form. `deploy.sh` reads the learner's public SSH key on their own computer.
- SSH and RDP are never open to everyone. A rule that does that waits for one allowed address.
- One new group with the tag `createdBy=msdevbuild-practice`. Both scripts refuse a group without it.
- Nothing from a design is written into a script. The scripts read and check the group name themselves.
- The button shows in the sandbox and in finished labs. Never in exams, assignments, class mode or embeds.
