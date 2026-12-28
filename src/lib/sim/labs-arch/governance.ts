/** AZ-305 "governance" practice labs. Lab ids start arc-. Every task's cli hint must complete it when run as written, in order. */
import { SUB_ID, type Sim } from '../engine';
import type { Lab } from '../labs';

export const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));

const lc = (x?: string) => (x ?? '').toLowerCase();
const T = 'msdevbuild.onmicrosoft.com';
const ME = 'learner@msdevbuild.com';
/** The command was run (whether or not it was refused), with this text in the line. */
const tried = (s: Sim, path: string, ...parts: RegExp[]) => ev(s, 'cli', (d) => d.path === path && parts.every((r) => r.test(d.line ?? '')));
const ran = (s: Sim, path: string) => ev(s, 'cli', (d) => d.path === path);
const rid = (rg: string, provider: string, name: string) => `/subscriptions/${SUB_ID}/resourceGroups/${rg}/providers/${provider}/${name}`;
const KV = 'Microsoft.KeyVault/vaults';
const VM = 'Microsoft.Compute/virtualMachines';
const ST = 'Microsoft.Storage/storageAccounts';
const MG = '/providers/Microsoft.Management/managementGroups';
const AUDIT = `'[{"categoryGroup":"audit","enabled":true}]'`;
const TABLE = 'monitor log-analytics workspace table';
const WS = '-g rg-arc-logs --workspace-name law-contoso-central';

export const LABS: Lab[] = [
  {
    id: 'arc-logging-workspace', title: 'Design the log store: one workspace, the right table plans', icon: '📊', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Contoso wants one place for logs. Security events must be searchable for seven years, chatty debug logs must be cheap, and nobody may lose the ability to alert on security data. Build it, and watch the two wrong designs get refused.',
    learn: ['Why one Log Analytics workspace is the starting point', 'Analytics and Basic table plans', 'Analytics retention versus total retention'],
    topics: ['design-logging-solution'],
    tasks: [
      { text: 'Create **rg-arc-logs** in East US and one central workspace **law-contoso-central**.', cli: 'az group create -n rg-arc-logs -l eastus && az monitor log-analytics workspace create -g rg-arc-logs -n law-contoso-central', check: (s) => ev(s, 'law.create', (d) => d.name === 'law-contoso-central') },
      { text: 'Developers want verbose debug logs kept cheaply for 90 days. Create the custom table **AppDebug_CL** on the **Basic** plan.', cli: `az ${TABLE} create ${WS} -n AppDebug_CL --plan Basic --columns TimeGenerated=datetime Message=string --total-retention-time 90`, check: (s) => ev(s, 'sec.table', (d) => d.name === 'AppDebug_CL' && d.plan === 'Basic' && d.total === 90) },
      { text: 'Someone proposes putting **SecurityEvent** on Basic too, to save money. Try it and read the refusal.', cli: `az ${TABLE} update ${WS} -n SecurityEvent --plan Basic`, check: (s) => tried(s, `${TABLE} update`, /SecurityEvent/, /Basic/i) && !ev(s, 'sec.table', (d) => d.name === 'SecurityEvent' && d.plan === 'Basic') },
      { text: 'Auditors need **SecurityEvent** for 7 years, with 90 days of interactive queries. Set both retention values.', cli: `az ${TABLE} update ${WS} -n SecurityEvent --retention-time 90 --total-retention-time 2556`, check: (s) => ev(s, 'sec.table', (d) => d.name === 'SecurityEvent' && d.retention === 90 && d.total === 2556) },
      { text: 'Now try a total retention **shorter** than the interactive one. It\'s refused.', cli: `az ${TABLE} update ${WS} -n SecurityEvent --retention-time 90 --total-retention-time 30`, check: (s) => tried(s, `${TABLE} update`, /--total-retention-time 30\b/) && !ev(s, 'sec.table', (d) => d.name === 'SecurityEvent' && d.total === 30) },
      { text: 'List the tables and check the plan and retention of each.', cli: `az ${TABLE} list ${WS} -o table`, check: (s) => ran(s, `${TABLE} list`) },
    ],
    wrap: 'Start with one workspace and add more only for a real reason, such as data residency, a separate security team or split billing that a query can\'t give you. The table plan is the cost lever inside it: Analytics for data you alert on, Basic or Auxiliary for noisy data you rarely read. Total retention keeps old data cheaply; you get it back with a search job.',
  },
  {
    id: 'arc-log-routing', title: 'Route logs: workspace, archive, SIEM and data collection rules', icon: '🔀', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Key Vault audit logs must be queried, archived and streamed to a third-party SIEM. Guest logs from a VM must arrive too. Choose the right pipe for each, and hit two designs that don\'t work.',
    learn: ['Diagnostic settings and their three destinations', 'Same-region rule for storage and Event Hubs', 'Data collection rules for guest data', 'Exporting the activity log'],
    topics: ['design-log-routing'],
    tasks: [
      { text: 'Create **rg-arc-route** in East US with a key vault **kv-arc-route01**, a workspace **law-route**, a VM **vm-app01** and a storage account **stroutearchive01**.', cli: 'az group create -n rg-arc-route -l eastus && az keyvault create -g rg-arc-route -n kv-arc-route01 && az monitor log-analytics workspace create -g rg-arc-route -n law-route && az vm create -g rg-arc-route -n vm-app01 --image Ubuntu2204 --size Standard_B1s --generate-ssh-keys && az storage account create -g rg-arc-route -n stroutearchive01 --sku Standard_LRS', check: (s) => ev(s, 'vm.create', (d) => d.name === 'vm-app01') && ev(s, 'storage.create', (d) => d.name === 'stroutearchive01') },
      { text: 'Try to collect **guest logs** from the VM with a diagnostic setting. It\'s refused: find out why.', cli: `az monitor diagnostic-settings create --name vm-logs --resource ${rid('rg-arc-route', VM, 'vm-app01')} --workspace law-route --logs ${AUDIT}`, check: (s) => ev(s, 'adm.blocked', (d) => d.what === 'diag') },
      { text: 'A colleague archives to a storage account in **West Europe**. Create it and try. It\'s refused too.', cli: `az storage account create -g rg-arc-route -n strouteeurope01 -l westeurope && az monitor diagnostic-settings create --name kv-archive-eu --resource ${rid('rg-arc-route', KV, 'kv-arc-route01')} --storage-account strouteeurope01 --logs ${AUDIT}`, check: (s) => tried(s, 'monitor diagnostic-settings create', /strouteeurope01/) && !ev(s, 'adm.diag', (d) => d.name === 'kv-archive-eu') },
      { text: 'One setting, three destinations: send the vault\'s **audit** logs to the workspace, the East US storage account and an event hub for the SIEM.', cli: `az monitor diagnostic-settings create --name kv-audit --resource ${rid('rg-arc-route', KV, 'kv-arc-route01')} --workspace law-route --storage-account stroutearchive01 --event-hub siem-hub --event-hub-rule RootManageSharedAccessKey --logs ${AUDIT}`, check: (s) => ev(s, 'adm.diag', (d) => d.name === 'kv-audit' && ['workspace', 'storage', 'eventHub'].every((k) => d.dest.includes(k))) },
      { text: 'Send the subscription **activity log** to the workspace as well.', cli: `az monitor diagnostic-settings subscription create --name sub-activity --location eastus --workspace law-route --logs '[{"category":"Administrative","enabled":true},{"category":"Security","enabled":true},{"category":"Policy","enabled":true}]'`, check: (s) => ev(s, 'adm.diag', (d) => d.resource === 'subscription' && d.workspace === 'law-route') },
      { text: 'For the guest data, create a **data collection rule** and associate it with vm-app01.', cli: `az monitor data-collection rule create -g rg-arc-route -n dcr-guest --location eastus --rule-file dcr.json --workspace law-route && az monitor data-collection rule association create --name dcra-app01 --rule-id ${rid('rg-arc-route', 'Microsoft.Insights/dataCollectionRules', 'dcr-guest')} --resource ${rid('rg-arc-route', VM, 'vm-app01')}`, check: (s) => ev(s, 'adm.dcr.assoc', (d) => d.vm === 'vm-app01' && d.dcr === 'dcr-guest') },
    ],
    wrap: 'Diagnostic settings move platform logs: workspace to query, storage to archive, Event Hubs to stream out. Storage and event hubs must be in the resource\'s region. Guest data is a different pipe: the Azure Monitor Agent plus a data collection rule.',
  },
  {
    id: 'arc-monitoring', title: 'Design monitoring: app telemetry, alerts and who gets told', icon: '🔔', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'The shop team wants to know when the app fails and when the VM runs hot, without writing three notification lists. Build it on one action group.',
    learn: ['Workspace-based Application Insights', 'Metric alerts versus log search alerts', 'One action group, many rules'],
    topics: ['design-monitoring-solution'],
    tasks: [
      { text: 'Create **rg-arc-mon** in East US with a VM **vm-shop01**.', cli: 'az group create -n rg-arc-mon -l eastus && az vm create -g rg-arc-mon -n vm-shop01 --image Ubuntu2204 --size Standard_B1s --generate-ssh-keys', check: (s) => ev(s, 'vm.create', (d) => d.name === 'vm-shop01') },
      { text: 'Create Application Insights pointing at a workspace that **doesn\'t exist yet**. Read the error.', cli: 'az monitor app-insights component create -g rg-arc-mon --app appi-shop -l eastus --workspace law-shop', check: (s) => tried(s, 'monitor app-insights component create', /law-shop/) && !ev(s, 'appi.create') },
      { text: 'Create the workspace **law-shop**, then the Application Insights resource on top of it.', cli: 'az monitor log-analytics workspace create -g rg-arc-mon -n law-shop && az monitor app-insights component create -g rg-arc-mon --app appi-shop -l eastus --workspace law-shop', check: (s) => ev(s, 'appi.create', (d) => d.name === 'appi-shop') },
      { text: 'Create one **action group** that emails the on-call address.', cli: 'az monitor action-group create -g rg-arc-mon -n ag-oncall --short-name oncall --action email ops ops@contoso.com', check: (s) => ev(s, 'adm.ag', (d) => d.name === 'ag-oncall') },
      { text: 'Add a **metric alert** for CPU above 80% on the VM, wired to the action group.', cli: `az monitor metrics alert create -g rg-arc-mon -n vm-cpu-high --scopes ${rid('rg-arc-mon', VM, 'vm-shop01')} --condition "avg Percentage CPU > 80" --action ag-oncall`, check: (s) => ev(s, 'adm.alert', (d) => d.name === 'vm-cpu-high' && d.actionGroups.includes('ag-oncall')) },
      { text: 'Add a **log search alert** that counts failed requests in Application Insights.', cli: `az monitor scheduled-query create -g rg-arc-mon -n failed-requests --scopes ${rid('rg-arc-mon', 'Microsoft.Insights/components', 'appi-shop')} --condition "count 'Failed' > 5" --condition-query "Failed=requests | where success == false"`, check: (s) => ev(s, 'logalert.create', (d) => d.name === 'failed-requests') },
    ],
    wrap: 'Metrics are cheap and fast, so use a metric alert when a number is enough. Use a log search alert when you need a query. Both hand off to action groups, so you change the on-call list in one place.',
  },
  {
    id: 'arc-signin-identity', title: 'Design sign-in: MFA for staff, guests for partners', icon: '🪪', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Staff need MFA on every sign-in and Fabrikam partners need access without a new password. Test a policy that looks right but misses the requirement, then fix it.',
    learn: ['Testing Conditional Access with what-if', 'B2B guests keep their own credentials', 'What you manage for a guest and what you don\'t'],
    topics: ['design-authentication-solution', 'design-identity-management'],
    tasks: [
      { text: `Create **Ana Silva** (ana@${T}), a group **Contoso-Staff**, and add her.`, cli: `az ad user create --display-name "Ana Silva" --user-principal-name ana@${T} --password "Contoso!2026x" && az ad group create --display-name Contoso-Staff --mail-nickname contoso-staff && az ad group member add --group Contoso-Staff --member-id ana@${T}`, check: (s) => ev(s, 'group.member', (d) => d.group === 'Contoso-Staff') },
      { text: 'A first draft asks for MFA only **outside the office**. Run what-if for Ana **in the office**. The requirement is missed.', cli: `az ad conditional-access create -n mfa-outside --users Contoso-Staff --location outside-office --grant mfa && az ad conditional-access what-if --user ana@${T} --location office`, check: (s) => ev(s, 'ca.whatif', (d) => d.location === 'office' && d.decision !== 'Require MFA') },
      { text: 'Replace it with MFA for **every** staff sign-in and test again.', cli: `az ad conditional-access create -n mfa-staff --users Contoso-Staff --grant mfa && az ad conditional-access what-if --user ana@${T} --location office`, check: (s) => ev(s, 'ca.whatif', (d) => d.location === 'office' && d.decision === 'Require MFA') },
      { text: 'Invite **priya@fabrikam.com** as a guest and put her in a new group **Partner-Access**.', cli: 'az ad guest invite --email priya@fabrikam.com && az ad group create --display-name Partner-Access --mail-nickname partner-access && az ad group member add --group Partner-Access --member-id priya@fabrikam.com', check: (s) => ev(s, 'group.member', (d) => d.group === 'Partner-Access') },
      { text: 'Try to reset the guest\'s password from your tenant. It\'s refused: her company owns that password.', cli: 'az ad sspr reset --user priya@fabrikam.com', check: (s) => ev(s, 'adm.sspr.reset', (d) => d.reason === 'guest') },
      { text: 'List the users and compare the **UserType** values.', cli: 'az ad user list -o table', check: (s) => ran(s, 'ad user list') },
    ],
    wrap: 'Conditional Access is where you express sign-in requirements, and what-if is how you prove them before anyone is locked out. A B2B guest signs in with their own organisation\'s credentials; you decide what they can reach, not how their password works.',
  },
  {
    id: 'arc-resource-authz', title: 'Authorize people and apps with RBAC and managed identity', icon: '🎭', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'The app team needs to run one app, auditors need to read everything, and the app needs a secret without a password in its settings.',
    learn: ['Assigning roles to groups at the narrowest scope that works', 'Contributor can\'t grant access', 'Managed identity plus a data role', 'Owner is not a data role'],
    topics: ['design-azure-resource-authorization'],
    tasks: [
      { text: `Create the management group **mg-contoso** (move the subscription under it), the resource group **rg-arc-shop**, and **App-Ops** with Ben (ben@${T}) in it.`, cli: `az account management-group create --name mg-contoso && az account management-group subscription add --name mg-contoso --subscription "Learning subscription (simulated)" && az group create -n rg-arc-shop -l eastus && az ad user create --display-name "Ben Okafor" --user-principal-name ben@${T} --password "Contoso!2026x" && az ad group create --display-name App-Ops --mail-nickname app-ops && az ad group member add --group App-Ops --member-id ben@${T}`, check: (s) => ev(s, 'mg.sub', (d) => d.mg === 'mg-contoso') && ev(s, 'group.member', (d) => d.group === 'App-Ops') },
      { text: 'Give **App-Ops** Contributor on **rg-arc-shop** only.', cli: 'az role assignment create --assignee App-Ops --role Contributor --resource-group rg-arc-shop', check: (s) => ev(s, 'role.assign', (d) => d.role === 'Contributor' && d.scope === 'rg/rg-arc-shop') },
      { text: 'Sign in as Ben and try to give himself **Owner**. It\'s blocked.', cli: `az login --username ben@${T} && az role assignment create --assignee ben@${T} --role Owner --resource-group rg-arc-shop`, check: (s) => ev(s, 'rbac.denied', (d) => d.action === 'authorize') },
      { text: 'Sign back in. Create a web app with a **managed identity** and a vault **kv-arc-shop01**.', cli: 'az logout && az appservice plan create -g rg-arc-shop -n plan-arc-shop --sku B1 --is-linux && az webapp create -g rg-arc-shop -n app-arc-shop01 -p plan-arc-shop --runtime "NODE:22-lts" && az webapp identity assign -g rg-arc-shop -n app-arc-shop01 && az keyvault create -g rg-arc-shop -n kv-arc-shop01', check: (s) => ev(s, 'identity.assign', (d) => d.name === 'app-arc-shop01') && ev(s, 'kv.create', (d) => d.name === 'kv-arc-shop01') },
      { text: 'You own the subscription, so try to save a secret. It fails: **Owner** isn\'t a data role.', cli: 'az keyvault secret set --vault-name kv-arc-shop01 -n db-password --value "S3cret!"', check: (s) => ev(s, 'kv.denied', (d) => d.vault === 'kv-arc-shop01') },
      { text: 'Give the app\'s identity **Key Vault Secrets User** on that one vault.', cli: `az role assignment create --assignee-object-id $(az webapp identity show -g rg-arc-shop -n app-arc-shop01 --query principalId -o tsv) --role "Key Vault Secrets User" --scope ${rid('rg-arc-shop', KV, 'kv-arc-shop01')}`, check: (s) => ev(s, 'role.assign', (d) => d.role === 'Key Vault Secrets User' && d.scopeName === 'kv-arc-shop01') },
    ],
    wrap: 'Assign roles to groups, at the narrowest scope that does the job. Management and data are separate: managing a vault doesn\'t let you read what\'s in it. A managed identity gives an app an identity with no secret to store or rotate.',
  },
  {
    id: 'arc-onprem-access', title: 'Publish an on-premises app without opening the firewall', icon: '🏢', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Payroll runs on a server in the office and remote staff need it with MFA. Application proxy has no Azure CLI, so you build the parts that do: the access group, the app registration, the connector server\'s network rules and the sign-in policy.',
    learn: ['A private network connector only makes outbound connections', 'Access by group', 'MFA comes from Conditional Access, not the old app'],
    topics: ['design-on-premises-authorization'],
    tasks: [
      { text: `Create the group **Payroll-Users** with **Meera** (meera@${T}) in it, and register the app **Payroll on-premises**.`, cli: `az ad user create --display-name "Meera Nair" --user-principal-name meera@${T} --password "Contoso!2026x" && az ad group create --display-name Payroll-Users --mail-nickname payroll-users && az ad group member add --group Payroll-Users --member-id meera@${T} && az ad app create --display-name "Payroll on-premises"`, check: (s) => ev(s, 'group.member', (d) => d.group === 'Payroll-Users') && ev(s, 'sec.app.create', (d) => d.displayName === 'Payroll on-premises') },
      { text: 'Create **rg-arc-connector** with a server **vm-connector01** that stands in for the connector host, and an NSG **nsg-connector**.', cli: 'az group create -n rg-arc-connector -l eastus && az vm create -g rg-arc-connector -n vm-connector01 --image Win2022Datacenter --size Standard_B2s --admin-username azureuser --admin-password "Contoso!2026x" && az network nsg create -g rg-arc-connector -n nsg-connector', check: (s) => ev(s, 'vm.create', (d) => d.name === 'vm-connector01') && ran(s, 'network nsg create') },
      { text: 'The connector needs **no inbound** ports. Add a rule that denies all inbound traffic from the internet.', cli: `az network nsg rule create -g rg-arc-connector --nsg-name nsg-connector -n DenyInternetIn --priority 200 --direction Inbound --access Deny --protocol "*" --source-address-prefixes Internet --destination-port-ranges "*"`, check: (s) => tried(s, 'network nsg rule create', /DenyInternetIn/, /Deny/) },
      { text: 'Test a remote sign-in for Meera before any policy exists. No MFA: the requirement is missed.', cli: `az ad conditional-access what-if --user meera@${T} --location unknown-country --device personal`, check: (s) => ev(s, 'ca.whatif', (d) => d.decision !== 'Require MFA') },
      { text: 'Require MFA for **Payroll-Users** and test again.', cli: `az ad conditional-access create -n payroll-mfa --users Payroll-Users --grant mfa && az ad conditional-access what-if --user meera@${T} --location unknown-country --device personal`, check: (s) => ev(s, 'ca.whatif', (d) => d.decision === 'Require MFA') },
    ],
    wrap: 'Application proxy puts Microsoft Entra ID in front of an old web app: pre-authentication, Conditional Access and MFA in the cloud, then the connector reaches the server from inside. Because the connector dials out, the firewall stays closed inbound.',
  },
  {
    id: 'arc-key-vault', title: 'Design a vault: RBAC, purge protection, rotation and no public access', icon: '🔑', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'A new vault must survive a mistake or an attacker, rotate its key and be closed to the internet. Build it and try to weaken it.',
    learn: ['Azure RBAC for the data plane', 'Purge protection can\'t be switched off', 'Key rotation policy', 'Disabling public access'],
    topics: ['design-secrets-keys-certificates'],
    tasks: [
      { text: 'Create **rg-arc-kv** and the vault **kv-arc-design01** using Azure RBAC.', cli: 'az group create -n rg-arc-kv -l eastus && az keyvault create -g rg-arc-kv -n kv-arc-design01 --enable-rbac-authorization true', check: (s) => ev(s, 'kv.create', (d) => d.name === 'kv-arc-design01' && d.rbac) },
      { text: 'Give yourself **Key Vault Administrator** on the vault.', cli: `az role assignment create --assignee ${ME} --role "Key Vault Administrator" --scope ${rid('rg-arc-kv', KV, 'kv-arc-design01')}`, check: (s) => ev(s, 'role.assign', (d) => d.role === 'Key Vault Administrator') },
      { text: 'Store a secret, then create an **RSA key** called **cmk-orders**.', cli: 'az keyvault secret set --vault-name kv-arc-design01 -n api-key --value "demo-only" && az keyvault key create --vault-name kv-arc-design01 -n cmk-orders --kty RSA --size 3072', check: (s) => ev(s, 'kv.secret', (d) => d.action === 'set') && ev(s, 'sec.kv.key', (d) => d.name === 'cmk-orders') },
      { text: 'Turn on **purge protection**.', cli: 'az keyvault update --name kv-arc-design01 --enable-purge-protection true', check: (s) => ev(s, 'sec.kv.update', (d) => d.purgeProtection) },
      { text: 'Now try to turn it off again. It\'s refused, which is the point.', cli: 'az keyvault update --name kv-arc-design01 --enable-purge-protection false', check: (s) => tried(s, 'keyvault update', /--enable-purge-protection false/) },
      { text: 'Add a **rotation policy**: rotate 30 days before a 1-year expiry.', cli: `az keyvault key rotation-policy update --vault-name kv-arc-design01 -n cmk-orders --value '{"lifetimeActions":[{"trigger":{"timeBeforeExpiry":"P30D"},"action":{"type":"Rotate"}}],"attributes":{"expiryTime":"P1Y"}}'`, check: (s) => ev(s, 'sec.kv.rotation', (d) => d.key === 'cmk-orders') },
      { text: 'Close the public endpoint.', cli: 'az keyvault update --name kv-arc-design01 --public-network-access Disabled', check: (s) => ev(s, 'sec.kv.update', (d) => d.publicAccess === 'Disabled') },
    ],
    wrap: 'Soft delete and purge protection protect what you store, RBAC controls who reads it, and a private endpoint keeps it off the internet (you\'d add that next, or the app can\'t reach the vault). Choose Premium or Managed HSM only when a requirement asks for HSM-protected keys or a single-tenant HSM.',
  },
  {
    id: 'arc-landing-zone', title: 'Lay out management groups and prove compliance', icon: '🏛️', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Contoso has to keep workload data in Europe across every future subscription. Build a small landing zone tree, assign the rule once, and read what\'s compliant.',
    learn: ['An intermediate root, platform and landing zone groups', 'Policy inheritance from management groups', 'Deny stops new resources, compliance reports existing ones'],
    topics: ['design-management-groups-and-subscriptions', 'design-compliance-solution'],
    tasks: [
      { text: 'Under the root create **contoso**, then **contoso-platform** and **contoso-landingzones** under it.', cli: 'az account management-group create --name contoso && az account management-group create --name contoso-platform --parent contoso && az account management-group create --name contoso-landingzones --parent contoso', check: (s) => ev(s, 'mg.create', (d) => d.name === 'contoso-landingzones' && d.parent === 'contoso') },
      { text: 'Add **contoso-corp** under the landing zones and move the subscription into it.', cli: 'az account management-group create --name contoso-corp --parent contoso-landingzones && az account management-group subscription add --name contoso-corp --subscription "Learning subscription (simulated)"', check: (s) => ev(s, 'mg.sub', (d) => d.mg === 'contoso-corp') },
      { text: 'Assign **Allowed locations** (West Europe, North Europe) once, at **contoso-landingzones**.', cli: `az policy assignment create -n eu-only --policy allowed-locations --params locations=westeurope,northeurope --scope ${MG}/contoso-landingzones`, check: (s) => ev(s, 'policy.assign', (d) => d.name === 'eu-only' && lc(d.scope) === 'mg/contoso-landingzones') },
      { text: 'Create a resource group in West Europe, then try a storage account in **East US**. The inherited rule blocks it.', cli: 'az group create -n rg-arc-corp -l westeurope && az storage account create -n starcusa01 -g rg-arc-corp -l eastus', check: (s) => ev(s, 'policy.deny', (d) => lc(d.rg) === 'rg-arc-corp') },
      { text: 'Create a compliant storage account, then assign **Require a tag** (*dataclass*) to the group.', cli: 'az storage account create -n starceu01 -g rg-arc-corp && az policy assignment create -n need-dataclass --policy require-tag --params tagName=dataclass -g rg-arc-corp', check: (s) => ev(s, 'policy.assign', (d) => d.name === 'need-dataclass') },
      { text: 'Read the **compliance** report. The account created before the rule shows as non-compliant.', cli: 'az policy state summarize -o table', check: (s) => ev(s, 'policy.summary') },
    ],
    wrap: 'Management groups are for policy and access that should apply to many subscriptions, so build them around how you govern, not around your org chart. Deny protects the future. Compliance reporting shows the past, and you decide whether to remediate or grant an exemption.',
  },
  {
    id: 'arc-tagging', title: 'Design tags that stay filled in', icon: '🏷️', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Finance wants every bill line to carry a cost center. Find out what tags don\'t do by themselves, then make policy do the work.',
    learn: ['Resources don\'t inherit resource group tags', 'Audit and compliance versus deny', 'Modify with a managed identity and remediation'],
    topics: ['design-resource-tagging-strategy'],
    tasks: [
      { text: 'Create **rg-arc-tags** with **costcenter=FIN-7**, and a storage account inside it.', cli: 'az group create -n rg-arc-tags -l westeurope --tags costcenter=FIN-7 && az storage account create -n starctag01 -g rg-arc-tags', check: (s) => ev(s, 'storage.create', (d) => d.name === 'starctag01') },
      { text: 'Assign **Require a tag** for *costcenter*, then check compliance. The storage account didn\'t inherit anything.', cli: 'az policy assignment create -n need-cc --policy require-tag --params tagName=costcenter -g rg-arc-tags && az policy state summarize -o table', check: (s) => ev(s, 'policy.summary') && ev(s, 'policy.assign', (d) => d.name === 'need-cc') },
      { text: 'Try another storage account with no tag. **Deny** stops it.', cli: 'az storage account create -n starctag02 -g rg-arc-tags', check: (s) => ev(s, 'policy.deny', (d) => lc(d.rg) === 'rg-arc-tags') },
      { text: 'Assign **Inherit a tag from the resource group if missing** with a system-assigned identity, then **remediate** the existing resource.', cli: 'az policy assignment create -n inherit-cc --policy inherit-rg-tag --params tagName=costcenter -g rg-arc-tags --mi-system-assigned --location westeurope && az policy remediation create -n fix-cc --policy-assignment inherit-cc -g rg-arc-tags', check: (s) => ev(s, 'adm.policy.remediate', (d) => d.fixed >= 1) },
      { text: 'Add an **owner** tag to the resource group.', cli: 'az group update -n rg-arc-tags --tags costcenter=FIN-7 owner=finance-ops', check: (s) => tried(s, 'group update', /owner=finance-ops/) },
    ],
    wrap: 'Tags are only as good as the rule that fills them. Pick a short list, say who owns each value, copy them down with Modify, and keep Deny for the few you can\'t live without.',
  },
  {
    id: 'arc-access-governance', title: 'Review standing access and take it back', icon: '🧾', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Sam was made Owner "for one weekend" months ago. PIM and access reviews have no Azure CLI, so you do what a review does: list the access, remove what\'s not needed and prove it\'s gone.',
    learn: ['Spotting standing privileged access', 'Replacing direct assignments with group roles', 'Proving least privilege'],
    topics: ['design-identity-governance'],
    tasks: [
      { text: `Create **rg-arc-prod**, **Sam** (sam@${T}) and give Sam **Owner** on the group. This is the mess.`, cli: `az group create -n rg-arc-prod -l eastus && az ad user create --display-name "Sam Rivera" --user-principal-name sam@${T} --password "Contoso!2026x" && az role assignment create --assignee sam@${T} --role Owner --resource-group rg-arc-prod`, check: (s) => ev(s, 'role.assign', (d) => d.role === 'Owner' && d.scope === 'rg/rg-arc-prod') },
      { text: 'Review who has access, **including inherited** assignments.', cli: 'az role assignment list --resource-group rg-arc-prod --include-inherited -o table', check: (s) => ev(s, 'adm.access.view', (d) => d.rows >= 1) },
      { text: 'Remove Sam\'s standing Owner.', cli: `az role assignment delete --assignee sam@${T} --role Owner --resource-group rg-arc-prod`, check: (s) => ev(s, 'adm.role.remove', (d) => d.role === 'Owner') },
      { text: 'Create **Prod-Readers**, add Sam and give the group **Reader**.', cli: `az ad group create --display-name Prod-Readers --mail-nickname prod-readers && az ad group member add --group Prod-Readers --member-id sam@${T} && az role assignment create --assignee Prod-Readers --role Reader --resource-group rg-arc-prod`, check: (s) => ev(s, 'role.assign', (d) => d.role === 'Reader' && d.scope === 'rg/rg-arc-prod') },
      { text: 'Sign in as Sam and try to make himself Owner again. It\'s refused.', cli: `az login --username sam@${T} && az role assignment create --assignee sam@${T} --role Owner --resource-group rg-arc-prod`, check: (s) => ev(s, 'rbac.denied', (d) => lc(d.user) === `sam@${T}`) },
    ],
    wrap: 'In real Azure you wouldn\'t do this by hand every month. PIM turns Owner into an eligible role that\'s activated for a few hours with approval, and recurring access reviews ask the owner to confirm or remove what\'s left.',
  },
];
