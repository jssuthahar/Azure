import type { SceneSpec } from '@msdevbuild/config/scenes';

/** AZ-104: one scene per lesson (see az-900.ts for how they are shown). */
const CO = 'az-104/compute/';
const IG = 'az-104/identity-and-governance/';
const MB = 'az-104/monitor-and-backup/';
const NW = 'az-104/networking/';
const ST = 'az-104/storage/';

export const AZ104_SCENES: Record<string, SceneSpec> = {
  /* ---------------------------------------------------------- compute */
  [`${CO}app-service-backup-and-networking`]: { scene: 'az104-co/az104-backup-photo', caption: 'A nightly photo of the treehouse: when a storm knocks it down, restore from the backup.' },
  [`${CO}app-service-deployment-slots`]: { scene: 'az104-co/az104-slot-swap', caption: 'Set up v2 in staging, then swap it into production in one move with no downtime.' },
  [`${CO}app-service-plans-and-scaling`]: { scene: 'az104-co/az104-plan-scale', caption: 'Scale up for a bigger machine; scale out for more machines in the plan.' },
  [`${CO}app-service-tls-and-custom-domains`]: { scene: 'az104-co/az104-domain-proof', caption: 'Prove you own the name (TXT), point it at the app (CNAME), then add a certificate.' },
  [`${CO}container-apps-for-admins`]: { scene: 'az104-co/az104-aca-lemonade', caption: 'Replicas appear as the line grows and leave as it shrinks, within the size and max you set.' },
  [`${CO}container-registry-and-instances`]: { scene: 'az104-co/az104-acr-locker', caption: 'Push your image into a private registry, then run it as a Container Instance.' },
  [`${CO}create-and-size-virtual-machines`]: { scene: 'az104-co/az104-vm-rooms', caption: 'Resizing moves the VM to a bigger room; it restarts on the way.' },
  [`${CO}deploy-and-export-templates`]: { scene: 'az104-co/az104-deploy-modes', caption: 'Incremental leaves other resources alone; Complete deletes anything not in the template.' },
  [`${CO}interpret-and-modify-arm-and-bicep`]: { scene: 'az104-co/az104-template-form', caption: 'Parameters are the boxes on the order form; the deployed resource is what comes out.' },
  [`${CO}move-virtual-machines`]: { scene: 'az104-co/az104-move-vm', caption: 'Move the VM with its disk, NIC and IP together, then update anything that used the old ID.' },
  [`${CO}vm-availability-and-scale-sets`]: { scene: 'az104-co/az104-fault-domains', caption: 'VMs on different fault domains: one rack fails, the other VM keeps running.' },
  [`${CO}vm-disks-and-encryption-at-host`]: { scene: 'az104-co/az104-vm-disks', caption: 'OS and data disks are kept; the temporary disk can be wiped, so never store data there.' },

  /* ---------------------------------------------- identity and governance */
  [`${IG}azure-policy-for-admins`]: { scene: 'az104-ig/az104-policy-effects', caption: 'Deny blocks it, Audit notes it in a report, Modify fixes it (adds the tag) for you.' },
  [`${IG}budgets-cost-alerts-and-advisor`]: { scene: 'az104-ig/az104-budget-alerts', caption: 'Alerts at 50% and 90% of the budget, plus a forecast warning before you get there.' },
  [`${IG}entra-licenses-and-guest-users`]: { scene: 'az104-ig/az104-group-licenses', caption: 'License the group once; everyone in it, including new members, gets a license.' },
  [`${IG}entra-users-and-groups`]: { scene: 'az104-ig/az104-users-groups', caption: 'A dynamic group adds people by rule, such as everyone in class 5B.' },
  [`${IG}interpret-access-assignments`]: { scene: 'az104-ig/az104-effective-access', caption: 'Role assignments add up; only a deny assignment takes something away.' },
  [`${IG}locks-and-tags-at-scale`]: { scene: 'az104-ig/az104-lock-types', caption: 'CanNotDelete still allows changes; ReadOnly blocks every change.' },
  [`${IG}rbac-roles-and-scopes`]: { scene: 'az104-ig/az104-rbac-badges', caption: 'Reader looks, Contributor changes, Owner changes and gives access to others.' },
  [`${IG}resource-groups-subscriptions-management-groups`]: { scene: 'az104-ig/az104-scope-folders', caption: 'Access given at a big folder applies to every folder inside it.' },
  [`${IG}self-service-password-reset`]: { scene: 'az104-ig/az104-sspr', caption: 'Pass the checks you registered and reset your own password, no helpdesk needed.' },

  /* ------------------------------------------------- monitor and backup */
  [`${MB}alerts-action-groups-processing-rules`]: { scene: 'az104-mb/az104-alert-rule', caption: 'The rule fires when the condition holds; the action group says who gets told and what runs.' },
  [`${MB}backup-restore-reports-and-alerts`]: { scene: 'az104-mb/az104-restore-tower', caption: 'Restore just the one thing that broke, from yesterday\'s recovery point.' },
  [`${MB}kql-for-azure-admins`]: { scene: 'az104-mb/az104-kql-bricks', caption: 'Tip out the table, keep what matches (where), group and count (summarize), then chart it.' },
  [`${MB}monitor-insights-and-network-watcher`]: { scene: 'az104-mb/az104-connection-monitor', caption: 'Connection Monitor keeps testing the path and shows exactly when and where it broke.' },
  [`${MB}monitor-metrics-and-diagnostic-settings`]: { scene: 'az104-mb/az104-metrics-logs', caption: 'Metrics are counted for you; a diagnostic setting sends resource logs where you choose.' },
  [`${MB}recovery-services-and-backup-vaults`]: { scene: 'az104-mb/az104-backup-policy', caption: 'A nightly backup into the vault; the policy keeps the last N and deletes older ones.' },
  [`${MB}site-recovery-failover`]: { scene: 'az104-mb/az104-site-recovery', caption: 'A copy is kept in another region; when the primary fails, you fail over and carry on there.' },

  /* --------------------------------------------------------- networking */
  [`${NW}azure-bastion`]: { scene: 'az104-nw/az104-bastion-door', caption: 'No public IP, no ladder: visitors come in through Bastion in the browser.' },
  [`${NW}azure-dns-zones-and-records`]: { scene: 'az104-nw/az104-dns-zone', caption: 'A zone holds the records that turn names into addresses; a private zone works only inside your VNet.' },
  [`${NW}azure-load-balancer-for-admins`]: { scene: 'az104-nw/az104-lb-dinner', caption: 'Traffic goes to whoever is free; the health probe skips anyone who stops responding.' },
  [`${NW}configure-vnet-peering`]: { scene: 'az104-nw/az104-peering-bridge', caption: 'Peering needs a link on both sides before traffic can cross.' },
  [`${NW}nsgs-asgs-and-effective-rules`]: { scene: 'az104-nw/az104-nsg-priority', caption: 'Rules are read from the lowest number; the first match wins.' },
  [`${NW}service-endpoints-and-private-endpoints`]: { scene: 'az104-nw/az104-se-vs-pe', caption: 'A service endpoint is a private lane; a private endpoint brings the service inside your VNet.' },
  [`${NW}troubleshoot-network-connectivity`]: { scene: 'az104-nw/az104-net-troubleshoot', caption: 'Check the NSG, the route, then the whole path, until the ball gets through.' },
  [`${NW}user-defined-routes`]: { scene: 'az104-nw/az104-udr-guard', caption: 'A route table sends all outbound traffic through the firewall first.' },
  [`${NW}vnets-subnets-and-public-ips`]: { scene: 'az104-nw/az104-subnet-reserved', caption: 'Azure keeps 5 addresses in every subnet, so plan sizes with that in mind.' },

  /* ------------------------------------------------------------ storage */
  [`${ST}azure-file-shares-snapshots-soft-delete`]: { scene: 'az104-st/az104-share-snapshot', caption: 'A snapshot is a photo of the share at 2 pm; restore a deleted file from it.' },
  [`${ST}azure-files-identity-based-access`]: { scene: 'az104-st/az104-files-identity', caption: 'Identity-based access checks who you are and opens only the shares your group may use.' },
  [`${ST}blob-containers-tiers-and-lifecycle`]: { scene: 'az104-st/az104-blob-lifecycle', caption: 'A lifecycle rule moves blobs to cheaper tiers as they age.' },
  [`${ST}blob-soft-delete-and-versioning`]: { scene: 'az104-st/az104-soft-delete', caption: 'Soft delete keeps deleted blobs for a while; versioning keeps every earlier draft.' },
  [`${ST}configure-storage-accounts-and-encryption`]: { scene: 'az104-st/az104-account-choices', caption: 'Choose name, performance and redundancy; encryption is on automatically.' },
  [`${ST}sas-tokens-and-stored-access-policies`]: { scene: 'az104-st/az104-sas-slip', caption: 'A SAS allows only what is written on it: the action, the place and the time.' },
  [`${ST}storage-access-keys`]: { scene: 'az104-st/az104-key-rotate', caption: 'Move the app to key 2, regenerate key 1, move back: rotation with no downtime.' },
  [`${ST}storage-explorer-and-azcopy`]: { scene: 'az104-st/az104-azcopy-robot', caption: 'AzCopy moves thousands of files from one command, much faster than by hand.' },
  [`${ST}storage-firewalls-and-virtual-networks`]: { scene: 'az104-st/az104-storage-firewall', caption: 'Default deny, then allow only chosen VNets and IP addresses.' },
  [`${ST}storage-redundancy-and-object-replication`]: { scene: 'az104-st/az104-object-replication', caption: 'Object replication copies new blobs from one container to a container in another account.' },
};
