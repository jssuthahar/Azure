/**
 * Ready-made lab packs for teachers and teams: used by /portal/assignment/, /portal/teacher-guide/<pack>/ and the
 * schools and companies pages. "portal-…" is a practice portal lab, "<exam>/<lab>" one of the older labs. Titles,
 * minutes and answers come from the labs themselves. scripts/qa/portal-unit.ts checks that every lab exists.
 */
export interface Pack { id: string; title: string; who: string; goals: string[]; parts: { title: string; labs: string[] }[] }
const all = (...labs: string[]) => [{ title: '', labs }];
export const PACKS: Pack[] = [
  { id: 'az-900', title: 'AZ-900 starter pack', who: 'People new to Azure who are studying for AZ-900',
    goals: ['Create and find resources in a resource group', 'Explain what is billed when a virtual machine is stopped', 'Publish a file and a small website', 'Protect resources with a lock and a network rule'],
    parts: all('az-900/first-resource-group', 'portal-vm-first-web-server', 'portal-vm-still-billing', 'portal-storage-publish-image', 'portal-storage-fix-image-404', 'portal-nsg-allow-web', 'portal-app-publish', 'portal-vault-store-password', 'portal-entra-user-and-group', 'portal-monitor-first-alert', 'az-900/locks-and-tags', 'az-900/cost-detective') },
  { id: 'az-104', title: 'AZ-104 administrator pack', who: 'Administrators who already know the basics',
    goals: ['Choose storage redundancy, tiers and locks for a need', 'Find out why traffic is blocked, and fix it', 'Keep a service up behind a load balancer', 'Release an app and roll it back'],
    parts: all('portal-storage-cheaper-backups', 'az-104/adm-storage-lockdown', 'portal-vm-cut-the-bill', 'portal-nsg-lock-down-ssh', 'portal-nsg-deny-beats-allow', 'portal-lb-share-traffic', 'portal-lb-fix-probe', 'portal-app-slot-release', 'portal-app-missing-setting', 'portal-vnet-connect-two', 'portal-entra-team-access', 'portal-monitor-vm-busy', 'portal-aca-cannot-reach', 'az-104/adm-rbac-hierarchy', 'az-104/adm-ops-vm-backup') },
  { id: 'ai-200', title: 'AI-200 developer pack', who: 'Developers who build AI apps on Azure',
    goals: ['Build and run a container image', 'Store and search vectors', 'Connect parts of an app with queues and functions', 'Keep secrets out of the code and trace a request'],
    parts: all('ai-200/dev-acr', 'ai-200/dev-app-service-container', 'ai-200/dev-container-apps', 'ai-200/dev-cosmos-vector', 'ai-200/dev-service-bus', 'ai-200/dev-functions', 'portal-func-web-request', 'portal-cosmos-partition-key', 'portal-vault-app-reads-secret', 'ai-200/dev-key-vault', 'ai-200/dev-observe') },
  { id: 'sc-500', title: 'SC-500 security pack', who: 'People who secure Azure and AI workloads',
    goals: ['Give people and apps the least access they need', 'Keep secrets in a vault and prove who can read them', 'Close ports and public addresses that nobody needs', 'Read a security recommendation and act on it'],
    parts: all('portal-vault-store-password', 'portal-vault-app-reads-secret', 'portal-vault-access-denied', 'sc-500/sec-id-rbac-least-privilege', 'sc-500/sec-id-conditional-access', 'portal-entra-cannot-see', 'portal-sql-firewall-blocks', 'portal-nsg-lock-down-ssh', 'sc-500/sec-dn-nsg-network-watcher', 'sc-500/sec-dn-private-endpoint', 'sc-500/sec-cp-bastion-and-port-lockdown', 'sc-500/sec-ps-compliance-baseline') },
  { id: 'new-joiners', title: 'New joiner pack', who: 'New colleagues in their first weeks with Azure',
    goals: ['Find your way around the portal', 'Tag resources so the right team pays', 'Avoid the usual surprise on the bill', 'Store a password the safe way'],
    parts: all('az-900/first-resource-group', 'az-900/tags-chargeback', 'az-900/locks-and-tags', 'portal-vm-first-web-server', 'portal-vm-still-billing', 'portal-storage-publish-image', 'portal-nsg-allow-web', 'portal-vault-store-password', 'portal-app-publish') },
  { id: 'semester', title: 'One-semester cloud course', who: 'A class that meets once a week for 14 weeks',
    goals: ['Build and explain a small system: server, storage, network and app', 'Find and fix faults without a step-by-step guide', 'Compare two designs by cost and by what happens when something fails', 'Work against the clock in the final tests'],
    parts: [
      { title: 'Week 1: resource groups', labs: ['az-900/first-resource-group'] }, { title: 'Week 2: virtual machines', labs: ['portal-vm-first-web-server'] },
      { title: 'Week 3: what costs money', labs: ['portal-vm-still-billing', 'portal-vm-cut-the-bill'] }, { title: 'Week 4: storage', labs: ['portal-storage-publish-image', 'portal-storage-fix-image-404'] },
      { title: 'Week 5: backups and locks', labs: ['portal-storage-cheaper-backups'] }, { title: 'Week 6: network rules', labs: ['portal-nsg-allow-web', 'portal-nsg-deny-beats-allow'] },
      { title: 'Week 7: midterm', labs: ['portal-storage-exam', 'portal-vm-exam'] }, { title: 'Week 8: building networks', labs: ['az-900/build-network'] },
      { title: 'Week 9: load balancing', labs: ['portal-lb-share-traffic', 'portal-lb-survive-a-stop'] }, { title: 'Week 10: web apps', labs: ['portal-app-publish', 'portal-app-missing-setting'] },
      { title: 'Week 11: safe releases', labs: ['portal-app-slot-release'] }, { title: 'Week 12: secrets', labs: ['portal-vault-store-password', 'portal-vault-app-reads-secret'] },
      { title: 'Week 13: people and access', labs: ['az-900/identity-access'] }, { title: 'Week 14: final test', labs: ['portal-nsg-exam', 'portal-lb-exam', 'portal-app-exam', 'portal-vault-exam'] },
    ] },
];
export const packLabs = (p: Pack) => p.parts.flatMap((x) => x.labs);
