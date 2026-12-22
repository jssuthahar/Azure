/**
 * SC-500 identity and governance portal walkthroughs (<PortalTour id="..." />).
 * Simplified screens of the Azure portal and the Microsoft Entra admin center
 * with the real blade names and field order (checked on Microsoft Learn,
 * 21 Dec 2026). Education only; nothing talks to Azure. Ids start sec-.
 */
import { HOME, find, list, wiz, resOf, form, note, tbl, sel, txt, ro, pane, type Tour, type Menu } from '../../../az-104/tour-kit';

const TENANT = 'contoso.onmicrosoft.com';
const RG = 'rg-sec-prod';

/* ---------------- Microsoft Entra ---------------- */
const ENTRA_MENU: Menu = ['Overview', ['Manage', ['Users', 'Groups', 'Roles and administrators', 'Enterprise applications', 'App registrations']], ['Security', ['Conditional Access', 'Authentication methods']], ['Monitoring', ['Sign-in logs', 'Audit logs']]];
const entra = resOf({ title: 'Contoso', type: 'Microsoft Entra ID', i: 'entra', menu: ENTRA_MENU, crumbs: [], cmds: ['+ Add', 'Manage tenants'], ess: [['Primary domain', TENANT], ['License', 'Microsoft Entra ID P2']] });

const PIM_MENU: Menu = ['Overview', ['Manage', ['Microsoft Entra roles', 'Azure resources', 'Groups']], ['Activity', ['My roles', 'Pending requests', 'Approve requests', 'Access reviews', 'Audit history']]];
const pim = resOf({ title: 'Privileged Identity Management', type: 'Microsoft Entra ID Governance', i: 'entra', menu: PIM_MENU, crumbs: [] });

const CA_MENU: Menu = ['Overview', ['Manage', ['Policies', 'Named locations', 'Authentication contexts', 'Authentication strengths']], ['Monitoring', ['Sign-in logs']]];
const ca = resOf({ title: 'Conditional Access', type: 'Microsoft Entra ID', i: 'entra', menu: CA_MENU, crumbs: ['Contoso'], cmds: ['+ New policy', 'What If'] });

const AM_MENU: Menu = ['Policies', 'Registration campaign', 'Authentication strengths', 'Settings', 'Password protection'];
const am = resOf({ title: 'Authentication methods', type: 'Microsoft Entra ID', i: 'entra', menu: AM_MENU, crumbs: ['Contoso', 'Security'] });

const APPS_MENU: Menu = ['Overview', ['Manage', ['Users and groups', 'Single sign-on']], ['Security', ['Permissions', 'Conditional Access']]];
const entApp = resOf({ title: 'Fabrikam Planner', type: 'Enterprise application', i: 'entra', menu: APPS_MENU, crumbs: ['Enterprise applications'], cmds: ['Delete'] });
const CONSENT_MENU: Menu = ['Overview', ['Manage', ['All applications', 'Consent and permissions', 'Admin consent requests']]];
const consent = resOf({ title: 'Enterprise applications', type: 'Microsoft Entra ID', i: 'entra', menu: CONSENT_MENU, crumbs: ['Contoso'] });
const REG_MENU: Menu = ['Overview', ['Manage', ['Branding & properties', 'Authentication', 'Certificates & secrets', 'API permissions', 'Expose an API', 'App roles', 'Owners']]];
const reg = resOf({ title: 'orders-api', type: 'App registration', i: 'entra', menu: REG_MENU, crumbs: ['App registrations'], cmds: ['Delete', 'Endpoints'], ess: [['Application (client) ID', '4b1f…-…-c9d2'], ['Directory (tenant) ID', '7c1e…-…-a3f0'], ['Supported account types', 'My organization only']] });

/* ---------------- Azure resource blades ---------------- */
const WEB_MENU: Menu = ['Overview', 'Access control (IAM)', ['Settings', ['Environment variables', 'Identity', 'Networking']]];
const web = resOf({ title: 'app-orders-prod', type: 'App Service', i: 'web', menu: WEB_MENU, crumbs: [RG], cmds: ['Browse', 'Stop', 'Restart'], ess: [['Resource group', RG], ['Status', 'Running']] });

const KV_MENU: Menu = ['Overview', 'Activity log', 'Access control (IAM)', ['Objects', ['Keys', 'Secrets', 'Certificates']], ['Settings', ['Access configuration', 'Networking', 'Properties', 'Diagnostic settings']]];
const kv = resOf({ title: 'kv-orders-prod', type: 'Key vault', i: 'kv', menu: KV_MENU, crumbs: [RG], cmds: ['Delete', 'Refresh'], ess: [['Vault URI', 'https://kv-orders-prod.vault.azure.net/'], ['Permission model', 'Azure role-based access control'], ['Soft delete', '90 days'], ['Purge protection', 'Enabled']] });

const DEF_MENU: Menu = ['Overview', ['General', ['Recommendations', 'Attack path analysis', 'Security alerts']], ['Cloud Security', ['Regulatory compliance', 'Workload protections', 'Environment settings']]];
const def = resOf({ title: 'Microsoft Defender for Cloud', type: 'Defender for Cloud', i: 'defender', menu: DEF_MENU, crumbs: [] });
const ENV_MENU: Menu = ['Defender plans', 'Settings & monitoring', ['Policy settings', ['Security policy']]];
const env = resOf({ title: 'Contoso Production', type: 'Environment settings', i: 'defender', menu: ENV_MENU, crumbs: ['Defender for Cloud', 'Environment settings'] });

const POLICY_MENU: Menu = ['Overview', 'Compliance', 'Remediation', ['Authoring', ['Definitions', 'Assignments', 'Exemptions']]];
const policy = resOf({ title: 'Policy', type: 'Azure Policy', i: 'policy', menu: POLICY_MENU, crumbs: [] });

const RSV_MENU: Menu = ['Overview', 'Access control (IAM)', ['Settings', ['Properties', 'Locks']], ['Manage', ['Backup policies', 'Backup items']], ['Protected items', ['Backup items']]];
const rsv = resOf({ title: 'rsv-orders-eus', type: 'Recovery Services vault', i: 'backup', menu: RSV_MENU, crumbs: [RG], cmds: ['+ Backup', 'Delete'], ess: [['Location', 'East US'], ['Soft delete', 'Enabled (14 days)']] });
const GUARD_MENU: Menu = ['Overview', 'Access control (IAM)', ['Settings', ['Protected operations', 'Protected vaults']]];
const guard = resOf({ title: 'rg-guard-orders', type: 'Resource Guard', i: 'backup', menu: GUARD_MENU, crumbs: ['rg-security-guards'] });

export const TOURS: Record<string, Tour> = {
  /* 1 */
  'sec-id-pim': {
    title: 'Make Azure Contributor eligible in Privileged Identity Management',
    steps: [
      ...find('Privileged Identity Management', 'Privileged Identity Management', 'entra', 'Open the Microsoft Entra admin center or the Azure portal and search for **Privileged Identity Management**. It needs Microsoft Entra ID P2 or ID Governance licenses.'),
      { sc: pim('Azure resources', [tbl(['Name', 'Type', 'Eligible', 'Active'], [['Contoso Production', 'Subscription', '3', '1']], 'Azure resources', ['Discover resources', 'Refresh'])]), t: 'row:Contoso Production', say: 'Under **Azure resources**, open the subscription. PIM manages **Azure roles** here and **Microsoft Entra roles** under its own menu item.' },
      { sc: pim('Azure resources', [form([{ h: 'Role setting details · Contributor', f: [['Activation maximum duration (hours)', '4', 't'], ['On activation, require', 'None|*Azure MFA|Microsoft Entra Conditional Access authentication context', 'r'], ['Require justification on activation', '*Yes', 'tg'], ['Require ticket information on activation', 'No', 'tg'], ['Require approval to activate', '*Yes', 'tg'], ['Select approvers', 'Security Leads (group)', 'i']] }], 'Update')]), t: 'btn:Update', say: 'Edit the **role setting** first. Four hours maximum, **MFA and justification** on activation, and **approval** from a group of two or more people so one person is never the only way in.' },
      { sc: pim('Azure resources', [tbl(['Principal', 'Role', 'Type', 'End time'], [['Dana Cruz', 'Contributor', 'Eligible', '31 Dec 2027']], 'Eligible assignments', ['+ Add assignments', 'Refresh'])]), t: 'cmd:+ Add assignments', say: 'Select **+ Add assignments**, pick the role and the member, and choose **Eligible** instead of Active. Eligible means Dana has no access until she activates.' },
      { sc: pim('Azure resources'), t: 'btn:Assign', say: 'Set **Assignment type** to *Eligible* with an end date, then **Assign**. Anyone who is only eligible holds no standing privilege for an attacker to steal.', pane: pane('Add assignments', [{ f: [sel('Select role *', 'Contributor'), sel('Select member(s) *', 'Dana Cruz'), sel('Assignment type', 'Eligible'), txt('Assignment ends', '31 Dec 2027')] }], ['Assign', 'Cancel']) },
      { sc: pim('My roles', [tbl(['Role', 'Resource', 'Status'], [['Contributor', 'Contoso Production', 'Eligible']], 'Eligible assignments', ['Activate'])]), t: 'cmd:Activate', say: 'Dana opens **My roles** and selects **Activate**. She enters the duration and a reason, completes MFA, and waits for the approver.' },
      { sc: pim('Approve requests', [tbl(['Requestor', 'Role', 'Justification', 'Status'], [['Dana Cruz', 'Contributor', 'Hotfix for INC-2041', 'Pending approval']], 'Requests for role activations', ['Approve', 'Deny'])]), t: 'cmd:Approve', say: 'An approver sees the justification and approves. Access ends on its own when the four hours are up, and **Audit history** keeps the record.' },
    ],
  },

  /* 2 */
  'sec-id-conditional-access': {
    title: 'Create a Conditional Access policy in report-only mode',
    steps: [
      { sc: entra('Overview'), t: 'menu:Conditional Access', say: 'In the Microsoft Entra admin center open **Conditional Access** under **Security**. It needs Microsoft Entra ID P1.' },
      { sc: ca('Policies', [tbl(['Policy name', 'State', 'Users'], [['Block legacy authentication', 'On', 'All users']], 'Policies', ['+ New policy', 'What If'])]), t: 'cmd:+ New policy', say: 'Select **+ New policy**. Name it after what it does, so the next admin knows without opening it.' },
      { sc: ca('Policies'), t: 'btn:Create', say: 'Four blocks, top to bottom: **Users** (include all, **exclude two emergency access accounts**), **Target resources** (all resources), **Conditions** (locations: any location except the trusted named location) and **Grant** (require **authentication strength: Multifactor authentication**).', pane: pane('New Conditional Access policy', [{ f: [txt('Name *', 'Require MFA outside the office'), ro('Users', 'All users · Exclude: break-glass-1, break-glass-2'), ro('Target resources', 'All resources (formerly All cloud apps)'), ro('Conditions · Locations', 'Any location · Exclude: Corporate offices'), ro('Grant', 'Require authentication strength · Multifactor authentication'), ['Enable policy', 'Report-only|On|Off', 'r']] }], ['Create', 'Cancel']) },
      { sc: ca('Policies', [tbl(['Policy name', 'State', 'Users'], [['Require MFA outside the office', 'Report-only', 'All users'], ['Block legacy authentication', 'On', 'All users']], 'Policies', ['+ New policy', 'What If'])]), t: 'cmd:What If', say: 'Leave it on **Report-only** first. It records what it would have done and blocks nobody. Then try the **What If** tool.' },
      { sc: ca('Policies', [form([{ h: 'What If', f: [txt('User', 'Ravi Iyer'), txt('IP address', '203.0.113.20'), sel('Client apps', 'Browser')] }], 'What If'), note('Result: Require MFA outside the office would apply. Grant: Multifactor authentication. Block legacy authentication does not apply.', 'ok')]), t: 'btn:What If', say: 'What If shows which policies would apply to this sign-in and what they would demand. When the report-only sign-in logs look right, switch the policy to **On**.' },
    ],
  },

  /* 3 */
  'sec-id-auth-methods': {
    title: 'Enable passkeys and require phishing-resistant MFA for admins',
    steps: [
      { sc: entra('Overview'), t: 'menu:Authentication methods', say: 'Open **Authentication methods** under **Security** in Microsoft Entra ID.' },
      { sc: am('Policies', [tbl(['Method', 'Target', 'Enabled'], [['Passkey (FIDO2)', 'Admins', 'Yes'], ['Microsoft Authenticator', 'All users', 'Yes'], ['Temporary Access Pass', 'Help desk group', 'Yes'], ['SMS', 'None', 'No'], ['Voice call', 'None', 'No']], 'Method policies')]), t: 'row:Passkey (FIDO2)', say: 'Each **method** is switched on for a target group. SMS and voice stay off: they are the easiest to phish or swap.' },
      { sc: am('Policies'), t: 'btn:Save', say: 'Open **Passkey (FIDO2)**, enable it for the **Admins** group, and choose whether to enforce attestation so only approved key models can register.', pane: pane('Passkey (FIDO2) settings', [{ f: [['Enable', '*Yes', 'tg'], sel('Target', 'Select groups: Admins'), ['Enforce attestation', '*Yes', 'tg'], ['Key restrictions', 'Enforce key restrictions: Allow specific models', 'i']] }], ['Save', 'Cancel']) },
      { sc: am('Authentication strengths', [tbl(['Name', 'Type', 'Methods'], [['Multifactor authentication', 'Built-in', 'Password + a second factor, including SMS'], ['Passwordless MFA', 'Built-in', 'Windows Hello, Authenticator passwordless, passkeys, certificate'], ['Phishing-resistant MFA', 'Built-in', 'Windows Hello for Business, passkeys (FIDO2), certificate-based auth']], 'Authentication strengths', ['+ New authentication strength'])]), t: 'row:Phishing-resistant MFA', say: 'An **authentication strength** is a named set of allowed methods. A Conditional Access policy can demand a strength, not just "MFA".' },
      { sc: am('Registration campaign', [form([{ f: [['State', 'Microsoft managed|*Enabled|Disabled', 'r'], sel('Target', 'All users'), txt('Days allowed to snooze', '3'), ['Limited number of snoozes', '*Yes', 'tg']] }], 'Save')]), t: 'btn:Save', say: 'The **registration campaign** nudges users to register Microsoft Authenticator or a passkey at sign-in, so you are not chasing people one by one.' },
    ],
  },

  /* 4 */
  'sec-id-app-consent': {
    title: 'Restrict user consent and review an app\'s permissions',
    steps: [
      { sc: consent('Consent and permissions', [form([{ h: 'User consent for applications', f: [['Consent setting', 'Do not allow user consent|*Allow user consent for apps from verified publishers, for selected permissions (Recommended)|Allow user consent for apps', 'r']] }], 'Save'), note('Existing grants do not change. New requests above the allowed level go to an administrator.', 'info')]), t: 'btn:Save', say: 'Open **Enterprise applications → Consent and permissions → User consent settings**. Choose **verified publishers, for selected permissions**. Users can only agree to low-impact permissions from publishers Microsoft has verified.' },
      { sc: consent('Admin consent requests', [form([{ h: 'Admin consent workflow', f: [['Users can request admin consent to apps they are unable to consent to', '*Yes', 'tg'], sel('Selected users to review admin consent requests', 'Application Administrators'), ['Selected users will receive email notifications for requests', '*Yes', 'tg'], txt('Consent request expires after (days)', '30')] }], 'Save')]), t: 'btn:Save', say: 'Turn on the **admin consent workflow** so blocked users send a request to named reviewers instead of finding a workaround.' },
      { sc: entApp('Permissions', [tbl(['API name', 'Permission', 'Type', 'Granted for'], [['Microsoft Graph', 'User.Read', 'Delegated', 'Admin consent'], ['Microsoft Graph', 'Mail.ReadWrite', 'Delegated', 'Admin consent'], ['Microsoft Graph', 'Files.Read.All', 'Application', 'Admin consent']], 'Admin consent', ['Grant admin consent for Contoso', 'Review permissions'])]), t: 'cmd:Review permissions', say: 'Review a grant: **delegated** permissions act as the signed-in user, **application** permissions act as the app itself with no user present. Application permissions to all files deserve a hard look.' },
      { sc: entApp('Permissions'), t: 'btn:Revoke permission', say: 'To remove a permission, open it and select **Revoke permission**. Then check **Audit logs** to see who consented and when.', pane: pane('Permission details · Files.Read.All', [{ f: [ro('Type', 'Application'), ro('Granted by', 'Admin consent'), ro('Publisher', 'Fabrikam (verified)')] }], ['Revoke permission', 'Cancel']) },
      { sc: reg('API permissions', [tbl(['API / Permissions name', 'Type', 'Admin consent required', 'Status'], [['Microsoft Graph / User.Read', 'Delegated', 'No', 'Granted for Contoso'], ['Orders.Read (orders-api)', 'Delegated', 'No', 'Granted for Contoso']], 'Configured permissions', ['+ Add a permission', 'Grant admin consent for Contoso'])]), t: 'menu:Certificates & secrets', say: 'On the developer side, an **app registration** lists the permissions the app asks for. Next, how it proves who it is.' },
      { sc: reg('Certificates & secrets', [tbl(['Type', 'Description', 'Expires'], [['Certificate', 'orders-api-prod', '30 Jun 2027']], 'Credentials', ['+ New client secret', 'Upload certificate']), note('Prefer a certificate or a federated credential over a client secret. When the app runs in Azure, use a managed identity and have no credential at all.', 'info')]), t: 'cmd:Upload certificate', say: 'Prefer **certificates** or **federated credentials** over client secrets, and a **managed identity** when the app runs in Azure.' },
    ],
  },

  /* 5 */
  'sec-id-managed-identity': {
    title: 'Turn on a managed identity and give it a role',
    steps: [
      ...find('App Services', 'App Services', 'web', 'Open the web app that currently keeps a database password in its settings.'),
      { sc: web('Overview'), t: 'menu:Identity', say: 'Open **app-orders-prod**. Under **Settings**, select **Identity**.' },
      { sc: web('Identity', [form([{ h: 'System assigned', f: [['Status', 'Off|*On', 'r'], ro('Object (principal) ID', '0b1e0000-…-a900')] }], 'Save'), note('System-assigned: created with the app, deleted with the app. Use a user-assigned identity when several resources share the same access.', 'info')]), t: 'btn:Save', say: 'Switch **System assigned** to **On** and **Save**. Azure creates a service principal in Microsoft Entra ID that only this app can use.' },
      { sc: web('Identity', [tbl(['Role', 'Scope', 'Resource'], [], 'Azure role assignments', ['Add role assignment (Preview)'])]), t: 'cmd:Add role assignment (Preview)', say: 'The identity has no access yet. Select **Azure role assignments → Add role assignment**.' },
      { sc: web('Identity'), t: 'btn:Save', say: 'Pick the **smallest scope** and the **smallest role**: Key Vault, the vault itself, **Key Vault Secrets User**.', pane: pane('Add role assignment', [{ f: [sel('Scope', 'Key Vault'), sel('Subscription', 'Contoso Production'), sel('Resource', 'kv-orders-prod'), sel('Role', 'Key Vault Secrets User')] }], ['Save', 'Cancel']) },
      { sc: web('Environment variables', [tbl(['Name', 'Value', 'Source'], [['DB_PASSWORD', '@Microsoft.KeyVault(VaultName=kv-orders-prod;SecretName=db-password)', 'Key vault reference · Resolved']], 'App settings', ['+ Add', 'Advanced edit'])]), t: 'row:DB_PASSWORD', say: 'The setting is now a **Key Vault reference**. The app reads the secret with its identity, and no password lives in the app, the repo or the pipeline.' },
    ],
  },

  /* 6 */
  'sec-id-kv-deploy': {
    title: 'Create a Key Vault with RBAC, protection and a firewall',
    steps: [
      ...find('Key vaults', 'Key vaults', 'kv', 'Search for **Key vaults** and select **+ Create**.'),
      { sc: wiz('Create a key vault', ['Key vaults'], ['Basics', 'Access configuration', 'Networking', 'Tags', 'Review + create'], 0, [{ f: [sel('Subscription *', 'Contoso Production'), sel('Resource group *', RG), txt('Key vault name *', 'kv-orders-prod'), sel('Region *', 'East US'), sel('Pricing tier *', 'Standard'), sel('Days to retain deleted vaults *', '90'), ['Purge protection', 'Disable purge protection|*Enable purge protection (enforce a mandatory retention period for deleted vaults and vault objects)', 'r']] }]), t: 'tab:Access configuration', say: '**Standard** is software-protected keys, **Premium** adds HSM-backed keys. The retention days and **purge protection** matter now: retention can\'t be changed later, and purge protection can\'t be turned off once it is on.' },
      { sc: wiz('Create a key vault', ['Key vaults'], ['Basics', 'Access configuration', 'Networking', 'Tags', 'Review + create'], 1, [{ f: [['Permission model', '*Azure role-based access control (recommended)|Vault access policy', 'r'], ['Resource access', 'Azure Virtual Machines for deployment|Azure Resource Manager for template deployment|Azure Disk Encryption for volume encryption', 'c']] }]), t: 'tab:Networking', say: 'Choose **Azure role-based access control**. It gives one place to manage and audit access, and lets you scope a role to a single secret. Access policies are the older model.' },
      { sc: wiz('Create a key vault', ['Key vaults'], ['Basics', 'Access configuration', 'Networking', 'Tags', 'Review + create'], 2, [{ f: [['Enable public access', '*Enabled', 'tg'], ['Public access scope', 'Enable from all networks|*Enable from selected virtual networks and IP addresses|Disable public access (private endpoint only)', 'r'], ['Allow trusted Microsoft services to bypass this firewall', '*Yes', 'c'], ro('Firewall IPv4 addresses', '203.0.113.0/24')] }], 'Firewall rules apply to data-plane calls, which includes browsing secrets in the portal from a machine outside the allowed ranges.'), t: 'tab:Review + create', say: 'Limit the vault to **selected networks**, or disable public access and use a **private endpoint**. Trusted Microsoft services can still bypass the firewall, but only the ones on Microsoft\'s list.' },
      { sc: wiz('Create a key vault', ['Key vaults'], ['Basics', 'Access configuration', 'Networking', 'Tags', 'Review + create'], 4, [{ h: 'Summary', f: [ro('Permission model', 'Azure role-based access control'), ro('Purge protection', 'Enabled'), ro('Soft delete retention', '90 days'), ro('Public network access', 'Selected networks')] }]), t: 'btn:Create', say: 'Review and **Create**. CLI: `az keyvault create -n kv-orders-prod -g rg-sec-prod --enable-rbac-authorization true --enable-purge-protection true`.' },
      { sc: kv('Access control (IAM)', [tbl(['Principal', 'Role', 'Scope'], [['app-orders-prod (managed identity)', 'Key Vault Secrets User', 'This resource'], ['ci-pipeline', 'Key Vault Secrets Officer', 'This resource'], ['secops-admins', 'Key Vault Administrator', 'This resource']], 'Role assignments')]), t: 'row:app-orders-prod (managed identity)', say: 'Last step: roles. The app gets **Secrets User**, the pipeline gets **Secrets Officer**, and a small admin group gets **Key Vault Administrator**. Being subscription Owner reads no secrets.' },
    ],
  },

  /* 7 */
  'sec-id-kv-objects': {
    title: 'Create a secret, a rotating key and a renewing certificate',
    steps: [
      { sc: kv('Secrets', [tbl(['Name', 'Status', 'Expiration date'], [['db-password', 'Enabled', '30 Mar 2027']], 'Secrets', ['+ Generate/Import', 'Refresh', 'Manage deleted secrets'])]), t: 'cmd:+ Generate/Import', say: 'In **kv-orders-prod** open **Secrets** and select **+ Generate/Import**.' },
      { sc: kv('Secrets'), t: 'btn:Create', say: 'Set the **expiration date** and the **content type**. Each save of the same name creates a **new version**. Secrets have no built-in rotation, so wire the **Near expiry** event to a function.', pane: pane('Create a secret', [{ f: [sel('Upload options', 'Manual'), txt('Name *', 'db-password'), txt('Secret value *', '••••••••••••'), txt('Content type', 'text/plain'), ['Set expiration date', '*Yes', 'c'], txt('Expiration date', '30 Mar 2027')] }], ['Create', 'Cancel']) },
      { sc: kv('Keys', [tbl(['Name', 'Type', 'Status', 'Rotation'], [['cmk-storage', 'RSA 3072', 'Enabled', 'Auto-rotate 60 days after creation']], 'Keys', ['+ Generate/Import', 'Manage deleted keys'])]), t: 'row:cmk-storage', say: 'Open **Keys**. Keys do have a **rotation policy**, and a key can be backed by an HSM on the Premium tier.' },
      { sc: kv('Keys'), t: 'btn:Save', say: 'Choose when to rotate, when the key expires and when to **notify** owners. Services that use the key without pinning a version pick up the new one.', pane: pane('Rotation policy · cmk-storage', [{ f: [['Enable auto rotation', 'On', 'tg'], sel('Expiry time', '1 year'), sel('Rotation time', '60 days after creation'), sel('Notification time', '30 days before expiry')] }], ['Save', 'Cancel']) },
      { sc: kv('Certificates', [tbl(['Name', 'Status', 'Expiration date', 'Lifetime action'], [['cert-api-prod', 'Enabled', '30 Sep 2027', 'Auto-renew at 80% lifetime']], 'Certificates', ['+ Generate/Import'])]), t: 'row:cert-api-prod', say: 'A certificate can **auto-renew** at a set percentage of its lifetime when the issuer is integrated, or email you at a set time if you want to renew it yourself.' },
      { sc: kv('Secrets', [tbl(['Name', 'Deleted', 'Scheduled purge date'], [['old-api-key', '3 days ago', 'in 87 days']], 'Manage deleted secrets', ['Recover', 'Purge']), note('Purge needs a separate permission, the Key Vault Purge Operator role. With purge protection on, nobody can purge early.', 'info')]), t: 'cmd:Recover', say: 'A deleted secret is in **soft-deleted** state and can be **recovered** until the retention period ends.' },
    ],
  },

  /* 8 */
  'sec-id-defender-kv': {
    title: 'Turn on Defender for Key Vault and read an alert',
    steps: [
      ...find('Microsoft Defender for Cloud', 'Microsoft Defender for Cloud', 'defender', 'Search for **Microsoft Defender for Cloud**.'),
      { sc: def('Environment settings', [tbl(['Name', 'Defender plans'], [['Contoso Production', '3 of 13 plans on']], 'Environments')]), t: 'row:Contoso Production', say: 'Open **Environment settings** and select the subscription.' },
      { sc: env('Defender plans', [tbl(['Plan', 'Status'], [['Defender CSPM', 'On'], ['Servers', 'Off'], ['Key Vault', 'Off'], ['Storage', 'On']], 'Cloud Workload Protection (CWP)')]), t: 'row:Key Vault', say: 'On **Defender plans**, find **Key Vault** and switch it **On**, then **Save**. It watches data-plane activity and raises alerts about unusual or suspicious access.' },
      { sc: def('Security alerts', [tbl(['Severity', 'Resource', 'Status'], [['Access from a TOR exit node to a key vault', 'Medium', 'kv-orders-prod', 'Active'], ['Suspicious secret listing and query in a key vault', 'Medium', 'kv-orders-prod', 'Active']], 'Security alerts')]), t: 'row:Access from a TOR exit node to a key vault', say: 'Alerts appear under **Security alerts**: access from a **TOR exit node**, a **suspicious IP**, an unusual user, or a burst of list-then-get calls that looks like secret dumping.' },
      { sc: kv('Networking', [form([{ h: 'Firewalls and virtual networks', f: [['Allow access from', 'All networks|*Selected networks', 'r'], ro('Firewall IPv4 addresses', '203.0.113.0/24')] }], 'Apply'), note('Respond: verify the caller with its owner, then tighten the firewall and remove access that should not exist. Don\'t dismiss an alert just because you recognise the user.', 'warn')]), t: 'btn:Apply', say: 'Respond: confirm with the owner, **tighten the firewall**, remove access that shouldn\'t exist and rotate any secret that was read.' },
    ],
  },

  /* 9 */
  'sec-id-policy-deny': {
    title: 'Assign a Deny policy and read compliance',
    steps: [
      ...find('Policy', 'Policy', 'policy', 'Search for **Policy**.'),
      { sc: policy('Definitions', [tbl(['Name', 'Type', 'Category'], [['Storage accounts should restrict network access', 'Built-in', 'Storage'], ['Key vaults should have purge protection enabled', 'Built-in', 'Key Vault'], ['Allowed locations', 'Built-in', 'General']], 'Definitions', ['+ Policy definition', '+ Initiative definition'])]), t: 'row:Key vaults should have purge protection enabled', say: 'Open **Definitions**. A definition is the rule (`if` the condition, `then` the effect). An **initiative** is a bundle of definitions.' },
      { sc: policy('Assignments'), t: 'btn:Next', say: 'Pick the **scope** (a management group covers every subscription below it), optional **exclusions**, and the **policy definition**.', pane: pane('Assign policy · Basics', [{ f: [sel('Scope *', 'Contoso Production'), sel('Exclusions', 'rg-sandbox'), sel('Policy definition *', 'Key vaults should have purge protection enabled'), txt('Assignment name *', 'kv-purge-protection'), ['Policy enforcement', '*Enabled|Disabled', 'r']] }], ['Next', 'Cancel']) },
      { sc: policy('Assignments'), t: 'btn:Review + create', say: 'The **Parameters** tab sets the **Effect**: *Audit* flags, *Deny* refuses the deployment, *Disabled* switches it off. Choose **Deny** for a rule you mean to enforce.', pane: pane('Assign policy · Parameters', [{ f: [['Effect', 'Audit|*Deny|Disabled', 'r']] }], ['Review + create', 'Cancel']) },
      { sc: policy('Compliance', [tbl(['Name', 'Scope', 'Compliance state', 'Non-compliant resources'], [['kv-purge-protection', 'Contoso Production', 'Non-compliant', '2'], ['Allowed locations', 'Contoso Production', 'Compliant', '0']], 'Policy compliance', ['Refresh']), note('Deny does not delete what already exists. Existing key vaults without purge protection show as non-compliant until you fix them.', 'info')]), t: 'row:kv-purge-protection', say: 'Under **Compliance**, new key vaults without purge protection are now refused. The two existing ones show as **non-compliant** and need a fix.' },
      { sc: policy('Remediation', [tbl(['Task', 'Policy', 'Status'], [], 'Remediation tasks', ['+ Create remediation task']), note('DeployIfNotExists and Modify policies fix existing resources through a remediation task that uses the assignment\'s managed identity. Audit and Deny policies have nothing to remediate automatically.', 'info')]), t: 'menu:Compliance', say: 'Only **Modify** and **DeployIfNotExists** can fix existing resources, through a **remediation task**.' },
    ],
  },

  /* 10 */
  'sec-id-defender-standards': {
    title: 'Add a regulatory standard and work a recommendation',
    steps: [
      { sc: def('Regulatory compliance', [{ b: 'cards', items: [{ t: 'Microsoft cloud security benchmark', v: '62%', s: 'Default standard', c: 'warn' }, { t: 'NIST SP 800-53 R5', v: 'Not enabled', s: 'Add it', c: 'info' }] }]), t: 'menu:Environment settings', say: 'Every subscription starts with the **Microsoft cloud security benchmark** in the **Regulatory compliance** dashboard. To add another standard, open **Environment settings**.' },
      { sc: env('Security policy', [tbl(['Standard', 'Type', 'Status'], [['Microsoft cloud security benchmark', 'Security benchmark', 'On'], ['PCI DSS v4.0.1', 'Regulatory', 'Off'], ['NIST SP 800-53 R5.1.1', 'Regulatory', 'Off'], ['ISO IEC 27001:2022', 'Regulatory', 'Off']], 'Industry & regulatory standards', ['Add more standards'])]), t: 'row:NIST SP 800-53 R5.1.1', say: 'Under **Security policy** pick the standard that matches your audit, such as PCI DSS, NIST or ISO 27001, and select **Enable**. Some standards need the Defender CSPM plan.' },
      { sc: def('Regulatory compliance', [tbl(['Control', 'Resources passed', 'Status'], [['AC-2 Account management', '14 of 19', 'Failed'], ['SC-28 Protection of information at rest', '31 of 40', 'Failed'], ['AU-6 Audit review', '8 of 8', 'Passed']], 'NIST SP 800-53 R5.1.1', ['Download report', 'Manage compliance policies'])]), t: 'row:SC-28 Protection of information at rest', say: 'Each **control** is checked by automated assessments. Open a failed control to see the resources behind it. Controls that need people or paperwork show as manual.' },
      { sc: def('Recommendations', [tbl(['Recommendation', 'Severity', 'Resources', 'Status'], [['Storage accounts should restrict network access', 'High', '6', 'Unhealthy'], ['Key vaults should have purge protection enabled', 'Medium', '2', 'Unhealthy']], 'Recommendations', ['Governance', 'Download CSV'])]), t: 'row:Storage accounts should restrict network access', say: 'Failed assessments become **recommendations**. Each one lists the unhealthy resources and **remediation steps**, and some offer **Fix** or **Deny** to stop new offenders.' },
      { sc: def('Recommendations'), t: 'btn:Assign owner', say: 'Use a **governance rule** or **Assign owner** with a due date so the right team fixes it. As recommendations are fixed, the **secure score** and the compliance percentage rise.', pane: pane('Governance · Assign owner', [{ f: [sel('Owner', 'platform-team@contoso.com'), txt('Remediation due date', '31 Jan 2027'), ['Email notification', '*On', 'tg']] }], ['Assign owner', 'Cancel']) },
    ],
  },

  /* 11 */
  'sec-id-backup-security': {
    title: 'Protect backups: always-on soft delete, immutability and a Resource Guard',
    steps: [
      { sc: rsv('Properties', [tbl(['Setting', 'Value'], [['Soft delete', 'Enabled (14 days)'], ['Immutable vault', 'Not enabled'], ['Multi-user authorization', 'Not enabled'], ['Encryption', 'Microsoft-managed keys']], 'Security settings', ['Update'])]), t: 'cmd:Update', say: 'Open the vault, then **Properties → Security Settings → Update**. This is where soft delete, immutability and multi-user authorization live.' },
      { sc: rsv('Properties'), t: 'btn:Update', say: 'Set soft delete to **Enable always-on soft delete** and keep the retention at least 14 days (up to 180). **Always-on** can\'t be turned off, which is what takes this option away from an attacker.', pane: pane('Security settings', [{ f: [['Enable soft delete for cloud workloads', '*On', 'tg'], ['Enable always-on soft delete', '*On', 'tg'], txt('Soft delete retention period (days)', '30')] }], ['Update', 'Cancel']) },
      { sc: rsv('Properties'), t: 'btn:Update', say: '**Immutable vault** stops recovery points being deleted before they expire. **Lock** it only when you are sure, because locking is irreversible.', pane: pane('Immutable vault', [{ f: [['Enable vault immutability', '*On', 'tg'], ['Lock', 'Not locked', 'i']] }], ['Update', 'Cancel']) },
      { sc: guard('Protected operations', [tbl(['Operation', 'Protected'], [['Disable soft delete or security features', 'Yes (mandatory)'], ['Remove MUA protection', 'Yes (mandatory)'], ['Delete protection', 'Yes'], ['Modify policy', 'Yes'], ['Restore', 'No']], 'Protected operations')]), t: 'menu:Protected vaults', say: 'Create a **Resource Guard** in a **different subscription or tenant**, owned by a security team. It lists the critical operations that will need a second approval.' },
      { sc: rsv('Properties', [tbl(['Setting', 'Value'], [['Multi-user authorization', 'Enabled · Resource Guard: rg-guard-orders'], ['Soft delete', 'Always-on (30 days)'], ['Immutable vault', 'Enabled']], 'Security settings')]), t: 'menu:Locks', say: 'Back on the vault, **Multi-user authorization → Update**, pick the guard. Now disabling soft delete or deleting protection needs the guard\'s owner to approve. Finish with a **CanNotDelete lock** on the resource group so the vault itself can\'t be removed by accident.' },
    ],
  },

  /* 12 */
  'sec-id-iac-scan': {
    title: 'Scan Bicep in a pipeline and enforce policy at deployment',
    steps: [
      { sc: def('Environment settings', [tbl(['Name', 'Type'], [['contoso-platform', 'GitHub connector'], ['contoso-ado', 'Azure DevOps connector']], 'DevOps security')]), t: 'row:contoso-platform', say: 'In Defender for Cloud, connect GitHub or Azure DevOps under **Environment settings**. The connector brings repository findings into the same console.' },
      { sc: def('Recommendations', [tbl(['Recommendation', 'Severity', 'Repos'], [['Code repositories should have infrastructure as code scanning findings resolved', 'Medium', '3'], ['Code repositories should have secret scanning findings resolved', 'High', '1']], 'DevOps recommendations')]), t: 'row:Code repositories should have infrastructure as code scanning findings resolved', say: 'The pipeline task **Microsoft Security DevOps** runs template and IaC scanners on every pull request, and the results appear as **recommendations**, so the fix happens before deployment.' },
      { sc: list('Pipeline run · Microsoft Security DevOps', 'policy', ['Tool', 'File', 'Severity'], [['Public blob access is allowed', 'Template Analyzer', 'main.bicep', 'High'], ['Key vault purge protection is off', 'Template Analyzer', 'main.bicep', 'Medium']]), t: 'row:Public blob access is allowed', say: 'In the pipeline, the **Microsoft Security DevOps** task with the **IaC** category scans Bicep and ARM files, and `az deployment group what-if` previews the change before anything is deployed.' },
      { sc: policy('Assignments', [tbl(['Name', 'Scope', 'Effect'], [['storage-no-public-blob', 'Contoso Production', 'Deny'], ['kv-purge-protection', 'Contoso Production', 'Deny']], 'Assignments', ['+ Assign policy', '+ Assign initiative'])]), t: 'row:storage-no-public-blob', say: 'Scanning catches a bad template early, and **Azure Policy** is the backstop: even if a bad template slips through, a Deny assignment refuses the deployment. Treat the policy assignments themselves as code in the same repository.' },
    ],
  },
};
