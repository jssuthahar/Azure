/**
 * SC-500 identity and governance practice labs (Cloud Shell). Every task is
 * checked from simulator events, and every task's `cli` hint completes it when
 * run as written, in order, in a fresh simulator. Ids start sec-id-.
 */
import { SUB_ID, type Sim } from '../engine';
import type { Lab } from '../labs';

const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const lc = (x?: string) => (x ?? '').toLowerCase();
const id = (rg: string, provider: string, name: string) => `/subscriptions/${SUB_ID}/resourceGroups/${rg}/providers/${provider}/${name}`;
const T = 'msdevbuild.onmicrosoft.com';

export const LABS: Lab[] = [
  /* ------------------------------------------------ Conditional Access */
  {
    id: 'sec-id-conditional-access', title: 'Conditional Access: MFA outside the office and a block rule', icon: '🚦', level: 'Intermediate', minutes: 8, start: 'shell',
    intro: 'Contoso wants MFA whenever someone signs in from outside the office, and a hard block for personal devices from abroad. Build both policies, then run what-if sign-ins to see which decision each one gives.',
    learn: ['Signals (user, location, device) feed a decision: allow, require MFA or block', 'A what-if test shows the outcome before real users feel it', 'When several policies match, the strictest grant wins and a block beats everything'],
    topics: ['conditional-access-policies', 'mfa-and-passwordless'],
    tasks: [
      { text: 'Create the user **Ravi Iyer** to test with.', cli: 'az ad user create --display-name "Ravi Iyer" --user-principal-name ravi@msdevbuild.onmicrosoft.com', check: (s) => ev(s, 'user.create', (d) => /^ravi@/i.test(d.upn)) },
      { text: 'Create a policy: everyone signing in **outside the office** must use **MFA**.', cli: 'az ad conditional-access create -n mfa-outside-office --users all --location outside-office --grant mfa', check: (s) => ev(s, 'ca.create', (d) => d.grant === 'mfa') },
      { text: 'What-if: Ravi signs in **from the office**. Read the decision.', cli: 'az ad conditional-access what-if --user ravi --location office', check: (s) => ev(s, 'ca.whatif', (d) => d.location === 'office' && d.decision === 'Allow') },
      { text: 'What-if: Ravi signs in **from home**.', cli: 'az ad conditional-access what-if --user ravi --location home', check: (s) => ev(s, 'ca.whatif', (d) => d.location === 'home' && d.decision === 'Require MFA') },
      { text: 'Add a rule that **blocks personal devices** outside the office, then test a sign-in from an unknown country on a personal device.', cli: 'az ad conditional-access create -n block-personal-away --users all --location outside-office --device personal --grant block && az ad conditional-access what-if --user ravi --location unknown-country --device personal', check: (s) => ev(s, 'ca.create', (d) => d.grant === 'block') && ev(s, 'ca.whatif', (d) => d.decision === 'Block access') },
    ],
    wrap: 'Conditional Access reads signals and returns allow, require MFA or block. The what-if tool is how you test a policy before it hits real users (in the real portal you would also start in report-only mode). When two policies match, a block wins over a grant control.',
  },

  /* ------------------------------------------------ Key Vault + managed identity */
  {
    id: 'sec-id-key-vault-identity', title: 'Key Vault with RBAC and a managed identity', icon: '🔑', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'A web app needs a database key, and the key must never sit in app settings. Create an RBAC vault, see that even you are refused until you hold a data role, store the secret, then let the app read it through its managed identity and a Key Vault reference.',
    learn: ['RBAC vaults: Owner manages the vault but cannot read secrets', 'Secrets Officer writes, Secrets User only reads', 'A system-assigned managed identity needs a role on the vault, not a password', 'A refused read is exactly what Defender for Key Vault learns to flag'],
    topics: ['key-vault-deploy-and-access', 'managed-identities-security'],
    tasks: [
      { text: 'Create **rg-sec-kv** and an **RBAC** vault **kv-contoso-sec01**.', cli: 'az group create -n rg-sec-kv -l eastus && az keyvault create -n kv-contoso-sec01 -g rg-sec-kv -l eastus --enable-rbac-authorization true', check: (s) => ev(s, 'kv.create', (d) => d.name === 'kv-contoso-sec01' && d.rbac) },
      { text: 'Try to **set a secret** before you hold any data role. Read the refusal.', cli: 'az keyvault secret set --vault-name kv-contoso-sec01 -n db-key --value "first-value"', check: (s) => ev(s, 'kv.denied', (d) => d.vault === 'kv-contoso-sec01') },
      { text: 'Give yourself **Key Vault Secrets Officer** on the vault, then set **db-key** twice (a rotation) and list its **versions**.', cli: `az role assignment create --assignee learner@msdevbuild.com --role "Key Vault Secrets Officer" --scope ${id('rg-sec-kv', 'Microsoft.KeyVault/vaults', 'kv-contoso-sec01')} && az keyvault secret set --vault-name kv-contoso-sec01 -n db-key --value "first-value" && az keyvault secret set --vault-name kv-contoso-sec01 -n db-key --value "rotated-value" && az keyvault secret list-versions --vault-name kv-contoso-sec01 -n db-key -o table`, check: (s) => ev(s, 'role.assign', (d) => d.role === 'Key Vault Secrets Officer') && ev(s, 'kv.secret', (d) => d.action === 'versions' && d.count >= 2) },
      { text: 'Create web app **app-contoso-sec01** with a **system-assigned managed identity** and an app setting that is a **Key Vault reference** to db-key.', cli: 'az appservice plan create -g rg-sec-kv -n plan-sec01 --is-linux --sku B1 && az webapp create -g rg-sec-kv -p plan-sec01 -n app-contoso-sec01 --runtime "PYTHON:3.12" && az webapp identity assign -g rg-sec-kv -n app-contoso-sec01 && az webapp config appsettings set -g rg-sec-kv -n app-contoso-sec01 --settings "DB_KEY=@Microsoft.KeyVault(VaultName=kv-contoso-sec01;SecretName=db-key)"', check: (s) => ev(s, 'identity.assign', (d) => d.name === 'app-contoso-sec01') && ev(s, 'appsettings.set', (d) => d.name === 'app-contoso-sec01' && d.kvRefs > 0) },
      { text: 'Grant the app\'s identity **Key Vault Secrets User** (read only) and check the reference now shows **Resolved**.', cli: `az role assignment create --assignee-object-id $(az webapp identity show -g rg-sec-kv -n app-contoso-sec01 --query principalId -o tsv) --assignee-principal-type ServicePrincipal --role "Key Vault Secrets User" --scope ${id('rg-sec-kv', 'Microsoft.KeyVault/vaults', 'kv-contoso-sec01')} && az webapp config appsettings list -g rg-sec-kv -n app-contoso-sec01`, check: (s) => ev(s, 'appsettings.list', (d) => d.name === 'app-contoso-sec01' && d.allResolved) },
    ],
    wrap: 'In an RBAC vault, management roles such as Owner do not read secrets; data roles do. Secrets Officer writes, Secrets User reads, and the app gets the second one through its managed identity, so no password exists anywhere. Every set creates a new version, which is what rotation uses. The refused call in task 2 is the kind of event Defender for Key Vault watches for.',
  },

  /* ------------------------------------------------ Policy */
  {
    id: 'sec-id-policy-compliance', title: 'Azure Policy: deny the wrong region, require a tag, read compliance', icon: '📜', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Security wants production data to stay in Europe and every resource to carry an owner tag. Assign both policies, watch a bad deployment get refused, and read the compliance summary the way Defender for Cloud would show it.',
    learn: ['Deny stops a non-compliant resource before it exists', 'Policies assigned high up flow down to every scope below', 'A compliance summary is the evidence behind a regulatory dashboard'],
    topics: ['azure-policy-security-controls', 'defender-for-cloud-standards-and-compliance'],
    tasks: [
      { text: 'Create **rg-sec-policy** in West Europe and list the built-in policy definitions you can assign.', cli: 'az group create -n rg-sec-policy -l westeurope && az policy definition list -o table', check: (s) => !!s.rg('rg-sec-policy') },
      { text: 'Assign **Allowed locations** (West Europe, North Europe) to the group, then try to create a storage account in **East US**.', cli: 'az policy assignment create -n eu-only --policy allowed-locations --params locations=westeurope,northeurope -g rg-sec-policy && az storage account create -n stsecus0424 -g rg-sec-policy -l eastus', check: (s) => ev(s, 'policy.assign', (d) => d.name === 'eu-only') && ev(s, 'policy.deny', (d) => lc(d.rg) === 'rg-sec-policy') },
      { text: 'Assign **Require a tag** (*owner*) at subscription scope, then create a storage account **without** the tag.', cli: 'az policy assignment create -n need-owner --policy require-tag --params tagName=owner && az storage account create -n stsecnotag0424 -g rg-sec-policy -l westeurope', check: (s) => ev(s, 'policy.assign', (d) => d.name === 'need-owner') && ev(s, 'policy.deny', (d) => String(d.reason).includes('owner')) },
      { text: 'Remove the tag policy so an account can exist, create **stsecok0424** in West Europe, then assign the tag policy again and read the **compliance summary**. Deny does not touch what already exists, so the account shows as non-compliant.', cli: 'az policy assignment delete -n need-owner && az storage account create -n stsecok0424 -g rg-sec-policy -l westeurope && az policy assignment create -n need-owner --policy require-tag --params tagName=owner && az policy state summarize', check: (s) => ev(s, 'storage.create', (d) => d.name === 'stsecok0424') && ev(s, 'policy.summary') },
    ],
    wrap: 'A Deny assignment refuses the request at deployment time, whichever tool sent it. Assigning at the subscription covers every resource group below it. A Deny policy never changes what already exists: those resources show up as non-compliant in the summary, which is the raw material for a regulatory compliance view.',
  },

  /* ------------------------------------------------ RBAC least privilege */
  {
    id: 'sec-id-rbac-least-privilege', title: 'Find and fix an overprivileged account', icon: '🎭', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'An audit found a contractor holding Owner on the whole subscription. Read the assignments, understand what the role can really do, remove it, and replace it with a job-function role on one resource group.',
    learn: ['Role assignments inherit downward, so subscription scope is the widest blast radius', 'Privileged administrator roles (Owner, Contributor, User Access Administrator) deserve a review', 'The fix is a narrower role at a narrower scope, assigned to a group where you can', 'Standing access is the problem PIM solves with eligible, time-limited roles'],
    topics: ['remediate-overprivileged-access', 'privileged-identity-management'],
    tasks: [
      { text: `Create **rg-sec-rbac** and the user **Kim Lee** (kim@${T}), then give Kim **Owner** on the whole subscription (the mistake).`, cli: `az group create -n rg-sec-rbac -l westeurope && az ad user create --display-name "Kim Lee" --user-principal-name kim@${T} --password "Contoso!2026x" && az role assignment create --assignee kim@${T} --role Owner`, check: (s) => !!s.rg('rg-sec-rbac') && ev(s, 'role.assign', (d) => d.role === 'Owner') },
      { text: 'Audit: list Kim\'s assignments **including inherited ones** on rg-sec-rbac.', cli: `az role assignment list --assignee kim@${T} --resource-group rg-sec-rbac --include-inherited -o table`, check: (s) => ev(s, 'adm.access.view', (d) => d.inherited && d.rows >= 1) },
      { text: 'Read what **Owner** and **Reader** are allowed to do.', cli: 'az role definition list --name Owner && az role definition list --name Reader', check: (s) => ev(s, 'adm.roledef.view', (d) => lc(d.name) === 'owner') && ev(s, 'adm.roledef.view', (d) => lc(d.name) === 'reader') },
      { text: 'Remove Kim\'s **subscription Owner** assignment.', cli: `az role assignment delete --assignee kim@${T} --role Owner`, check: (s) => ev(s, 'adm.role.remove', (d) => d.role === 'Owner' && d.removed >= 1) },
      { text: 'Give Kim **Contributor** on **rg-sec-rbac** only, then list again to confirm nothing is inherited from above.', cli: `az role assignment create --assignee kim@${T} --role Contributor --resource-group rg-sec-rbac && az role assignment list --assignee kim@${T} --resource-group rg-sec-rbac --include-inherited -o table`, check: (s) => ev(s, 'role.assign', (d) => d.role === 'Contributor') },
    ],
    wrap: 'Owner at subscription scope reaches every resource group and can hand out access. Auditing means listing assignments with inherited ones included, then replacing the wide role with the narrowest job-function role at the smallest scope. Privileged Identity Management goes one step further: the role becomes eligible and is activated for a few hours when needed, so there is no standing Owner to steal.',
  },

  /* ------------------------------------------------ Locks and backup protection */
  {
    id: 'sec-id-locks-backup', title: 'Locks and Azure Backup soft delete', icon: '🛟', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Ransomware crews delete backups before they encrypt anything. Lock the production group against deletion, make soft delete permanent on the vault, then delete a backup on purpose and bring it back.',
    learn: ['A CanNotDelete lock blocks deletes for everyone, Owners included', 'Always-on soft delete cannot be switched off once set', 'Deleted backup data stays recoverable for the soft-delete period', 'Multi-user authorization, immutability and customer-managed keys are the next layers'],
    topics: ['locks-and-backup-security'],
    tasks: [
      { text: 'Create **rg-sec-bk** (East US) with VM **vm-sec01**, then add a **CanNotDelete** lock and try to delete the group.', cli: 'az group create -n rg-sec-bk -l eastus && az vm create -g rg-sec-bk -n vm-sec01 --image Ubuntu2204 --generate-ssh-keys && az lock create -n no-delete -t CanNotDelete -g rg-sec-bk && az group delete -n rg-sec-bk --yes', check: (s) => ev(s, 'lock.create', (d) => d.level === 'CanNotDelete') && ev(s, 'delete.blocked', (d) => lc(d.rg) === 'rg-sec-bk') },
      { text: 'Create vault **rsv-sec-eus** and set soft delete to **AlwaysON** with **30** days of retention.', cli: 'az backup vault create -g rg-sec-bk -n rsv-sec-eus -l eastus && az backup vault backup-properties set -g rg-sec-bk -n rsv-sec-eus --soft-delete-feature-state AlwaysON --soft-delete-duration 30', check: (s) => ev(s, 'adm.rsv.props', (d) => d.name === 'rsv-sec-eus' && d.softDelete === 'AlwaysON' && d.softDays === 30) },
      { text: 'Protect vm-sec01 with the default policy, then try to switch soft delete **off**. It is refused.', cli: 'az backup protection enable-for-vm -g rg-sec-bk --vault-name rsv-sec-eus --vm vm-sec01 --policy-name DefaultPolicy && az backup vault backup-properties set -g rg-sec-bk -n rsv-sec-eus --soft-delete-feature-state Disable', check: (s) => ev(s, 'adm.backup.protect', (d) => d.vm === 'vm-sec01') },
      { text: 'Act as the attacker: stop protection and **delete the backup data**, then **undelete** it.', cli: 'az backup protection disable -g rg-sec-bk --vault-name rsv-sec-eus -c vm-sec01 -i vm-sec01 --backup-management-type AzureIaasVM --delete-backup-data true --yes && az backup protection undelete -g rg-sec-bk --vault-name rsv-sec-eus -c vm-sec01 -i vm-sec01 --backup-management-type AzureIaasVM --workload-type VM', check: (s) => ev(s, 'adm.backup.softdelete', (d) => d.item === 'vm-sec01') && ev(s, 'adm.backup.undelete', (d) => d.item === 'vm-sec01') },
    ],
    wrap: 'The lock stopped the resource group from being deleted by anyone. Always-on soft delete kept the deleted backup recoverable and could not be turned off, which is the control an attacker needs to get past. In production you would add multi-user authorization through a Resource Guard owned by a different team, and consider an immutable vault.',
  },

  /* ------------------------------------------------ Security as code */
  {
    id: 'sec-id-security-as-code', title: 'Security as code: policy first, then a Bicep deployment', icon: '🧾', level: 'Intermediate', minutes: 8, start: 'shell',
    intro: 'Guardrails belong in the repo and the subscription, not in someone\'s memory. Assign a policy, read the Bicep template, preview it with what-if and deploy it, then deploy again to prove nothing changes.',
    learn: ['What-if shows the change before you make it', 'Incremental deployments are repeatable', 'Azure Policy still applies to deployments that come from a template'],
    topics: ['security-as-code'],
    tasks: [
      { text: 'Create **rg-sec-iac** in West Europe and assign **Allowed locations** (West Europe) to it.', cli: 'az group create -n rg-sec-iac -l westeurope && az policy assignment create -n iac-eu-only --policy allowed-locations --params locations=westeurope -g rg-sec-iac', check: (s) => ev(s, 'policy.assign', (d) => d.name === 'iac-eu-only') },
      { text: 'Read the template, then preview the deployment with **what-if**.', cli: 'cat main.bicep && az deployment group what-if -g rg-sec-iac --template-file main.bicep', check: (s) => ev(s, 'bicep.view') && ev(s, 'deploy.whatif', (d) => d.changes > 0) },
      { text: 'Deploy the template, then deploy it **again** and count what changes.', cli: 'az deployment group create -g rg-sec-iac --template-file main.bicep && az deployment group create -g rg-sec-iac --template-file main.bicep', check: (s) => ev(s, 'deploy.create', (d) => d.created > 0) && ev(s, 'deploy.create', (d) => d.created === 0) },
    ],
    wrap: 'What-if previews a deployment, and an incremental deployment of the same file changes nothing the second time. Pair it with Azure Policy in the subscription and with IaC scanning in the pipeline, and a misconfiguration is caught before it reaches production.',
  },

  /* ------------------------------------------------ App registrations and consent */
  {
    id: 'sec-id-app-consent', title: 'App registration: consent, least privilege and no secret', icon: '🧩', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'A reporting app wants to read Files.Read.All as itself, with nobody signed in. Register it, see why that permission needs an admin, grant consent, then take the over-broad permission away and swap the client secret for a federated credential. Nothing here is real Azure; it is a practice tenant.',
    learn: ['Delegated permissions act as the user, application permissions act as the app', 'Application permissions always need admin consent, and a refused consent teaches the missing service principal', 'Remove a permission the app does not need before it becomes someone\'s problem', 'A federated credential means there is no secret to leak'],
    topics: ['app-registrations-and-consent'],
    tasks: [
      { text: 'Register **eats-reports** for **this organization only**.', cli: 'az ad app create --display-name eats-reports --sign-in-audience AzureADMyOrg', check: (s) => ev(s, 'sec.app.create', (d) => d.displayName === 'eats-reports' && d.audience === 'AzureADMyOrg') },
      { text: 'Request two Microsoft Graph permissions: **User.Read** as *delegated* (Scope) and **Files.Read.All** as *application* (Role). Read the note about the second one.', cli: 'az ad app permission add --id eats-reports --api 00000003-0000-0000-c000-000000000000 --api-permissions e1fe6dd8-ba31-4d61-89e7-88639da4683d=Scope 01d4889c-1287-42c6-ac1f-5d1e02578ef6=Role', check: (s) => ev(s, 'sec.app.permission', (d) => d.action === 'add' && d.permission === 'User.Read' && d.type === 'delegated') && ev(s, 'sec.app.permission', (d) => d.action === 'add' && d.permission === 'Files.Read.All' && d.type === 'application') },
      { text: 'Try **admin consent** now. It is refused: the app has no service principal in your tenant yet.', cli: 'az ad app permission admin-consent --id eats-reports', check: (s) => ev(s, 'cli', (d) => d.path === 'ad app permission admin-consent') && !ev(s, 'sec.app.consent') },
      { text: 'Create the **service principal**, grant the delegated **User.Read**, then give **admin consent** for the rest.', cli: 'az ad sp create --id eats-reports && az ad app permission grant --id eats-reports --api 00000003-0000-0000-c000-000000000000 --scope User.Read && az ad app permission admin-consent --id eats-reports', check: (s) => ev(s, 'sec.sp.create') && ev(s, 'sec.app.grant', (d) => d.scopes.includes('User.Read')) && ev(s, 'sec.app.consent', (d) => d.application >= 1 && d.broad) },
      { text: 'Does the reporting job really need every file in the tenant? **Remove Files.Read.All** (application) from the app and list what is left.', cli: 'az ad app permission delete --id eats-reports --api 00000003-0000-0000-c000-000000000000 --api-permissions 01d4889c-1287-42c6-ac1f-5d1e02578ef6 && az ad app permission list --id eats-reports -o table', check: (s) => ev(s, 'sec.app.permission', (d) => d.action === 'remove' && d.permission === 'Files.Read.All' && d.type === 'application') && ev(s, 'sec.app.permission.list') },
      { text: 'Create a **client secret** the old way and read the warning.', cli: 'az ad app credential reset --id eats-reports --years 1', check: (s) => ev(s, 'sec.app.credential', (d) => d.kind === 'secret') },
      { text: 'Do it properly: a **federated credential** so the GitHub Actions workflow signs in with no secret at all.', cli: 'az ad app federated-credential create --id eats-reports --parameters \'{"name":"gh-main","issuer":"https://token.actions.githubusercontent.com","subject":"repo:msdevbuild/eats:ref:refs/heads/main","audiences":["api://AzureADTokenExchange"]}\'', check: (s) => ev(s, 'sec.app.federated', (d) => d.name === 'gh-main' && /githubusercontent/.test(d.issuer)) },
    ],
    wrap: 'Application permissions act as the app, so a tenant admin has to approve them, and Files.Read.All as an application permission reads every file in the tenant. The consent step needed the service principal, which is the enterprise application. You removed the permission the job did not need and swapped the secret for a federated credential, so nothing sits in a pipeline variable waiting to leak. In the real portal you would also check who consented in the audit log and turn on the admin consent workflow.',
  },

  /* ------------------------------------------------ Key Vault network and purge protection */
  {
    id: 'sec-id-key-vault-hardening', title: 'Harden a Key Vault: firewall, purge protection, public access', icon: '🛡️', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'The orders database key lives in a vault that anyone on the internet can try to reach. Lock the firewall, let only your address through, turn on purge protection so a deleted secret cannot be wiped, then close public access completely. Practice tenant only, nothing real.',
    learn: ['The firewall default action Deny blocks callers even when RBAC would allow them', 'A network rule opens exactly one address instead of the whole internet', 'Purge protection stops anyone, an attacker included, from purging a deleted secret early', 'Public network access Disabled leaves only private endpoints and trusted services'],
    topics: ['key-vault-deploy-and-access'],
    tasks: [
      { text: 'Create **rg-sec-hard** and an RBAC vault **kv-contoso-hard01**, give yourself **Key Vault Administrator** and store **db-key**.', cli: `az group create -n rg-sec-hard -l eastus && az keyvault create -n kv-contoso-hard01 -g rg-sec-hard -l eastus --enable-rbac-authorization true && az role assignment create --assignee learner@msdevbuild.com --role "Key Vault Administrator" --scope ${id('rg-sec-hard', 'Microsoft.KeyVault/vaults', 'kv-contoso-hard01')} && az keyvault secret set --vault-name kv-contoso-hard01 -n db-key --value "orders-db-2026"`, check: (s) => ev(s, 'kv.create', (d) => d.name === 'kv-contoso-hard01') && ev(s, 'kv.secret', (d) => d.action === 'set' && d.vault === 'kv-contoso-hard01') },
      { text: 'Set the firewall **default action to Deny** (keep the trusted-services bypass), then read **db-key**. The firewall refuses you even though you hold the role.', cli: 'az keyvault update -n kv-contoso-hard01 --default-action Deny --bypass AzureServices && az keyvault secret show --vault-name kv-contoso-hard01 -n db-key', check: (s) => ev(s, 'sec.kv.update', (d) => d.defaultAction === 'Deny' && d.bypass === 'AzureServices') && ev(s, 'sec.kv.blocked', (d) => d.reason === 'firewall') },
      { text: 'Add a network rule for **only your address**, list the rules, then read the secret again.', cli: 'az keyvault network-rule add -n kv-contoso-hard01 --ip-address 203.0.113.25/32 && az keyvault network-rule list -n kv-contoso-hard01 -o table && az keyvault secret show --vault-name kv-contoso-hard01 -n db-key', check: (s) => ev(s, 'sec.kv.netrule', (d) => d.action === 'add' && d.allowsClient) && ev(s, 'kv.secret', (d) => d.action === 'show' && d.vault === 'kv-contoso-hard01') },
      { text: 'Turn on **purge protection**, delete **db-key**, then try to **purge** it. Purge is refused.', cli: 'az keyvault update -n kv-contoso-hard01 --enable-purge-protection true && az keyvault secret delete --vault-name kv-contoso-hard01 -n db-key && az keyvault secret purge --vault-name kv-contoso-hard01 -n db-key', check: (s) => ev(s, 'sec.kv.update', (d) => d.purgeProtection) && ev(s, 'sec.kv.delete', (d) => d.kind === 'secret' && d.purgeProtection) && ev(s, 'sec.kv.purge.blocked', (d) => d.name === 'db-key') },
      { text: '**Recover** the secret and read it back.', cli: 'az keyvault secret recover --vault-name kv-contoso-hard01 -n db-key && az keyvault secret show --vault-name kv-contoso-hard01 -n db-key', check: (s) => ev(s, 'sec.kv.recover', (d) => d.name === 'db-key') },
      { text: 'Close the front door: set **public network access to Disabled** and try to read the secret from here.', cli: 'az keyvault update -n kv-contoso-hard01 --public-network-access Disabled && az keyvault secret show --vault-name kv-contoso-hard01 -n db-key', check: (s) => ev(s, 'sec.kv.update', (d) => d.publicAccess === 'Disabled') && ev(s, 'sec.kv.blocked', (d) => d.reason === 'publicAccess') },
    ],
    wrap: 'Three layers sit on top of RBAC. The firewall decides who can even reach the vault, purge protection means a deleted secret stays recoverable for the whole retention period, and disabling public access leaves only private endpoints. Your refused reads in tasks 2 and 6 are exactly why a private endpoint and DNS come next in a real design. Purge protection cannot be switched off again, so turn it on deliberately.',
  },

  /* ------------------------------------------------ Keys, rotation, expiry, certificates */
  {
    id: 'sec-id-key-vault-keys', title: 'Keys, rotation, expiry and certificates in Key Vault', icon: '🗝️', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Key Vault holds three kinds of object, and each has its own way to go stale. Create an RSA key with a rotation policy, give a secret an expiry date, issue a certificate from the default policy, then delete one and bring it back.',
    learn: ['Keys never leave the vault; you ask it to sign or wrap', 'A rotation policy rotates on a schedule and notifies before expiry', 'An expiry date on a secret is the reminder that someone must rotate it', 'A certificate policy sets the issuer, key and renewal in one place'],
    topics: ['key-vault-keys-secrets-certificates'],
    tasks: [
      { text: 'Create **rg-sec-keys**, the RBAC vault **kv-contoso-keys01** and give yourself **Key Vault Administrator**.', cli: `az group create -n rg-sec-keys -l eastus && az keyvault create -n kv-contoso-keys01 -g rg-sec-keys -l eastus --enable-rbac-authorization true && az role assignment create --assignee learner@msdevbuild.com --role "Key Vault Administrator" --scope ${id('rg-sec-keys', 'Microsoft.KeyVault/vaults', 'kv-contoso-keys01')}`, check: (s) => ev(s, 'kv.create', (d) => d.name === 'kv-contoso-keys01') && ev(s, 'role.assign', (d) => d.role === 'Key Vault Administrator') },
      { text: 'Try a **1024-bit** RSA key. Key Vault refuses it.', cli: 'az keyvault key create --vault-name kv-contoso-keys01 -n orders-cmk --kty RSA --size 1024', check: (s) => ev(s, 'cli', (d) => /--size 1024/.test(d.line)) && !ev(s, 'sec.kv.key') },
      { text: 'Create the key **orders-cmk** as **RSA 3072**.', cli: 'az keyvault key create --vault-name kv-contoso-keys01 -n orders-cmk --kty RSA --size 3072', check: (s) => ev(s, 'sec.kv.key', (d) => d.name === 'orders-cmk' && d.kty === 'RSA' && d.size === 3072) },
      { text: 'Set a **rotation policy**: rotate **90 days** after creation, notify **30 days** before expiry, keys expire after **2 years**.', cli: 'az keyvault key rotation-policy update --vault-name kv-contoso-keys01 -n orders-cmk --value \'{"lifetimeActions":[{"trigger":{"timeAfterCreate":"P90D"},"action":{"type":"Rotate"}},{"trigger":{"timeBeforeExpiry":"P30D"},"action":{"type":"Notify"}}],"attributes":{"expiryTime":"P2Y"}}\'', check: (s) => ev(s, 'sec.kv.rotation', (d) => d.rotateAfterDays === 90 && d.notify && d.expiryDays >= 700) },
      { text: 'Store the secret **api-token** and give it an **expiry date** so someone is reminded to rotate it.', cli: 'az keyvault secret set --vault-name kv-contoso-keys01 -n api-token --value "tok-2026" && az keyvault secret set-attributes --vault-name kv-contoso-keys01 -n api-token --expires 2027-03-31T00:00:00Z', check: (s) => ev(s, 'sec.kv.secret.attrs', (d) => d.name === 'api-token' && !!d.expires) },
      { text: 'Issue the certificate **eats-tls** from a policy: self-signed, 12 months, **auto-renew**.', cli: 'az keyvault certificate create --vault-name kv-contoso-keys01 -n eats-tls --policy \'{"issuerParameters":{"name":"Self"},"keyProperties":{"exportable":true,"keySize":2048,"keyType":"RSA","reuseKey":true},"lifetimeActions":[{"action":{"actionType":"AutoRenew"},"trigger":{"lifetimePercentage":80}}],"secretProperties":{"contentType":"application/x-pkcs12"},"x509CertificateProperties":{"subject":"CN=eats.msdevbuild.com","validityInMonths":12}}\'', check: (s) => ev(s, 'sec.kv.cert', (d) => d.name === 'eats-tls' && d.autoRenew && d.validityMonths === 12) },
      { text: 'Someone deletes **api-token** by mistake. List the deleted secrets and **recover** it.', cli: 'az keyvault secret delete --vault-name kv-contoso-keys01 -n api-token && az keyvault secret list-deleted --vault-name kv-contoso-keys01 -o table && az keyvault secret recover --vault-name kv-contoso-keys01 -n api-token', check: (s) => ev(s, 'sec.kv.delete', (d) => d.name === 'api-token') && ev(s, 'sec.kv.recover', (d) => d.name === 'api-token') },
    ],
    wrap: 'Keys, secrets and certificates all expire, and each has a control for it: a rotation policy for keys, an expiry date for secrets and a renewal action in the certificate policy. Soft delete turned your mistaken delete into a recover. The 1024-bit key was refused because short RSA keys are not accepted; 2048 is the floor and 3072 is a sensible choice for a key that protects data for years.',
  },

  /* ------------------------------------------------ Defender for Key Vault */
  {
    id: 'sec-id-defender-key-vault', title: 'Defender for Key Vault and the audit log behind it', icon: '🔔', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Defender for Key Vault flags unusual access, but it can only judge what it can see. Turn the plan on, send the vault\'s AuditEvent log to a workspace, cause a refused read, and find it in the log. Practice tenant only.',
    learn: ['Defender for Key Vault is a paid plan switched on per subscription', 'The AuditEvent log is the raw record of every call, including the refused ones', 'A diagnostic setting is what sends that log to Log Analytics', 'A burst of Forbidden results is what an alert is built from'],
    topics: ['defender-for-key-vault-and-secret-scanning'],
    tasks: [
      { text: 'Create **rg-sec-def**, the vault **kv-contoso-def01** and the workspace **law-sec-kv01**.', cli: 'az group create -n rg-sec-def -l eastus && az keyvault create -n kv-contoso-def01 -g rg-sec-def -l eastus --enable-rbac-authorization true && az monitor log-analytics workspace create -g rg-sec-def -n law-sec-kv01', check: (s) => ev(s, 'kv.create', (d) => d.name === 'kv-contoso-def01') && !!s.res.some((r) => r.type === 'law' && r.name === 'law-sec-kv01') },
      { text: 'Turn on **Defender for Key Vault** (plan *KeyVaults*, tier Standard).', cli: 'az security pricing create -n KeyVaults --tier standard', check: (s) => ev(s, 'sec.pricing', (d) => d.name === 'KeyVaults' && d.tier === 'Standard') },
      { text: 'Send the vault\'s **AuditEvent** log to the workspace with a diagnostic setting.', cli: `az monitor diagnostic-settings create -n kv-audit --resource ${id('rg-sec-def', 'Microsoft.KeyVault/vaults', 'kv-contoso-def01')} --workspace law-sec-kv01 --logs '[{"category":"AuditEvent","enabled":true}]'`, check: (s) => ev(s, 'adm.diag', (d) => d.type === 'kv' && d.name === 'kv-audit' && d.logs.includes('AuditEvent')) },
      { text: 'Act like the intruder: try to **set a secret** without any data role. It is refused, and that refusal is now logged.', cli: 'az keyvault secret set --vault-name kv-contoso-def01 -n probe --value x', check: (s) => ev(s, 'kv.denied', (d) => d.vault === 'kv-contoso-def01') },
      { text: 'Find the **Forbidden** calls in the workspace.', cli: 'az monitor log-analytics query -w law-sec-kv01 --analytics-query "AzureDiagnostics | where Category == \'AuditEvent\' | where ResultType == \'Forbidden\'"', check: (s) => ev(s, 'adm.kql', (d) => d.table === 'azurediagnostics') },
    ],
    wrap: 'Defender for Key Vault is switched on per subscription, and the diagnostic setting is what gives you the evidence trail in Log Analytics. A single Forbidden is normal; a burst from an address that never touched the vault before is what an alert fires on. Always send AuditEvent somewhere you can query, because the alert tells you something happened and the log tells you what.',
  },

  /* ------------------------------------------------ Custom roles */
  {
    id: 'sec-id-custom-role', title: 'Build a custom role instead of handing out Contributor', icon: '🧰', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'The support team only needs to look at VMs and restart them, but the quick fix was Contributor on the whole group. Write a custom role that does exactly that, hand it to one person on one resource group, and learn why a role in use cannot be deleted. Practice tenant only.',
    learn: ['A custom role is JSON: Actions, NotActions, DataActions and AssignableScopes', 'Start from what the job needs, not from a built-in that is close', 'A custom role cannot be assignable at the root scope', 'You cannot delete a role while someone still holds it'],
    topics: ['rbac-built-in-and-custom-roles', 'remediate-overprivileged-access'],
    tasks: [
      { text: `Create **rg-sec-custom** and the user **Sam Ortiz** (sam@${T}).`, cli: `az group create -n rg-sec-custom -l westeurope && az ad user create --display-name "Sam Ortiz" --user-principal-name sam@${T} --password "Contoso!2026x"`, check: (s) => !!s.rg('rg-sec-custom') && ev(s, 'user.create', (d) => /^sam@/i.test(d.upn)) },
      { text: 'Try a role that is assignable at the **root scope** "/". It is refused.', cli: 'az role definition create --role-definition \'{"Name":"VM Support (Eats)","Description":"View and restart VMs.","Actions":["Microsoft.Compute/virtualMachines/read"],"AssignableScopes":["/"]}\'', check: (s) => ev(s, 'cli', (d) => d.path === 'role definition create') && !ev(s, 'sec.role.def') },
      { text: `Create **VM Support (Eats)**: read, start, restart and deallocate VMs, nothing more, assignable on the subscription.`, cli: `az role definition create --role-definition '{"Name":"VM Support (Eats)","Description":"View, start, restart and stop VMs. Cannot create, delete or change them.","Actions":["Microsoft.Compute/virtualMachines/read","Microsoft.Compute/virtualMachines/start/action","Microsoft.Compute/virtualMachines/restart/action","Microsoft.Compute/virtualMachines/deallocate/action","Microsoft.Resources/subscriptions/resourceGroups/read"],"NotActions":[],"DataActions":[],"AssignableScopes":["/subscriptions/${SUB_ID}"]}'`, check: (s) => ev(s, 'sec.role.def', (d) => d.action === 'create' && d.name === 'VM Support (Eats)' && !d.wildcard && d.actions.length >= 4) },
      { text: 'List only your **custom roles**, then assign the role to Sam on **rg-sec-custom**.', cli: `az role definition list --custom-role-only -o table && az role assignment create --assignee sam@${T} --role "VM Support (Eats)" --resource-group rg-sec-custom`, check: (s) => ev(s, 'sec.role.def.list', (d) => d.customOnly) && ev(s, 'adm.role.assign', (d) => d.role === 'VM Support (Eats)') },
      { text: 'Try to **delete** the role while Sam still holds it. It is refused.', cli: 'az role definition delete --name "VM Support (Eats)"', check: (s) => ev(s, 'cli', (d) => d.path === 'role definition delete') && !ev(s, 'sec.role.def', (d) => d.action === 'delete') },
      { text: 'Remove Sam\'s assignment first, then delete the role.', cli: `az role assignment delete --assignee sam@${T} --role "VM Support (Eats)" --resource-group rg-sec-custom && az role definition delete --name "VM Support (Eats)"`, check: (s) => ev(s, 'sec.role.def', (d) => d.action === 'delete') },
    ],
    wrap: 'A custom role is just a list of operations. This one lets support see and restart VMs and cannot create, delete or hand out access, which is far less than Contributor. Roles cannot be assignable at the root, and they cannot be deleted while assigned, so retire them in the order assignment first, definition second. Review custom roles on a schedule too: the one nobody uses is the one an attacker would like to find with a wildcard in it.',
  },
];
