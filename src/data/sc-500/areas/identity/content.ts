/**
 * SC-500 identity and governance: problem cards, exam-format items, games,
 * comparisons and service cards. Exam items are ORIGINAL, written from the
 * skills outline; none are real or recalled exam questions. Prices ($) are
 * illustrative and shown in the learner's currency.
 */
import type { ProblemSolution } from '../../../az-900/problem-solution';
import type { FormatItem } from '../../../az-900/exam-items';
import type { SortSet, Riddle } from '../../../az-900/games';
import type { Comparison } from '../../../az-900/compare';
import type { Service } from '../../../az-900/services';

const ps = (problem: string, solution: string, tool: string, pairs: [string, string, string][]): ProblemSolution => ({ problem, solution, tool, pairs: pairs.map(([icon, pain, fix]) => ({ icon, pain, fix })) });

export const PROBLEMS: Record<string, ProblemSolution> = {
  'privileged-identity-management': ps('Six people are permanent Global Administrators, and one of their laptops was stolen.', 'Make the roles eligible: activate for a few hours, with MFA, a reason and an approver.', 'Privileged Identity Management', [['🔑', 'Admin rights 24 hours a day', 'Eligible roles, activated just in time'], ['🤷', 'Nobody knows why a role was used', 'Justification and audit history'], ['🧹', 'Old admins keep access', 'Access reviews']]),
  'conditional-access-policies': ps('A stolen password signed in from another continent at 3 a.m. and nothing stopped it.', 'Write if-then sign-in rules: MFA outside the office, block risky or legacy sign-ins.', 'Conditional Access', [['🌍', 'Sign-ins from anywhere', 'Location and risk conditions'], ['📜', 'Legacy protocols skip MFA', 'Block legacy authentication'], ['🧪', 'Fear of locking everyone out', 'Report-only mode and What If']]),
  'mfa-and-passwordless': ps('Phishing emails keep collecting passwords and SMS codes.', 'Move admins to passkeys and Windows Hello, and require a phishing-resistant strength.', 'Authentication methods and strengths', [['🎣', 'Codes can be phished', 'Phishing-resistant methods'], ['📱', 'Weak methods still allowed', 'Authentication strengths'], ['🆘', 'Locked-out users call the help desk', 'Temporary Access Pass']]),
  'app-registrations-and-consent': ps('An employee clicked Accept on a "free PDF tool" and it can now read the whole mailbox.', 'Restrict user consent to verified publishers, add an admin consent workflow and review grants.', 'Enterprise applications and consent settings', [['🪤', 'Users approve anything', 'Consent limited to low-impact permissions'], ['🕳️', 'Nobody reviews grants', 'Review and revoke permissions'], ['🔐', 'Client secrets in code', 'Certificates, federated credentials, managed identity']]),
  'managed-identities-security': ps('A database password sits in an app setting, a build log and three chat threads.', 'Give the app an identity Azure manages, and grant it a role on the resource.', 'Managed identities', [['🗝️', 'Passwords to rotate and leak', 'No credential to store'], ['🧩', 'Every app needs its own secret', 'One identity per app, or shared user-assigned'], ['🔎', 'No clear audit trail', 'Sign-ins and role assignments show who']]),
  'key-vault-deploy-and-access': ps('Anyone with Contributor on the subscription could reach the production secrets.', 'Deploy the vault with RBAC, purge protection and a firewall, and grant data roles only to those who need them.', 'Azure Key Vault', [['🏢', 'Wide management roles read secrets', 'Data roles such as Secrets User'], ['🌐', 'Vault open to the internet', 'Firewall or private endpoint'], ['🗑️', 'Deleted by mistake or on purpose', 'Soft delete and purge protection']]),
  'key-vault-keys-secrets-certificates': ps('A certificate expired on a Friday night and the checkout page went down.', 'Set expiry, rotation and renewal on every key, secret and certificate.', 'Key Vault objects', [['⏰', 'Expiry surprises', 'Near-expiry events and renewal'], ['🔄', 'Keys never rotate', 'Rotation policy on keys'], ['💾', 'No copy of a critical key', 'Backup and restore of keys']]),
  'defender-for-key-vault-and-secret-scanning': ps('Someone read every secret in the vault from an unknown address and nobody noticed.', 'Turn on Defender for Key Vault, and scan machines and code for secrets left lying around.', 'Defender for Key Vault and Defender CSPM', [['🚨', 'Silent secret dumping', 'Alerts on unusual access'], ['📂', 'Keys saved in plain text files', 'Agentless secrets scanning'], ['🧭', 'Which leak matters most?', 'Attack paths']]),
  'azure-policy-security-controls': ps('Someone created a public storage account in an unapproved region.', 'Assign Azure Policy with Deny and DeployIfNotExists effects at the management group.', 'Azure Policy', [['🧱', 'Bad configurations get deployed', 'Deny effect'], ['🩹', 'Old resources stay wrong', 'Remediation tasks'], ['✍️', 'No built-in rule fits', 'Custom policy definitions']]),
  'defender-for-cloud-standards-and-compliance': ps('The auditor wants proof that you meet PCI DSS, and the spreadsheet is out of date.', 'Assign the standard in Defender for Cloud and work through the failing recommendations.', 'Defender for Cloud regulatory compliance', [['📋', 'Manual compliance evidence', 'Regulatory compliance dashboard'], ['📉', 'A long list with no order', 'Secure score and recommendations'], ['🔔', 'Owners do not know what is theirs', 'Governance rules']]),
  'rbac-built-in-and-custom-roles': ps('No built-in role gives the support team "restart a VM" and nothing else.', 'Write a custom role with exactly those actions and assign it at one scope.', 'Azure RBAC custom roles', [['🎚️', 'Built-in roles too wide', 'Custom role with Actions'], ['🧭', 'Mixing up two role systems', 'Azure roles vs Entra roles'], ['👥', 'Per-person assignments', 'Assign to groups']]),
  'remediate-overprivileged-access': ps('An audit found nine subscription Owners and a contractor with Contributor on everything.', 'List privileged assignments, replace them with narrow roles and review access on a schedule.', 'RBAC review and access reviews', [['👑', 'Too many Owners', 'No more than three, ideally eligible'], ['🌐', 'Roles at subscription scope', 'Move down to resource group'], ['🧹', 'Access nobody remembers', 'Access reviews']]),
  'locks-and-backup-security': ps('An attacker with stolen admin rights deleted the production VMs and their backups in ten minutes.', 'Lock the resources and make backups hard to delete: soft delete, immutability and a second approver.', 'Resource locks and Azure Backup security', [['🔒', 'Accidental deletes', 'CanNotDelete lock'], ['⏳', 'Backups deleted too', 'Always-on soft delete'], ['👥', 'One admin can do everything', 'Multi-user authorization']]),
  'security-as-code': ps('A template change opened a storage account to the internet and nobody saw it until the scan.', 'Scan templates in the pipeline, preview with what-if and let policy refuse the rest.', 'Infrastructure as code security', [['🧾', 'Mistakes ship with the template', 'IaC scanning on pull requests'], ['👀', 'Surprise changes', 'what-if before deploy'], ['🛑', 'A bad deploy still gets through', 'Azure Policy as the backstop']]),
};

export const ITEMS: FormatItem[] = [
  { kind: 'yesno', id: 'sec-id-yn-pim', domain: 1, objective: '1.1.1', scenario: 'Contoso uses Microsoft Entra ID P2. Dana Cruz is made eligible for the Contributor role on Subscription1 in Privileged Identity Management. The role setting requires MFA and approval on activation, and the maximum activation duration is four hours.', statements: [
    { text: 'Dana can create resources in Subscription1 before she activates the role.', answer: false },
    { text: 'After an approved activation, Dana holds Contributor for at most four hours.', answer: true },
    { text: 'The eligible assignment gives Dana permission to approve her own activation request.', answer: false },
  ], explanation: 'An **eligible** assignment grants no access until it is **activated**. Activation lasts at most the configured maximum, and the approvers named in the role setting decide the request.' },
  { kind: 'order', id: 'sec-id-order-ca', domain: 1, objective: '1.1.2', question: 'You must require MFA for all users outside the corporate network without risking a tenant-wide lockout. Which four actions should you perform in sequence?', actions: ['Create a named location for the corporate network', 'Create the Conditional Access policy in report-only mode and exclude two emergency access accounts', 'Review the sign-in logs and run What If for test users', 'Change the policy state to On', 'Disable security defaults after assigning Microsoft Entra ID P1', 'Assign the policy to guests only'], answer: [0, 1, 2, 3], explanation: 'Define the **named location**, create the policy in **report-only** with **emergency access accounts excluded**, validate with sign-in logs and **What If**, then enforce it. Security defaults must be off before custom policies are used, but that is not part of this sequence of four.' },
  { kind: 'dropdown', id: 'sec-id-dd-strength', domain: 1, objective: '1.1.3', question: 'Complete the configuration.', parts: [
    'Administrators must sign in only with methods that cannot be phished. In a Conditional Access policy, set the grant control to require ',
    { options: ['multifactor authentication', 'an authentication strength', 'a compliant device'], answer: 1 },
    ' and select the built-in ',
    { options: ['Multifactor authentication', 'Passwordless MFA', 'Phishing-resistant MFA'], answer: 2 },
    ' strength. Users can then register ',
    { options: ['SMS codes', 'passkeys (FIDO2)', 'security questions'], answer: 1 },
    ' to meet it.',
  ], explanation: 'An **authentication strength** names the allowed methods. **Phishing-resistant MFA** includes passkeys (FIDO2), Windows Hello for Business and certificate-based authentication. SMS and security questions are not part of it.' },
  { kind: 'yesno', id: 'sec-id-yn-consent', domain: 1, objective: '1.1.5', scenario: 'User consent in a tenant is set to "Allow user consent for apps from verified publishers, for selected permissions". The admin consent workflow is enabled and reviewers are assigned.', statements: [
    { text: 'A user can grant a permission that you classified as low impact to an app from a verified publisher.', answer: true },
    { text: 'A user can grant any delegated permission to any app, whatever its publisher.', answer: false },
    { text: 'When a user cannot consent, the user can send a request to the reviewers.', answer: true },
  ], explanation: 'The setting limits user consent to **verified publishers** and to **permissions you classified as low impact**. Everything else needs an administrator, and the **admin consent workflow** lets users ask.' },
  { kind: 'order', id: 'sec-id-order-mi', domain: 1, objective: '1.1.6', question: 'A web app in Azure App Service must read secrets from a key vault that uses Azure RBAC, with no stored credential. Which three actions should you perform in sequence?', actions: ['Enable the system-assigned managed identity on the web app', 'Assign the Key Vault Secrets User role to the identity at the vault scope', 'Reference the secret in the app by using a Key Vault reference or the SDK with DefaultAzureCredential', 'Create a client secret for an app registration', 'Assign the Key Vault Contributor role to the identity'], answer: [0, 1, 2], explanation: 'The identity must exist first, then it needs a **data role** (Secrets User reads secret values), then the app uses it. A client secret is a stored credential, and **Key Vault Contributor** manages the vault but does not read secrets.' },
  { kind: 'dropdown', id: 'sec-id-dd-kv', domain: 1, objective: '1.2.2', question: 'Complete the configuration.', parts: [
    'To stop anyone, including an administrator, from permanently deleting a vault before the retention period ends, enable ',
    { options: ['soft delete', 'purge protection', 'a resource lock'], answer: 1 },
    '. Soft delete retention can be set from ',
    { options: ['1 to 30 days', '7 to 90 days', '30 to 365 days'], answer: 1 },
    ' when the vault is created, and purge protection ',
    { options: ['can be turned off later', 'cannot be turned off once enabled'], answer: 1 },
    '.',
  ], explanation: '**Purge protection** blocks permanent deletion until the retention period passes. Retention is **7 to 90 days** and is set at creation. Once purge protection is on, it cannot be disabled.' },
  { kind: 'yesno', id: 'sec-id-yn-kvfw', domain: 1, objective: '1.2.4', scenario: 'A key vault named kv1 has the firewall enabled with one allowed IPv4 range and "Allow trusted Microsoft services to bypass this firewall" turned on. Public network access is not disabled.', statements: [
    { text: 'A user on a laptop outside the allowed range can list secrets in the portal.', answer: false },
    { text: 'A private endpoint is required for a trusted Microsoft service on the supported list to reach kv1.', answer: false },
    { text: 'Azure DevOps hosted agents are admitted by the trusted services bypass.', answer: false },
  ], explanation: 'The firewall applies to **data-plane** calls, including the portal, so the laptop is refused. **Trusted services** on Microsoft\'s list bypass the firewall without a private endpoint, but services that are not on the list, such as Azure DevOps, still need an IP rule, a virtual network rule or a private endpoint.' },
  { kind: 'order', id: 'sec-id-order-policy', domain: 1, objective: '1.3.1', question: 'Every existing and new storage account in a subscription must have public network access disabled. Which three actions should you perform in sequence?', actions: ['Assign a built-in DeployIfNotExists or Modify policy that disables public network access, with a managed identity', 'Grant the assignment\'s managed identity the role it needs', 'Create a remediation task for the assignment', 'Assign the policy with the Audit effect only', 'Apply a ReadOnly lock to the subscription'], answer: [0, 1, 2], explanation: 'A **Modify** or **DeployIfNotExists** assignment fixes new resources and needs a **managed identity** with the right role. A **remediation task** then fixes the ones that already exist. Audit only reports, and a ReadOnly lock would block the remediation.' },
  { kind: 'yesno', id: 'sec-id-yn-rbac', domain: 1, objective: '1.3.6', scenario: 'You create a custom Azure role named VM Operator with Actions Microsoft.Compute/virtualMachines/start/action and Microsoft.Compute/virtualMachines/restart/action, and AssignableScopes set to /subscriptions/sub1/resourceGroups/rg-app.', statements: [
    { text: 'You can assign VM Operator on rg-app.', answer: true },
    { text: 'You can assign VM Operator on a resource group named rg-data in the same subscription.', answer: false },
    { text: 'A holder of VM Operator can read the contents of blobs in a storage account in rg-app.', answer: false },
  ], explanation: 'A custom role can only be assigned inside its **AssignableScopes**. Its **Actions** list is the entire permission set, so it grants nothing about blob data, which needs **DataActions**.' },
  { kind: 'dropdown', id: 'sec-id-dd-backup', domain: 1, objective: '1.3.8', question: 'Complete the configuration.', parts: [
    'To make sure a single compromised backup administrator cannot disable soft delete or stop protection and delete data, protect the vault with ',
    { options: ['multi-user authorization by using a Resource Guard', 'a ReadOnly lock on the vault', 'geo-redundant storage'], answer: 0 },
    ' that is created in ',
    { options: ['the same subscription as the vault', 'a separate subscription or tenant owned by a security team'], answer: 1 },
    ', and set soft delete to ',
    { options: ['disabled', 'always-on'], answer: 1 },
    '.',
  ], explanation: '**Multi-user authorization** requires approval from the Resource Guard owner for critical operations. Keeping the guard in a **separate subscription or tenant** removes the single point of control. **Always-on** soft delete cannot be disabled.' },
];

export const SORT: SortSet[] = [
  {
    id: 'sec-id-who-protects-what',
    title: 'Which control stops it?',
    icon: '🛡️',
    intro: 'Drop each risk into the control that addresses it.',
    topic: 'conditional-access-policies',
    buckets: ['Conditional Access', 'Privileged Identity Management', 'Key Vault controls', 'Azure Policy'],
    items: [
      { text: 'Require MFA when a user signs in from an unfamiliar country', bucket: 0, why: 'Location is a Conditional Access condition and MFA is a grant control.' },
      { text: 'An admin role that should only exist for a few hours with an approver', bucket: 1, why: 'Eligible assignments with activation, approval and a time limit are PIM.' },
      { text: 'Stop anyone permanently deleting a vault before 90 days pass', bucket: 2, why: 'Purge protection blocks permanent deletion until retention ends.' },
      { text: 'Refuse a storage account that allows public blob access', bucket: 3, why: 'A Deny assignment refuses the non-compliant deployment.' },
      { text: 'Block sign-ins that use legacy authentication', bucket: 0, why: 'A Conditional Access policy can target legacy client apps and block them.' },
      { text: 'Review every quarter whether people still need their admin role', bucket: 1, why: 'Access reviews are part of PIM and Microsoft Entra ID Governance.' },
      { text: 'Allow reads of secrets only from selected networks', bucket: 2, why: 'The Key Vault firewall and private endpoints limit the network path.' },
      { text: 'Add a required tag to resources automatically', bucket: 3, why: 'A Modify policy adds the tag, and a remediation task fixes existing resources.' },
    ],
  },
  {
    id: 'sec-id-role-or-policy',
    title: 'Role, lock or policy?',
    icon: '🎚️',
    intro: 'Pick the governance tool for each requirement.',
    topic: 'rbac-built-in-and-custom-roles',
    buckets: ['Azure RBAC', 'Resource lock', 'Azure Policy', 'Azure Backup security'],
    items: [
      { text: 'Support can restart VMs in one resource group and nothing else', bucket: 0, why: 'A custom role with start and restart actions, assigned at the resource group.' },
      { text: 'Nobody, including Owners, can delete the production group', bucket: 1, why: 'A CanNotDelete lock applies to everyone.' },
      { text: 'Only West Europe and North Europe are allowed', bucket: 2, why: 'The Allowed locations policy with Deny.' },
      { text: 'A second team must approve disabling soft delete on the vault', bucket: 3, why: 'Multi-user authorization with a Resource Guard.' },
      { text: 'Replace a subscription Owner with a narrower role', bucket: 0, why: 'Overprivileged access is fixed by changing the role assignment.' },
      { text: 'Deleted backups stay recoverable for 30 days and cannot be switched off', bucket: 3, why: 'Always-on soft delete with a 30-day retention.' },
    ],
  },
];

export const RIDDLES: Riddle[] = [
  { answer: 'Eligible assignment', topic: 'privileged-identity-management', clues: ['I give you nothing until you ask.', 'You activate me with a reason, and sometimes an approver.', 'I expire on my own after a few hours.'] },
  { answer: 'Report-only mode', topic: 'conditional-access-policies', clues: ['I record what a policy would have done.', 'Nobody is blocked while I am on.', 'You read the sign-in logs before switching to On.'] },
  { answer: 'Authentication strength', topic: 'mfa-and-passwordless', clues: ['I am a named list of allowed sign-in methods.', 'Phishing-resistant MFA is one of my built-in versions.', 'A Conditional Access grant control can demand me.'] },
  { answer: 'Admin consent workflow', topic: 'app-registrations-and-consent', clues: ['I turn a blocked click into a request.', 'Named reviewers approve or deny.', 'I matter when user consent is restricted.'] },
  { answer: 'Managed identity', topic: 'managed-identities-security', clues: ['I have no password for anyone to steal.', 'Azure creates and rotates my credentials.', 'I come in system-assigned and user-assigned forms.'] },
  { answer: 'Purge protection', topic: 'key-vault-deploy-and-access', clues: ['Soft delete is my smaller sibling.', 'Once I am on, nobody can turn me off.', 'I stop permanent deletion until retention ends.'] },
  { answer: 'Key Vault Secrets User', topic: 'key-vault-deploy-and-access', clues: ['I read secret values and do nothing else.', 'An app\'s managed identity usually gets me.', 'Owner on the subscription does not include me.'] },
  { answer: 'Remediation task', topic: 'azure-policy-security-controls', clues: ['I fix what was wrong before the policy existed.', 'I work with Modify and DeployIfNotExists.', 'I run with the assignment\'s managed identity.'] },
  { answer: 'Resource Guard', topic: 'locks-and-backup-security', clues: ['I live in a different subscription or tenant.', 'I ask a second person before a critical backup operation.', 'I am the heart of multi-user authorization.'] },
];

export const COMPARE: Comparison[] = [
  {
    slug: 'pim-eligible-vs-standing-access',
    title: 'PIM Eligible Roles vs Standing Access',
    seoTitle: 'PIM Eligible vs Standing Admin Access | SC-500',
    description: 'Privileged Identity Management eligible roles compared with permanent assignments for SC-500: risk, activation, approval, audit and licensing, with a simulation.',
    answer: 'A **standing** (permanent active) role gives access at all times, so a stolen account is an instant breach. An **eligible** role in **Privileged Identity Management** gives access only after the person **activates** it for a limited time, with MFA, a reason and optionally an approver. Both are still Azure or Microsoft Entra role assignments. PIM needs **Microsoft Entra ID P2** or ID Governance.',
    cols: ['Standing (permanent active)', 'Eligible with PIM'],
    rows: [
      ['Access when the account is stolen', 'Immediate', 'None until activated, and activation needs MFA'],
      ['Duration', 'Until someone removes it', 'A few hours per activation, set by the role setting'],
      ['Approval', 'Not possible', 'Optional, from named approvers'],
      ['Audit', 'Sign-in and role assignment logs', 'Plus justification, ticket info and audit history'],
      ['Licence', 'Included with the role assignment', 'Microsoft Entra ID P2 or ID Governance'],
      ['Typical holder', 'Break-glass emergency accounts', 'Every admin who is not an emergency account'],
    ],
    pick: [['Standing', 'the account is an emergency access (break-glass) account that must work when PIM or MFA does not'], ['Eligible', 'a person needs a privileged role now and then, which is almost always']],
    examTip: '"Reduce the time an administrator holds a privileged role" = **eligible assignment** with a short **activation duration**. "Require a second person to agree" = **approval** in the role setting. Emergency access accounts stay **permanent** and are excluded from Conditional Access.',
    sim: { mode: 'identity', start: 5, tour: 'sec-id-pim', intro: 'Make a role eligible, then activate it.' },
    lessons: ['privileged-identity-management', 'remediate-overprivileged-access'],
    faq: [['Does PIM cover Azure roles as well as Microsoft Entra roles?', 'Yes. PIM manages Microsoft Entra roles, Azure resource roles and privileged access groups.'], ['What happens to eligible assignments if the P2 licence expires?', 'PIM features stop working and eligible assignments of Microsoft Entra roles are removed. Permanent assignments are unaffected.']],
    wide: true,
  },
  {
    slug: 'key-vault-rbac-vs-access-policies',
    title: 'Key Vault Azure RBAC vs Vault Access Policies',
    seoTitle: 'Key Vault RBAC vs Access Policies | SC-500',
    description: 'Azure RBAC and vault access policies for Key Vault compared for SC-500: scope, roles, audit, who can grant access and which model to choose, with a simulation.',
    answer: 'Use **Azure RBAC** for Key Vault. It uses the same roles, scopes and audit trail as the rest of Azure, can be scoped to a single secret, and works with PIM. **Vault access policies** are the older model: permissions are set per vault, and anyone with Contributor on the vault can grant themselves access. A vault uses **one model at a time**.',
    cols: ['Azure RBAC', 'Vault access policy'],
    rows: [
      ['Where you manage it', 'Access control (IAM) on the vault, a resource group or the subscription', 'Access policies blade on the vault'],
      ['Finest scope', 'A single key, secret or certificate', 'The whole vault'],
      ['Example roles', 'Key Vault Secrets User, Secrets Officer, Crypto User, Administrator', 'Permission sets such as Get and List on secrets'],
      ['Can a Contributor grant themselves data access?', 'No. Data roles need Microsoft.Authorization/roleAssignments/write', 'Yes, because Contributor can edit access policies'],
      ['Works with PIM and conditions', 'Yes', 'No'],
      ['Recommendation', 'Recommended for new vaults', 'Legacy, migrate away'],
    ],
    pick: [['Azure RBAC', 'you are creating a vault today, or you want least privilege per secret and PIM for admins'], ['Access policies', 'an old workload still depends on them and you have not migrated yet']],
    examTip: '"Even subscription Owners must not read secrets without being granted access" points to the **RBAC** model with data roles. "Grant an app read-only access to secret values" = **Key Vault Secrets User**.',
    sim: { mode: 'massecure', start: 2, tour: 'sec-id-kv-deploy', intro: 'Read a secret with and without a data role.' },
    lessons: ['key-vault-deploy-and-access', 'managed-identities-security'],
    faq: [['Can I switch an existing vault from access policies to RBAC?', 'Yes, in Access configuration. Plan the role assignments first, because existing access policies stop applying once you switch.'], ['Does the firewall apply to both models?', 'Yes. The Key Vault firewall and private endpoints are network controls and sit in front of either permission model.']],
  },
  {
    slug: 'user-assigned-vs-system-assigned-managed-identity',
    title: 'System-Assigned vs User-Assigned Managed Identity',
    seoTitle: 'System vs User-Assigned Managed Identity | SC-500',
    description: 'System-assigned and user-assigned managed identities compared for SC-500: lifecycle, sharing, role assignment timing and when to choose each, with a simulation.',
    answer: 'A **system-assigned** identity is created with one resource and deleted with it, so it belongs to that resource only. A **user-assigned** identity is its own Azure resource that you attach to one or more resources, and it survives when they are deleted. Both give you tokens from Microsoft Entra ID with no stored credential. You still grant them roles.',
    cols: ['System-assigned', 'User-assigned'],
    rows: [
      ['Lifecycle', 'Same as the resource', 'Independent resource'],
      ['Shared across resources', 'No', 'Yes'],
      ['Role assignments', 'Made after the resource exists', 'Can be made before the resource exists'],
      ['Cleanup', 'Automatic when the resource is deleted', 'You delete it yourself'],
      ['Best for', 'One app with its own access', 'Many apps with the same access, or blue-green deployments'],
    ],
    pick: [['System-assigned', 'one resource needs access and you want automatic cleanup'], ['User-assigned', 'several resources share one access profile, or the role must exist before the resource']],
    examTip: '"Several VMs must share one identity" or "the role must be assigned before the resource is deployed" = **user-assigned**.',
    sim: { mode: 'massecure', start: 0, tour: 'sec-id-managed-identity', intro: 'Enable an identity and grant it one role.' },
    lessons: ['managed-identities-security', 'key-vault-deploy-and-access'],
    faq: [['Does a managed identity have a password I can rotate?', 'No. Azure manages and rotates the credential, and your code only requests tokens.'], ['Can a managed identity hold an Azure RBAC role and a Microsoft Entra role?', 'It can hold Azure roles directly. Microsoft Entra roles can be assigned to a managed identity too, with the usual care for privileged roles.']],
  },
];

export const SERVICES: Service[] = [
  { slug: 'privileged-identity-management', name: 'Microsoft Entra Privileged Identity Management', cat: 'Identity & Security', icon: '⏱️', model: 'Governance', what: 'Just-in-time, time-bound and approval-based access to Microsoft Entra roles, Azure roles and privileged groups, with MFA, justification, access reviews and audit history.', use: ['Replacing permanent admin roles with eligible ones', 'Approval for the most sensitive roles', 'Reviewing who still needs privileged access'], avoid: ['Emergency access accounts that must always work'], feel: 3, price: 'Needs Microsoft Entra ID P2 or ID Governance licences, roughly $9 per user per month for P2.', sim: { mode: 'identity', start: 5, tour: 'sec-id-pim', intro: 'Make a role eligible, then activate it.' }, similar: ['conditional-access', 'azure-rbac'], aws: 'IAM Identity Center temporary elevated access', lesson: 'privileged-identity-management', compare: 'pim-eligible-vs-standing-access' },
  { slug: 'conditional-access', name: 'Microsoft Entra Conditional Access', cat: 'Identity & Security', icon: '🚦', model: 'Policy engine', what: 'If-then sign-in policies that read signals such as user, location, device and risk, and then allow, require MFA or an authentication strength, or block.', use: ['MFA outside the office', 'Blocking legacy authentication', 'Requiring a compliant device for sensitive apps'], avoid: ['Authorising Azure resource actions (use Azure RBAC)'], feel: 2, price: 'Needs Microsoft Entra ID P1; risk-based conditions need P2. About $6 per user per month for P1.', sim: { mode: 'identity', start: 3, tour: 'sec-id-conditional-access', intro: 'Sign in from the office, from home and from a new country.' }, similar: ['privileged-identity-management', 'microsoft-entra-id'], aws: 'IAM conditions and Verified Access', lesson: 'conditional-access-policies' },
  { slug: 'azure-key-vault', name: 'Azure Key Vault', cat: 'Identity & Security', icon: '🔑', model: 'PaaS', what: 'A managed store for secrets, keys and certificates, with Azure RBAC, soft delete, purge protection, a firewall and private endpoints. The Premium tier adds HSM-backed keys.', use: ['App secrets and connection strings', 'Customer-managed encryption keys', 'Certificates that renew themselves'], avoid: ['Plain settings (use App Configuration)'], feel: 1, price: 'Pay per operation and per certificate or key; the Standard tier costs a few cents per 10,000 operations.', sim: { mode: 'massecure', start: 2, tour: 'sec-id-kv-deploy', intro: 'Read a secret with and without a data role.' }, similar: ['managed-identity', 'azure-policy'], aws: 'AWS Secrets Manager and KMS', lesson: 'key-vault-deploy-and-access', compare: 'key-vault-rbac-vs-access-policies' },
  { slug: 'managed-identity', name: 'Managed identities for Azure resources', cat: 'Identity & Security', icon: '🪪', model: 'Identity', what: 'An identity in Microsoft Entra ID that Azure creates and rotates for a resource, so code gets tokens without any stored credential. System-assigned or user-assigned.', use: ['App Service or Functions reading Key Vault', 'VMs calling storage or SQL with Entra authentication', 'Pipelines that deploy without secrets'], avoid: ['Callers outside Azure (use workload identity federation)'], feel: 1, price: 'Free.', sim: { mode: 'massecure', start: 0, tour: 'sec-id-managed-identity', intro: 'Try an agent with and without a role.' }, similar: ['azure-key-vault', 'azure-rbac'], aws: 'IAM roles for EC2 and Lambda', lesson: 'managed-identities-security', compare: 'user-assigned-vs-system-assigned-managed-identity' },
  { slug: 'defender-for-cloud', name: 'Microsoft Defender for Cloud', cat: 'Identity & Security', icon: '🛡️', model: 'CNAPP', what: 'Posture management and workload protection across Azure, AWS and GCP: secure score, recommendations, regulatory compliance standards, attack paths and threat alerts, including Defender for Key Vault.', use: ['Tracking compliance with PCI DSS or NIST', 'Prioritising misconfigurations', 'Threat alerts for Key Vault, storage and servers'], avoid: ['Blocking bad deployments by itself (use Azure Policy)'], feel: 3, price: 'Foundational CSPM is free; Defender CSPM and each workload plan are priced per resource.', sim: { mode: 'identity', start: 6, tour: 'sec-id-defender-standards', intro: 'Fix the top recommendations and watch the score move.' }, similar: ['azure-policy', 'azure-key-vault'], aws: 'AWS Security Hub and GuardDuty', lesson: 'defender-for-cloud-standards-and-compliance' },
];
