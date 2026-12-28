/**
 * AZ-305 "governance" portal walkthroughs: the design choice being made in the
 * Azure portal or the Microsoft Entra admin center. Screens are simplified and
 * education only. Ids start arc-.
 */
import { find, list, wizard, done, proj, summary, resOf, form, note, tbl, sel, txt, ro, pane, type Tour, type Menu, type Body } from '../../../az-104/tour-kit';

const RG = 'rg-platform';

const LAW_MENU: Menu = ['Overview', 'Activity log', 'Access control (IAM)', 'Logs', ['Settings', ['Tables', 'Agents', 'Usage and estimated costs', 'Data Collection Rules', 'Network Isolation', 'Properties']]];
const law = resOf({ title: 'law-contoso-central', type: 'Log Analytics workspace', i: 'log', menu: LAW_MENU, crumbs: [RG] });
const KV_MENU: Menu = ['Overview', 'Activity log', 'Access control (IAM)', ['Objects', ['Keys', 'Secrets', 'Certificates']], ['Settings', ['Access configuration', 'Networking', 'Properties']], ['Monitoring', ['Diagnostic settings', 'Logs']]];
const kv = resOf({ title: 'kv-contoso-orders', type: 'Key vault', i: 'kv', menu: KV_MENU, crumbs: [RG] });
const MON_MENU: Menu = ['Overview', 'Activity log', 'Alerts', 'Metrics', 'Logs', ['Settings', ['Diagnostic settings', 'Data Collection Rules', 'Action groups']]];
const mon = resOf({ title: 'Monitor', type: 'Azure Monitor', i: 'monitor', menu: MON_MENU, crumbs: [] });
const ENTRA_MENU: Menu = ['Overview', ['Entra ID', ['Users', 'Groups', 'External Identities', 'Cross-tenant access settings', 'Entra Connect', 'Conditional Access', 'Enterprise applications']]];
const entra = resOf({ title: 'Contoso', type: 'Microsoft Entra admin center', i: 'entra', menu: ENTRA_MENU, crumbs: ['Entra ID'] });
const GSA_MENU: Menu = ['Overview', ['Global Secure Access', ['Connectors and sensors', 'Traffic forwarding']], ['Applications', ['Quick access', 'Enterprise applications']]];
const gsa = resOf({ title: 'Global Secure Access', type: 'Microsoft Entra admin center', i: 'entra', menu: GSA_MENU, crumbs: ['Entra ID'] });
const MG_MENU: Menu = ['Management groups', ['Settings', ['Settings']]];
const mg = resOf({ title: 'Management groups', type: 'Azure', i: 'mg', menu: MG_MENU, crumbs: [] });
const POL_MENU: Menu = ['Overview', 'Compliance', 'Remediation', ['Authoring', ['Assignments', 'Definitions', 'Exemptions']]];
const pol = resOf({ title: 'Policy', type: 'Azure Policy', i: 'policy', menu: POL_MENU, crumbs: [] });
const MDC_MENU: Menu = ['Overview', ['General', ['Recommendations', 'Security alerts']], ['Cloud Security', ['Security posture', 'Regulatory compliance']], ['Management', ['Environment settings']]];
const mdc = resOf({ title: 'Microsoft Defender for Cloud', type: 'Defender for Cloud', i: 'defender', menu: MDC_MENU, crumbs: [] });
const IGA_MENU: Menu = ['Overview', ['ID Governance', ['Privileged Identity Management', 'Access reviews', 'Entitlement management', 'Lifecycle workflows']]];
const iga = resOf({ title: 'Identity Governance', type: 'Microsoft Entra admin center', i: 'entra', menu: IGA_MENU, crumbs: ['ID Governance'] });
const tree = (nodes: [string, number, string, string?][]): Body => ({ b: 'tree', nodes: nodes.map(([n, d, i, tag]) => ({ n, d, i, tag })) });

export const TOURS: Record<string, Tour> = {
  'arc-log-workspace': {
    title: 'Create one central workspace and pick table plans',
    steps: [
      ...find('log analytics', 'Log Analytics workspaces', 'log', 'Contoso wants one place to query logs. Search for **Log Analytics workspaces**.'),
      { sc: list('Log Analytics workspaces', 'log', ['Name', 'Resource group', 'Location']), t: 'cmd:+ Create', say: 'Start with **one** workspace. Add another only when a requirement forces it, such as data residency. Select **+ Create**.' },
      ...wizard('Create Log Analytics workspace', ['Log Analytics workspaces'], ['Basics', 'Tags', 'Review + Create'], [
        { tab: 0, groups: [proj(RG), { h: 'Instance details', f: [txt('Name *', 'law-contoso-central'), sel('Region *', 'West Europe')] }], say: 'The **region** is where the data is stored, so pick it for your residency rule first.' },
        { tab: 2, groups: summary([['Name', 'law-contoso-central'], ['Region', 'West Europe'], ['Pricing tier', 'Pay-as-you-go']]), say: 'Review and select **Create**. A commitment tier can come later, when daily volume justifies it.' },
      ]),
      done('law-contoso-central', 'The workspace is ready. Now decide the cost of each table.', RG),
      { sc: law('Overview'), t: 'menu:Tables', say: 'Open **Tables**. Each table has its own **plan** and retention.' },
      { sc: law('Tables', [tbl(['Table name', 'Table plan', 'Analytics retention', 'Total retention'], [['SecurityEvent', 'Analytics', '90 days', '7 years'], ['SigninLogs', 'Analytics', '90 days', '1 year'], ['ContainerLogV2', 'Analytics', '30 days', '30 days'], ['AppDebug_CL', 'Analytics', '30 days', '30 days']], 'Tables')]), t: 'row:AppDebug_CL', say: 'The noisy debug table costs as much as security data here. Open its menu and choose **Manage table**.' },
      { sc: law('Tables'), t: 'btn:Save', say: 'Choose **Basic**: cheaper to ingest, you pay per query, and alerting is limited. Keep security tables on **Analytics**.', pane: pane('Manage table: AppDebug_CL', [{ f: [sel('Table plan', 'Basic'), ro('Analytics retention', 'Not applicable'), sel('Total retention period', '90 days')] }], ['Save', 'Cancel']), toast: '✅ Table updated' },
    ],
  },

  'arc-log-routing': {
    title: 'Route platform logs and guest logs down the right pipe',
    steps: [
      { sc: kv('Overview'), t: 'menu:Diagnostic settings', say: 'Key Vault audit events must be queried, archived and sent to a SIEM. Open **Diagnostic settings**.' },
      { sc: kv('Diagnostic settings', [tbl(['Name', 'Storage account', 'Event hub', 'Log Analytics workspace'], [], 'Diagnostic settings', ['+ Add diagnostic setting'])]), t: 'cmd:+ Add diagnostic setting', say: 'Resource logs aren\'t collected until a setting says so. Select **+ Add diagnostic setting**.' },
      { sc: kv('Diagnostic settings'), t: 'btn:Save', say: 'Tick the **audit** category group and all three destinations. Storage and the event hub must be in the **same region** as the vault.', pane: pane('Diagnostic setting', [{ f: [txt('Diagnostic setting name *', 'kv-audit'), ['Category groups', '*audit|allLogs', 'r'], ['Send to Log Analytics workspace', 'law-contoso-central', 'c'], ['Archive to a storage account', 'stauditweu01', 'c'], ['Stream to an event hub', 'ehns-siem / siem-hub', 'c']] }], ['Save', 'Discard']), toast: '✅ Saved diagnostics settings' },
      { sc: mon('Data Collection Rules', [tbl(['Name', 'Resource group', 'Data sources'], [], 'Data collection rules', ['+ Create'])]), t: 'cmd:+ Create', say: 'Guest logs from VMs don\'t come from diagnostic settings. They use the **Azure Monitor Agent** and a **data collection rule**. In **Monitor**, select **+ Create**.' },
      ...wizard('Create Data Collection Rule', ['Monitor', 'Data Collection Rules'], ['Basics', 'Resources', 'Collect and deliver', 'Tags', 'Review + create'], [
        { tab: 0, groups: [{ h: 'Rule details', f: [txt('Rule Name *', 'dcr-guest-linux'), sel('Subscription *', 'Contoso Production'), sel('Resource Group *', RG), sel('Region *', 'West Europe'), sel('Platform Type', 'Linux')] }], say: 'One rule can serve many machines, so design it per **collection need**, not per VM.' },
        { tab: 1, groups: [{ f: [ro('Resources', 'vm-app01, vm-app02 (2 selected)')] }], say: 'Pick the machines. The portal installs the agent and creates the associations.' },
        { tab: 2, groups: [{ f: [ro('Data source', 'Linux Syslog: auth, daemon (Warning and above)'), ro('Destination', 'Azure Monitor Logs: law-contoso-central')] }], say: 'Collect only what you\'ll read. Filtering here is the easiest saving.' },
        { tab: 4, groups: summary([['Rule', 'dcr-guest-linux'], ['Resources', '2'], ['Destination', 'law-contoso-central']]), say: 'Select **Create**.' },
      ]),
    ],
  },

  'arc-monitoring': {
    title: 'Design an alert: signal, condition and action group',
    steps: [
      ...find('monitor', 'Monitor', 'monitor', 'The shop must know when requests fail. Search for **Monitor**.'),
      { sc: mon('Overview'), t: 'menu:Alerts', say: 'Open **Alerts**.' },
      { sc: mon('Alerts', [tbl(['Name', 'Severity', 'Alert condition'], [], 'Alerts', ['+ Create', 'Alert rules', 'Action groups'])]), t: 'cmd:+ Create', say: 'Select **+ Create** and then **Alert rule**.' },
      ...wizard('Create an alert rule', ['Monitor', 'Alerts'], ['Scope', 'Condition', 'Actions', 'Details', 'Tags', 'Review + create'], [
        { tab: 0, groups: [{ f: [ro('Resource', 'appi-shop (Application Insights)')] }], say: 'Choose the resource. The scope decides which signals you get.' },
        { tab: 1, groups: [{ f: [sel('Signal name', 'Failed requests'), sel('Threshold type', 'Dynamic'), sel('Aggregation type', 'Count'), sel('Check every', '1 minute'), sel('Lookback period', '5 minutes')] }], say: 'A **metric** condition is fast and cheap. A **dynamic** threshold learns the normal pattern. Choose a log search signal only when you need a query.' },
        { tab: 2, groups: [{ f: [ro('Action groups', 'ag-shop-oncall (email, SMS, webhook to the ticket system)')] }], say: 'Attach an **action group**. Many rules can share it, so the on-call list lives in one place.' },
        { tab: 3, groups: [{ h: 'Alert rule details', f: [sel('Severity', '1 - Error'), txt('Alert rule name *', 'shop-failed-requests')] }], say: 'Severity says how fast someone should act.' },
        { tab: 5, groups: summary([['Scope', 'appi-shop'], ['Condition', 'Failed requests, dynamic'], ['Action group', 'ag-shop-oncall']]), say: 'Select **Create**.' },
      ]),
      done('shop-failed-requests', 'The rule is live. Add an **alert processing rule** to mute it during planned maintenance.', RG),
    ],
  },

  'arc-authentication': {
    title: 'Choose hybrid sign-in and require MFA with Conditional Access',
    steps: [
      { sc: entra('Overview'), t: 'menu:Entra Connect', say: 'Contoso syncs from on-premises Active Directory. Check how users sign in: open **Entra Connect**.' },
      { sc: entra('Entra Connect', [tbl(['Setting', 'Status'], [['Sync status', 'Enabled'], ['Password hash sync', 'Enabled'], ['Federation', 'Disabled'], ['Pass-through authentication', 'Disabled']], 'User sign-in')]), t: 'menu:Conditional Access', say: '**Password hash sync** is the default recommendation: no sign-in servers to keep alive, and leaked credential detection works. Now open **Conditional Access**.' },
      { sc: entra('Conditional Access', [tbl(['Policy name', 'State'], [['Require MFA for admins', 'On']], 'Policies', ['+ New policy', 'What If'])]), t: 'cmd:+ New policy', say: 'Select **+ New policy**.' },
      { sc: entra('Conditional Access'), t: 'btn:Create', say: 'Target **all users** (leave the emergency accounts out), all resources, and **Require multifactor authentication**. Start in **Report-only**.', pane: pane('New Conditional Access policy', [{ f: [txt('Name *', 'Require MFA for all users'), sel('Users', 'All users, excluding break-glass group'), sel('Target resources', 'All resources'), sel('Grant', 'Require multifactor authentication'), ['Enable policy', '*Report-only|On|Off', 'r']] }], ['Create']), toast: '✅ Policy created in report-only mode' },
      { sc: entra('Conditional Access', [note('Use **What If** to test a sign-in before you switch the policy to **On**.', 'info'), tbl(['Policy name', 'State'], [['Require MFA for admins', 'On'], ['Require MFA for all users', 'Report-only']], 'Policies', ['+ New policy', 'What If'])]), t: 'cmd:What If', say: 'Prove the design with **What If**, check sign-in logs, then turn it on.' },
    ],
  },

  'arc-identity-management': {
    title: 'Partners get B2B, customers get an external tenant',
    steps: [
      { sc: entra('Overview'), t: 'menu:External Identities', say: 'Two audiences: **partner staff** who work with yours, and **customers** of your app. Start with partners in **External Identities**.' },
      { sc: entra('External Identities', [form([{ f: [['Guest user access', '*Guests have limited access|Guests have the same access as members|Guest access is restricted to their own directory objects', 'r'], ['Guest invite settings', 'Only users assigned to specific admin roles can invite', 's'], ['Collaboration restrictions', 'Allow invitations only to the specified domains', 's']] }], 'Save', 'External collaboration settings')]), t: 'btn:Save', say: 'Lock down who may invite and from which domains. Partners keep their own passwords.' },
      { sc: entra('External Identities'), t: 'menu:Cross-tenant access settings', say: 'For a big partner, open **Cross-tenant access settings**.' },
      { sc: entra('Cross-tenant access settings', [tbl(['Organization', 'Inbound access', 'Outbound access', 'Trust settings'], [['Fabrikam', 'Configured', 'Inherited from default', 'Trust their MFA']], 'Organizational settings', ['+ Add organization'])]), t: 'cmd:+ Add organization', say: 'Add the partner tenant and **trust their MFA** so their users aren\'t asked twice.' },
      { sc: entra('Overview', undefined, ['Manage tenants']), t: 'cmd:Manage tenants', say: 'Customers don\'t belong in your employee directory. Select **Manage tenants**.' },
      { sc: entra('Overview'), t: 'btn:Create', say: 'Choose an **External** configuration. It\'s a separate tenant for customer sign-up with email or social accounts. Azure AD B2C is no longer sold to new customers.', pane: pane('Create a tenant', [{ f: [['Tenant configuration', 'Workforce|*External', 'r'], txt('Tenant name', 'Contoso Shoppers'), txt('Domain name', 'contososhoppers'), sel('Location', 'Europe')] }], ['Create']) },
    ],
  },

  'arc-resource-authz': {
    title: 'Give an app\'s managed identity one data role on one vault',
    steps: [
      { sc: kv('Overview'), t: 'menu:Access control (IAM)', say: 'The web app needs one secret. No password in settings: open the vault\'s **Access control (IAM)**.' },
      { sc: kv('Access control (IAM)', [tbl(['Role', 'Principal', 'Scope'], [['Owner', 'sg-platform-admins', 'Subscription (inherited)']], 'Role assignments', ['+ Add', 'Check access'])]), t: 'cmd:+ Add', say: 'Select **+ Add** then **Add role assignment**. Note that Owner gives no data access on an RBAC vault.' },
      { sc: kv('Access control (IAM)'), t: 'btn:Next', say: 'On the **Role** tab choose **Key Vault Secrets User**, the read-only data role. Not Administrator, not Contributor.', pane: pane('Add role assignment', [{ f: [sel('Role', 'Key Vault Secrets User')] }], ['Next', 'Cancel']) },
      { sc: kv('Access control (IAM)'), t: 'btn:Review + assign', say: 'On **Members** pick **Managed identity** and the web app. The scope is this vault only.', pane: pane('Add role assignment', [{ f: [['Assign access to', 'User, group, or service principal|*Managed identity', 'r'], sel('Members', 'app-contoso-orders (App Service)'), ro('Scope', 'kv-contoso-orders')] }], ['Review + assign', 'Cancel']), toast: '✅ Added Role assignment' },
      { sc: kv('Access control (IAM)', [tbl(['Role', 'Principal', 'Scope'], [['Owner', 'sg-platform-admins', 'Subscription (inherited)'], ['Key Vault Secrets User', 'app-contoso-orders', 'This resource']], 'Role assignments', ['+ Add', 'Check access'])]), t: 'cmd:Check access', say: 'Use **Check access** to prove the app can read secrets and nothing more.' },
    ],
  },

  'arc-onprem-access': {
    title: 'Publish an on-premises web app with application proxy',
    steps: [
      { sc: gsa('Overview'), t: 'menu:Connectors and sensors', say: 'Payroll stays in the office. First the **private network connector**: open **Connectors and sensors**.' },
      { sc: gsa('Connectors and sensors', [tbl(['Name', 'Status', 'Connector group'], [['SRV-CONN01', 'Active', 'Chennai office'], ['SRV-CONN02', 'Active', 'Chennai office']], 'Private network connectors', ['Download connector service', '+ New connector group'])]), t: 'menu:Enterprise applications', say: 'Two connectors in one group, so one server can fail. They only make **outbound** connections. Now open **Enterprise applications**.' },
      { sc: gsa('Enterprise applications', [tbl(['Name', 'Type'], [], 'Enterprise applications', ['+ New application'])]), t: 'cmd:+ New application', say: 'Select **+ New application** and add an **on-premises application**.' },
      { sc: gsa('Enterprise applications'), t: 'btn:Create', say: 'Set **Pre Authentication** to Microsoft Entra ID, so nobody reaches the server without signing in first.', pane: pane('Add your own on-premises application', [{ f: [txt('Name *', 'Payroll'), txt('Internal Url *', 'http://payroll.corp.local/'), ro('External Url', 'https://payroll-contoso.msappproxy.net/'), sel('Pre Authentication', 'Microsoft Entra ID'), sel('Connector Group', 'Chennai office')] }], ['Create']), toast: '✅ Application added' },
      { sc: gsa('Enterprise applications', [form([{ f: [sel('Single sign-on mode', 'Integrated Windows Authentication'), txt('Internal Application SPN', 'HTTP/payroll.corp.local'), sel('Delegated Login Identity', 'User principal name')] }], 'Save', 'Single sign-on')]), t: 'btn:Save', say: 'The old app uses Windows sign-in, so the connector requests a ticket for the user with **Kerberos constrained delegation**.' },
      { sc: gsa('Enterprise applications', [note('Assign the **Payroll-Users** group and add a Conditional Access policy that requires MFA.', 'ok')]), t: 'menu:Quick access', say: 'For non-web access such as file shares, use **Private Access** with **Quick access** or per-app access instead.' },
    ],
  },

  'arc-key-vault': {
    title: 'Create a vault with RBAC, purge protection and no public access',
    steps: [
      ...find('key vaults', 'Key vaults', 'kv', 'Search for **Key vaults**. Plan one vault per application, region and environment.'),
      { sc: list('Key vaults', 'kv', ['Name', 'Resource group', 'Location']), t: 'cmd:+ Create', say: 'Select **+ Create**.' },
      ...wizard('Create a key vault', ['Key vaults'], ['Basics', 'Access configuration', 'Networking', 'Tags', 'Review + create'], [
        { tab: 0, groups: [proj(RG), { h: 'Instance details', f: [txt('Key vault name *', 'kv-contoso-orders'), sel('Region *', 'West Europe'), sel('Pricing tier *', 'Standard')] }, { h: 'Recovery options', f: [txt('Days to retain deleted vaults', '90'), ['Purge protection', 'Disable purge protection|*Enable purge protection', 'r']] }], say: 'Pick **Premium** only if keys must be HSM-protected. Turn **purge protection** on. It can\'t be turned off later.' },
        { tab: 1, groups: [{ f: [['Permission model', '*Azure role-based access control (recommended)|Vault access policy', 'r']] }], say: 'Use **Azure RBAC**, the default for new vaults.' },
        { tab: 2, groups: [{ f: [['Enable public access', 'No', 'c'], ro('Private endpoint', 'pe-kv-orders in vnet-app/snet-pe')] }], say: 'Keep the vault off the internet with a **private endpoint**.' },
        { tab: 4, groups: summary([['Permission model', 'Azure RBAC'], ['Purge protection', 'Enabled'], ['Public access', 'Disabled']]), say: 'Select **Create**.' },
      ]),
      done('kv-contoso-orders', 'The vault is ready. Add the data role for each app identity next.', RG),
    ],
  },

  'arc-management-groups': {
    title: 'Build a management group tree and protect the root',
    steps: [
      ...find('management groups', 'Management groups', 'mg', 'Search for **Management groups**.'),
      { sc: mg('Management groups', [tree([['Tenant Root Group', 0, 'mg'], ['Contoso Production', 1, 'sub'], ['Visual Studio Enterprise', 1, 'sub']])], ['+ Create', 'Refresh']), t: 'cmd:+ Create', say: 'Every subscription hangs off the root today, so nothing differs by workload. Select **+ Create**.' },
      { sc: mg('Management groups'), t: 'btn:Submit', say: 'Create an **intermediate root** named for the company, so you never have to assign at the tenant root.', pane: pane('Create management group', [{ f: [txt('Management group ID *', 'contoso'), txt('Management group display name', 'Contoso')] }], ['Submit']) },
      { sc: mg('Management groups', [tree([['Tenant Root Group', 0, 'mg'], ['Contoso', 1, 'mg'], ['Platform', 2, 'mg'], ['Connectivity', 3, 'mg'], ['Management', 3, 'mg'], ['Identity', 3, 'mg'], ['Security', 3, 'mg'], ['Landing zones', 2, 'mg'], ['Corp', 3, 'mg'], ['Online', 3, 'mg'], ['Sandbox', 2, 'mg'], ['Decommissioned', 2, 'mg']])]), t: 'menu:Settings', say: 'This is the Azure landing zone shape: group by **how you govern**, not by org chart, and not by dev and prod. Now open **Settings**.' },
      { sc: mg('Settings', [form([{ f: [sel('Default management group', 'Sandbox'), ['Require authorization for creating new management groups', 'On', 'tg']] }], 'Save')]), t: 'btn:Save', say: 'New subscriptions land in **Sandbox**, not at the root, and only permitted users can create groups.' },
    ],
  },

  'arc-tag-policy': {
    title: 'Make resources inherit a tag with policy',
    steps: [
      ...find('policy', 'Policy', 'policy', 'Resources don\'t inherit tags from their resource group. Search for **Policy**.'),
      { sc: pol('Overview'), t: 'menu:Assignments', say: 'Open **Assignments**.' },
      { sc: pol('Assignments', [tbl(['Name', 'Scope', 'Type'], [['eu-only', 'Landing zones', 'Policy']], 'Assignments', ['Assign policy', 'Assign initiative'])]), t: 'cmd:Assign policy', say: 'Select **Assign policy**.' },
      ...wizard('Assign policy', ['Policy', 'Assignments'], ['Basics', 'Parameters', 'Remediation', 'Review + create'], [
        { tab: 0, groups: [{ f: [sel('Scope', 'Contoso / Landing zones'), sel('Policy definition', 'Inherit a tag from the resource group if missing'), txt('Assignment name', 'inherit-costcenter'), ['Policy enforcement', '*Enabled|Disabled', 'r']] }], say: 'This built-in uses the **Modify** effect, so new resources get the tag automatically.' },
        { tab: 1, groups: [{ f: [txt('Tag Name *', 'costcenter')] }], say: 'One assignment per tag, or an initiative for several.' },
        { tab: 2, groups: [{ f: [['Create a remediation task', 'Yes', 'c'], ['Types of Managed Identity', '*System assigned managed identity|User assigned managed identity', 'r'], sel('System assigned identity location', 'West Europe')] }], say: 'Modify needs a **managed identity** to write the tag, and a **remediation task** for resources that already exist.' },
        { tab: 3, groups: summary([['Policy', 'Inherit a tag from the resource group if missing'], ['Tag', 'costcenter'], ['Remediation', 'Yes']]), say: 'Select **Create**.' },
      ]),
    ],
  },

  'arc-compliance': {
    title: 'Assign a standard and read compliance',
    steps: [
      { sc: mdc('Overview'), t: 'menu:Regulatory compliance', say: 'An auditor asks about **PCI DSS**. In Defender for Cloud open **Regulatory compliance**.' },
      { sc: mdc('Regulatory compliance', [tbl(['Standard', 'Passed controls'], [['Microsoft cloud security benchmark', '41 of 58']], 'Compliance standards', ['Manage compliance policies', 'Download report'])]), t: 'cmd:Manage compliance policies', say: 'The benchmark is on by default. Add the standard you need (this needs a paid Defender plan).' },
      { sc: mdc('Regulatory compliance'), t: 'btn:Save', say: 'Turn on **PCI DSS** for the subscription that holds card data. It\'s delivered as a set of policies.', pane: pane('Security policies', [{ f: [sel('Scope', 'Contoso Payments'), ['PCI DSS', 'On', 'tg']] }], ['Save']), toast: '✅ Standard assigned' },
      { sc: pol('Compliance', [tbl(['Name', 'Compliance state', 'Non-compliant resources'], [['eu-only', 'Compliant', '0'], ['PCI DSS', 'Non-compliant', '12'], ['inherit-costcenter', 'Non-compliant', '3']], 'Compliance')]), t: 'row:PCI DSS', say: '**Azure Policy → Compliance** shows the same assignments resource by resource. Open one.' },
      { sc: pol('Exemptions', [tbl(['Name', 'Exemption category', 'Expiration'], [['legacy-ftp-waiver', 'Waiver', '2027-06-30']], 'Exemptions', ['+ Create exemption'])]), t: 'cmd:+ Create exemption', say: 'For an accepted risk, create an **exemption** with a category and an end date. Don\'t delete the policy.' },
    ],
  },

  'arc-identity-governance': {
    title: 'Make a role eligible, review access and package it',
    steps: [
      { sc: iga('Overview'), t: 'menu:Privileged Identity Management', say: 'Nobody should be Owner all day. Open **Privileged Identity Management**.' },
      { sc: iga('Privileged Identity Management', [tbl(['Member', 'Role', 'State'], [['Sam Rivera', 'Owner (sub-payments)', 'Active, permanent']], 'Azure resources', ['+ Add assignments', 'Settings'])]), t: 'cmd:+ Add assignments', say: 'Replace the permanent role with an **eligible** one. Select **+ Add assignments**.' },
      { sc: iga('Privileged Identity Management'), t: 'btn:Assign', say: '**Eligible** means Sam activates it when needed, with MFA, a reason and approval, and it expires after a few hours.', pane: pane('Add assignments', [{ f: [sel('Select role', 'Owner'), sel('Select member(s)', 'sg-payments-leads'), ['Assignment type', '*Eligible|Active', 'r'], sel('Assignment ends', '6 months')] }], ['Assign', 'Cancel']), toast: '✅ Eligible assignment added' },
      { sc: iga('Access reviews', [tbl(['Name', 'Resource', 'Status'], [], 'Access reviews', ['+ New access review'])]), t: 'cmd:+ New access review', say: 'Roles creep, so schedule a **review**.' },
      { sc: iga('Access reviews'), t: 'btn:Create', say: 'Quarterly, the owner reviews guests, and no response removes access.', pane: pane('New access review', [{ f: [sel('Review scope', 'Guest users in Project-Falcon group'), sel('Reviewers', 'Group owner(s)'), sel('Recurrence', 'Quarterly'), sel('If reviewers don\'t respond', 'Remove access'), ['Auto apply results to resource', 'Yes', 'c']] }], ['Create']) },
      { sc: iga('Entitlement management', [tbl(['Access package', 'Catalog', 'Policy'], [['Project Falcon partner', 'Partners', 'Approval by sponsor, expires after 90 days']], 'Access packages', ['+ New access package'])]), t: 'cmd:+ New access package', say: 'For joiners and partners, an **access package** bundles groups, apps and sites with approval and an end date.' },
    ],
  },
};
