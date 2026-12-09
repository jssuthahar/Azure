import type { SceneSpec } from '@msdevbuild/config/scenes';

/** AZ-104: one scene per lesson (see az-900.ts for how they are shown). */
const CO = 'az-104/compute/';
const IG = 'az-104/identity-and-governance/';
const MB = 'az-104/monitor-and-backup/';
const NW = 'az-104/networking/';
const ST = 'az-104/storage/';

export const AZ104_SCENES: Record<string, SceneSpec> = {
  /* ---------------------------------------------------------- compute */
  [`${CO}app-service-backup-and-networking`]: { template: 'store', data: { box: 'Backup storage', item: 'app + DB', op: 'both' }, caption: 'App Service backs up your app and database, so you can restore it after a mistake.' },
  [`${CO}app-service-deployment-slots`]: { template: 'lever', data: { machine: 'Slot swap', from: 'Live: v1, staging: v2', to: 'Live: v2, staging: v1' }, caption: 'Test the new version in a staging slot, then swap it live with no downtime.' },
  [`${CO}app-service-plans-and-scaling`]: { template: 'lever', data: { machine: 'App Service plan', from: 'B1: 1 instance', to: 'S1: 3 instances' }, caption: 'Scale up for a bigger machine, scale out for more instances of your plan.' },
  [`${CO}app-service-tls-and-custom-domains`]: { template: 'flow', data: { steps: ['Add TXT + CNAME', 'Verify domain', 'Bind TLS cert'], item: 'www.contoso.com' }, caption: 'Prove you own the domain with DNS records, then bind a certificate for HTTPS.' },
  [`${CO}container-apps-for-admins`]: { template: 'lever', data: { machine: 'Scale rule: HTTP', from: '1 replica', to: '10 replicas' }, caption: 'Container Apps adds replicas when traffic grows, and can scale back to zero.' },
  [`${CO}container-registry-and-instances`]: { template: 'flow', data: { steps: ['Build image', 'Push to ACR', 'Run in ACI'], item: 'web:v2' }, caption: 'Push your image to a private registry, then run it as a container instance.' },
  [`${CO}create-and-size-virtual-machines`]: { template: 'lever', data: { machine: 'Resize VM', from: 'D2s_v5: 2 vCPU', to: 'D4s_v5: 4 vCPU' }, caption: 'Resize a VM to a bigger or smaller size; it restarts to move.' },
  [`${CO}deploy-and-export-templates`]: { template: 'compare', data: { a: { title: 'Incremental', note: 'Adds what is in the template. Others stay.' }, b: { title: 'Complete', note: 'Deletes anything not in the template.' }, pick: 'a', verdict: 'Default: incremental' }, caption: 'Incremental adds and updates; Complete also deletes what the template does not list.' },
  [`${CO}interpret-and-modify-arm-and-bicep`]: { template: 'flow', data: { steps: ['Parameters', 'Resources', 'Outputs'], item: 'location' }, caption: 'A template takes parameters, builds the resources and returns outputs.' },
  [`${CO}move-virtual-machines`]: { template: 'flow', data: { steps: ['Validate', 'Move VM + disks + NIC', 'Update scripts'], item: 'vm1' }, caption: 'Move a VM together with its dependent resources, then update anything that used the old ID.' },
  [`${CO}vm-availability-and-scale-sets`]: { template: 'router', data: { hub: 'Availability set', targets: ['Fault domain 0', 'Fault domain 1', 'Fault domain 2'], tags: ['VM 1', 'VM 2', 'VM 3'] }, caption: 'Spread VMs across fault domains so one rack failure cannot take them all down.' },
  [`${CO}vm-disks-and-encryption-at-host`]: { template: 'stack', data: { title: 'A VM\'s disks', layers: ['Data disks (yours)', 'OS disk', 'Temporary disk (lost on move)'] }, caption: 'OS and data disks persist; the temporary disk can be wiped, so never keep data there.' },

  /* ---------------------------------------------- identity and governance */
  [`${IG}azure-policy-for-admins`]: { template: 'gate', data: { gate: 'Deny: no public IP', good: 'VM, private only', bad: 'VM + public IP', target: 'Deployed' }, caption: 'A Deny policy blocks the deployment; Audit only reports it.' },
  [`${IG}budgets-cost-alerts-and-advisor`]: { template: 'lever', data: { machine: 'Budget: $1,000', from: 'Spent $400', to: 'Alert: 80% reached' }, caption: 'A budget sends alerts at the thresholds you set, actual or forecast.' },
  [`${IG}entra-licenses-and-guest-users`]: { template: 'router', data: { hub: 'Group licensing', targets: ['Ana', 'Ben', 'Chen'], tags: ['E3', 'E3', 'E3'] }, caption: 'Assign a license to a group and every member gets it automatically.' },
  [`${IG}entra-users-and-groups`]: { template: 'store', data: { box: 'Group: Sales', item: 'ana@contoso', op: 'put' }, caption: 'Put users in groups, then give access to the group once.' },
  [`${IG}interpret-access-assignments`]: { template: 'stack', data: { title: 'Effective access adds up', layers: ['RG: Contributor', 'Subscription: Reader', 'Result: Contributor on RG'] }, caption: 'Role assignments add up across scopes; only a deny assignment can take away.' },
  [`${IG}locks-and-tags-at-scale`]: { template: 'gate', data: { gate: 'ReadOnly lock', good: 'Read', bad: 'Change setting', target: 'Storage account' }, caption: 'ReadOnly allows reading only; CanNotDelete allows changes but blocks deletion.' },
  [`${IG}rbac-roles-and-scopes`]: { template: 'stack', data: { title: 'Built-in roles', layers: ['Owner: all + give access', 'Contributor: change all', 'Reader: look only'] }, caption: 'Owner, Contributor and Reader at a scope; the assignment flows down to child scopes.' },
  [`${IG}resource-groups-subscriptions-management-groups`]: { template: 'stack', data: { title: 'Scopes', layers: ['Management group', 'Subscription', 'Resource group', 'Resource'] }, caption: 'Policies and roles set higher up are inherited by everything below.' },
  [`${IG}self-service-password-reset`]: { template: 'gate', data: { gate: 'SSPR: 2 methods', good: 'Phone + email', bad: 'No methods', target: 'New password' }, caption: 'Users reset their own password after passing the checks they registered.' },

  /* ------------------------------------------------- monitor and backup */
  [`${MB}alerts-action-groups-processing-rules`]: { template: 'flow', data: { steps: ['Rule: CPU > 80%', 'Alert fires', 'Action group'], item: 'CPU 92%' }, caption: 'An alert rule fires and its action group emails, texts or runs automation.' },
  [`${MB}backup-restore-reports-and-alerts`]: { template: 'store', data: { box: 'Recovery point', item: 'vm1 disk', op: 'both' }, caption: 'Restore a whole VM, a disk or single files from a recovery point.' },
  [`${MB}kql-for-azure-admins`]: { template: 'flow', data: { steps: ['Table', 'where', 'summarize', 'render'], item: 'rows' }, caption: 'KQL pipes a table through filters and summaries until you get the answer.' },
  [`${MB}monitor-insights-and-network-watcher`]: { template: 'flow', data: { steps: ['VM A', 'Connection Monitor', 'VM B'], item: 'probe' }, caption: 'Connection Monitor keeps testing the path and tells you when it breaks.' },
  [`${MB}monitor-metrics-and-diagnostic-settings`]: { template: 'router', data: { hub: 'Diagnostic setting', targets: ['Log Analytics', 'Storage', 'Event Hub'] }, caption: 'Metrics are collected for you; a diagnostic setting sends resource logs where you choose.' },
  [`${MB}recovery-services-and-backup-vaults`]: { template: 'belt', data: { items: ['Mon', 'Tue', 'Wed'], code: 'policy: daily 23:00', var: 'day', out: 'backup {x} kept' }, caption: 'A backup policy runs on a schedule and keeps each recovery point for a set time.' },
  [`${MB}site-recovery-failover`]: { template: 'router', data: { hub: 'Site Recovery', targets: ['West Europe (down)', 'North Europe'], tags: ['before', 'failover'] }, caption: 'Site Recovery keeps a copy in another region and fails over when the main one goes down.' },

  /* --------------------------------------------------------- networking */
  [`${NW}azure-bastion`]: { template: 'gate', data: { gate: 'Azure Bastion', good: 'Browser RDP', bad: 'Direct RDP :3389', target: 'VM (no public IP)' }, caption: 'Bastion lets you reach VMs over the portal, so the VMs need no public IP.' },
  [`${NW}azure-dns-zones-and-records`]: { template: 'lever', data: { machine: 'DNS zone contoso.com', from: 'www', to: 'A 20.50.12.7' }, caption: 'A DNS zone holds the records that turn names into addresses.' },
  [`${NW}azure-load-balancer-for-admins`]: { template: 'router', data: { hub: 'Load balancer', targets: ['VM 1', 'VM 2', 'VM 3'] }, caption: 'The load balancer spreads traffic over healthy VMs, checked by a health probe.' },
  [`${NW}configure-vnet-peering`]: { template: 'flow', data: { steps: ['Hub VNet', 'Peering (both sides)', 'Spoke VNet'], item: 'traffic' }, caption: 'Peering needs a link on both sides; gateway transit shares the hub\'s VPN gateway.' },
  [`${NW}nsgs-asgs-and-effective-rules`]: { template: 'gate', data: { gate: '100: allow web-asg 443', good: 'web-asg :443', bad: 'any :3389', target: 'Web VMs' }, caption: 'Rules are read by priority; the first match wins, and ASGs group VMs by role.' },
  [`${NW}service-endpoints-and-private-endpoints`]: { template: 'compare', data: { a: { title: 'Service endpoint', note: 'Your subnet, public IP of the service.' }, b: { title: 'Private endpoint', note: 'A private IP inside your VNet.' }, pick: 'b', verdict: 'Fully private: PE' }, caption: 'A service endpoint is a private lane; a private endpoint puts the service inside your VNet.' },
  [`${NW}troubleshoot-network-connectivity`]: { template: 'checklist', data: { title: 'Why can\'t it connect?', items: ['IP flow verify: NSG?', 'Next hop: route?', 'Connection troubleshoot'] }, caption: 'Network Watcher tools check NSG rules, routes and the full path, one by one.' },
  [`${NW}user-defined-routes`]: { template: 'flow', data: { steps: ['Subnet', 'Firewall (UDR)', 'Internet'], item: '0.0.0.0/0' }, caption: 'A user-defined route sends traffic through the firewall instead of straight out.' },
  [`${NW}vnets-subnets-and-public-ips`]: { template: 'stack', data: { title: 'Subnet 10.0.1.0/24', layers: ['251 usable addresses', '5 reserved by Azure'] }, caption: 'Azure keeps 5 addresses in every subnet; plan your ranges so they do not overlap.' },

  /* ------------------------------------------------------------ storage */
  [`${ST}azure-file-shares-snapshots-soft-delete`]: { template: 'store', data: { box: 'Snapshot 14:00', item: 'report.xlsx', op: 'both' }, caption: 'A snapshot keeps a read-only copy of the share; restore a file from it any time.' },
  [`${ST}azure-files-identity-based-access`]: { template: 'gate', data: { gate: 'Entra Kerberos', good: 'Ana (Sales group)', bad: 'Unknown user', target: 'Sales share' }, caption: 'Identity-based access checks who the user is instead of sharing the master key.' },
  [`${ST}blob-containers-tiers-and-lifecycle`]: { template: 'flow', data: { steps: ['Hot', 'Cool (30 days)', 'Archive (180 days)'], item: 'logs.zip' }, caption: 'A lifecycle rule moves blobs to cheaper tiers as they get older.' },
  [`${ST}blob-soft-delete-and-versioning`]: { template: 'store', data: { box: 'Soft delete: 14 days', item: 'invoice.pdf', op: 'both' }, caption: 'Soft delete keeps deleted blobs for a while, so you can bring them back.' },
  [`${ST}configure-storage-accounts-and-encryption`]: { template: 'checklist', data: { title: 'New storage account', items: ['Name and region', 'Performance tier', 'Redundancy', 'Encryption (on by default)'] }, caption: 'Pick name, region, performance and redundancy; data is encrypted automatically.' },
  [`${ST}sas-tokens-and-stored-access-policies`]: { template: 'gate', data: { gate: 'SAS: read until 17:00', good: 'Read photo.jpg', bad: 'Delete photo.jpg', target: 'Container' }, caption: 'A SAS token grants only the permissions and time window written on it.' },
  [`${ST}storage-access-keys`]: { template: 'flow', data: { steps: ['Apps use key 2', 'Rotate key 1', 'Switch back'], item: 'apps' }, caption: 'Two keys let you rotate one while apps keep working on the other.' },
  [`${ST}storage-explorer-and-azcopy`]: { template: 'belt', data: { items: ['a.jpg', 'b.jpg', 'c.jpg'], code: 'azcopy copy ./photos', var: 'file', out: 'copied {x}' }, caption: 'AzCopy copies thousands of files from one command, faster than clicking.' },
  [`${ST}storage-firewalls-and-virtual-networks`]: { template: 'gate', data: { gate: 'Selected networks', good: 'From app subnet', bad: 'From internet', target: 'Storage' }, caption: 'Switch the default to deny, then allow only chosen networks and IPs.' },
  [`${ST}storage-redundancy-and-object-replication`]: { template: 'router', data: { hub: 'Object replication', targets: ['Source account', 'Copy in other region'] }, caption: 'Redundancy copies the whole account; object replication copies chosen containers.' },
};
