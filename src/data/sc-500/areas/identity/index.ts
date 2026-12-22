/**
 * SC-500 "identity" area (module identity-access-governance): everything this part of the course plugs into
 * the shared engines. The merge files in src/data/sc-500/*.ts import these names.
 * Exam items are ORIGINAL, written from the skills outline; none are real or
 * recalled exam questions.
 */
import type { LessonSims } from '../../../az-900/lesson-sims';
export { TOURS } from './tours';
export { PROBLEMS, ITEMS, SORT, RIDDLES, COMPARE, SERVICES } from './content';

/** Lesson slug → 3D step + portal walkthrough. */
export const SIMS: Record<string, LessonSims> = {
  'privileged-identity-management': { d3: { mode: 'identity', start: 5, intro: 'Read the Zero Trust step, then compare standing access with a role you activate for a few hours.' }, tour: { id: 'sec-id-pim', intro: 'Make Contributor eligible, then activate it with approval.' } },
  'conditional-access-policies': { d3: { mode: 'identity', start: 3, intro: 'Sign in from the office, from a new country and from an unmanaged laptop.' }, tour: { id: 'sec-id-conditional-access', intro: 'Build a policy in report-only mode and test it with What If.' } },
  'mfa-and-passwordless': { d3: { mode: 'identity', start: 2, intro: 'Use a stolen password, then sign in with a phone.' }, tour: { id: 'sec-id-auth-methods', intro: 'Enable passkeys and read the built-in authentication strengths.' } },
  'app-registrations-and-consent': { d3: { mode: 'massecure', start: 1, intro: 'Leave out the consent and watch the token exchange fail.' }, tour: { id: 'sec-id-app-consent', intro: 'Restrict user consent, add an approval workflow and review a grant.' } },
  'managed-identities-security': { d3: { mode: 'massecure', start: 0, intro: 'Call the store with no role, then with the right identity from inside the network.' }, tour: { id: 'sec-id-managed-identity', intro: 'Turn on an identity and give it Key Vault Secrets User.' } },
  'key-vault-deploy-and-access': { d3: { mode: 'massecure', start: 2, intro: 'Read a secret with a data role, then try an identity that has none.' }, tour: { id: 'sec-id-kv-deploy', intro: 'Create a vault with RBAC, purge protection and a firewall.' } },
  'key-vault-keys-secrets-certificates': { d3: { mode: 'massecure', start: 2, intro: 'Fire the rotation policy, then let a certificate near its expiry.' }, tour: { id: 'sec-id-kv-objects', intro: 'Create a secret with an expiry, a rotating key and a renewing certificate.' } },
  'defender-for-key-vault-and-secret-scanning': { d3: { mode: 'secposture', start: 7, intro: 'Read the vault from a TOR address and see the Key Vault alert.' }, tour: { id: 'sec-id-defender-kv', intro: 'Switch on Defender for Key Vault and read a TOR access alert.' } },
  'azure-policy-security-controls': { d3: { mode: 'adminidentity', start: 6, intro: 'Deploy against Deny, Audit and Modify, then run a remediation task.' }, tour: { id: 'sec-id-policy-deny', intro: 'Assign a Deny policy at subscription scope and read compliance.' } },
  'defender-for-cloud-standards-and-compliance': { d3: { mode: 'secposture', start: 4, intro: 'Fix the recommendations and watch the benchmark controls pass, then add NIST.' }, tour: { id: 'sec-id-defender-standards', intro: 'Add NIST SP 800-53, open a failed control and assign an owner.' } },
  'rbac-built-in-and-custom-roles': { d3: { mode: 'adminidentity', start: 5, intro: 'Try each role, then add a deny assignment that beats them all.' }, tour: { id: 'adm-rbac-assign', intro: 'Add a role assignment to a group at resource group scope.' } },
  'remediate-overprivileged-access': { d3: { mode: 'governance', start: 4, intro: 'Restart a VM in the right group, then try to delete one in another.' }, tour: { id: 'adm-check-access', intro: 'Use Check access and read the NotActions of Contributor.' } },
  'locks-and-backup-security': { d3: { mode: 'adminidentity', start: 7, intro: 'Delete and update under each lock.' }, tour: { id: 'sec-id-backup-security', intro: 'Turn on always-on soft delete, immutability and a Resource Guard.' } },
  'security-as-code': { d3: { mode: 'governance', start: 7, intro: 'Send one request from four tools and see the same checks run.' }, tour: { id: 'sec-id-iac-scan', intro: 'Scan Bicep in a pipeline and let Azure Policy catch the rest.' } },
};
