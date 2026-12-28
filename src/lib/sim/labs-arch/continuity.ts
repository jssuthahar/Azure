/** AZ-305 "continuity" practice labs. Lab ids start arc-. Every task's cli hint must complete it when run as written, in order. */
import { SUB_ID, type Sim } from '../engine';
import type { Lab } from '../labs';

export const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const refused = (s: Sim, code: string) => ev(s, 'arc.refused', (d) => d.code === code);
const ran = (s: Sim, re: RegExp) => ev(s, 'cli', (d) => re.test(String(d.line)));
const vmId = (rg: string, n: string) => `/subscriptions/${SUB_ID}/resourceGroups/${rg}/providers/Microsoft.Compute/virtualMachines/${n}`;
const netId = (rg: string, n: string) => `/subscriptions/${SUB_ID}/resourceGroups/${rg}/providers/Microsoft.Network/virtualNetworks/${n}`;
/** Restore points are computed from today, so the lab keeps working whenever it's run. */
const AGO = (days: number) => new Date(Date.now() - days * 864e5).toISOString().slice(0, 19) + 'Z';
const PW = 'Contoso-Lab-2026x';
const VM_HOURLY = '{"name":"pol-hourly","properties":{"policyType":"V2","schedulePolicy":{"scheduleRunFrequency":"Hourly","hourlySchedule":{"interval":4}},"retentionPolicy":{"dailySchedule":{"retentionDuration":{"count":30,"durationType":"Days"}}},"instantRpRetentionRangeInDays":7}}';

export const LABS: Lab[] = [
  {
    id: 'arc-bc-site-recovery', title: 'Design region recovery with Site Recovery', icon: '🔁', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Contoso\'s order server runs in East US. The business agreed an RTO of one hour and an RPO of 15 minutes, so a nightly backup won\'t do. Put a vault where it survives the outage, replicate the VM, rehearse, then fail over.',
    learn: ['Why the Site Recovery vault belongs in the target region', 'Test failover in an isolated network', 'Failover, commit and re-protect'],
    topics: ['design-recovery-objectives-and-site-recovery'],
    tasks: [
      { text: 'Create **rg-arc-prod** (East US) with the VM **vm-orders**.', cli: 'az group create -n rg-arc-prod -l eastus && az vm create -g rg-arc-prod -n vm-orders --image Ubuntu2204 --generate-ssh-keys', check: (s) => ran(s, /vm create .*vm-orders/) },
      { text: 'Try the wrong design: a vault in **East US** (**rsv-arc-eus**) and enable replication into it. Read why it\'s refused.', cli: `az backup vault create -g rg-arc-prod -n rsv-arc-eus -l eastus && az site-recovery protected-item create -g rg-arc-prod --vault-name rsv-arc-eus --name vm-orders --source-vm-id ${vmId('rg-arc-prod', 'vm-orders')}`, check: (s) => ev(s, 'adm.blocked', (d) => d.what === 'asr.region') },
      { text: 'Create **rg-arc-dr** and **rsv-arc-wus2** in **West US 2**, a test network **vnet-arc-test**, then enable replication into that vault.', cli: `az group create -n rg-arc-dr -l westus2 && az backup vault create -g rg-arc-dr -n rsv-arc-wus2 -l westus2 && az network vnet create -g rg-arc-dr -n vnet-arc-test --address-prefixes 10.60.0.0/16 --subnet-name test --subnet-prefixes 10.60.1.0/24 && az site-recovery protected-item create -g rg-arc-dr --vault-name rsv-arc-wus2 --name vm-orders --source-vm-id ${vmId('rg-arc-prod', 'vm-orders')} --target-resource-group rg-arc-dr`, check: (s) => ev(s, 'adm.asr.enable', (d) => d.vm === 'vm-orders' && d.to === 'westus2') },
      { text: 'Rehearse: run a **test failover** into vnet-arc-test, then clean it up. Production keeps running.', cli: `az site-recovery protected-item test-failover -g rg-arc-dr --vault-name rsv-arc-wus2 --name vm-orders --failover-direction PrimaryToRecovery --network-type VmNetworkAsInput --network-id ${netId('rg-arc-dr', 'vnet-arc-test')} && az site-recovery protected-item test-failover-cleanup -g rg-arc-dr --vault-name rsv-arc-wus2 --name vm-orders --comments "Drill passed"`, check: (s) => ev(s, 'adm.asr.test') && ev(s, 'adm.asr.cleanup') },
      { text: 'East US is down. **Fail over**, **commit**, then **re-protect** so changes flow back.', cli: 'az site-recovery protected-item unplanned-failover -g rg-arc-dr --vault-name rsv-arc-wus2 --name vm-orders --failover-direction PrimaryToRecovery --source-site-operations NotRequired && az site-recovery protected-item failover-commit -g rg-arc-dr --vault-name rsv-arc-wus2 --name vm-orders && az site-recovery protected-item reprotect -g rg-arc-dr --vault-name rsv-arc-wus2 --name vm-orders --failover-direction RecoveryToPrimary', check: (s) => ev(s, 'adm.asr.failover', (d) => d.to === 'westus2') && ev(s, 'adm.asr.commit') && ev(s, 'adm.asr.reprotect') },
    ],
    wrap: 'Site Recovery needs a vault outside the region you are protecting. Replication keeps the standby cost low, a test failover proves the plan without touching production, and commit plus re-protect finish the job. Backup is still needed, because replication copies mistakes too.',
  },
  {
    id: 'arc-bc-compute-backup', title: 'Design VM backup: vault, redundancy and policy', icon: '🛟', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'A finance VM needs recovery points every 4 hours, a copy in another region and protection from someone deleting the backups. Build the vault and policy, and find the two choices you can\'t change later.',
    learn: ['Vault redundancy and Cross Region Restore', 'Enhanced policy with hourly backups', 'The vault region rule', 'Why redundancy is set before protection'],
    topics: ['design-compute-backup-and-recovery'],
    tasks: [
      { text: 'Create **rg-arc-bk** (East US) with the VM **vm-finance** and the vault **rsv-arc-bk** in East US.', cli: 'az group create -n rg-arc-bk -l eastus && az vm create -g rg-arc-bk -n vm-finance --image Ubuntu2204 --generate-ssh-keys && az backup vault create -g rg-arc-bk -n rsv-arc-bk -l eastus', check: (s) => ev(s, 'adm.rsv.create', (d) => d.name === 'rsv-arc-bk') },
      { text: 'Set the vault to **GeoRedundant** with **Cross Region Restore** and soft delete for **30** days.', cli: 'az backup vault backup-properties set -g rg-arc-bk -n rsv-arc-bk --backup-storage-redundancy GeoRedundant --cross-region-restore-flag true --soft-delete-feature-state Enable --soft-delete-duration 30', check: (s) => ev(s, 'adm.rsv.props', (d) => d.name === 'rsv-arc-bk' && d.crr && d.redundancy === 'GeoRedundant') },
      { text: 'Create the **Enhanced** policy **pol-hourly** (every 4 hours, 30 daily points) and protect vm-finance with it.', cli: `az backup policy create -g rg-arc-bk --vault-name rsv-arc-bk -n pol-hourly --policy '${VM_HOURLY}' && az backup protection enable-for-vm -g rg-arc-bk --vault-name rsv-arc-bk --vm vm-finance --policy-name pol-hourly`, check: (s) => ev(s, 'adm.backup.protect', (d) => d.vm === 'vm-finance' && d.policy === 'pol-hourly') },
      { text: 'Take a backup now.', cli: 'az backup protection backup-now -g rg-arc-bk --vault-name rsv-arc-bk -c vm-finance -i vm-finance', check: (s) => ev(s, 'adm.backup.now') },
      { text: 'A teammate wants cheaper storage and tries to switch the vault to **LocallyRedundant**. Read why it\'s refused.', cli: 'az backup vault backup-properties set -g rg-arc-bk -n rsv-arc-bk --backup-storage-redundancy LocallyRedundant', check: (s) => ev(s, 'adm.blocked', (d) => d.what === 'redundancy') },
    ],
    wrap: 'Choose the vault region (it must match the VM), redundancy and policy before you protect anything. Geo-redundancy with Cross Region Restore lets you restore in the paired region. An Enhanced policy can back up as often as every 4 hours; anything tighter than that needs replication.',
  },
  {
    id: 'arc-bc-database-backup', title: 'Design database backup: PITR, LTR and restore', icon: '🛢️', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'A bad deployment deleted rows from the orders database and an auditor wants 7 years of copies. Set retention, restore to a point in time, and see which Cosmos DB account can be rewound.',
    learn: ['Short-term retention of 1 to 35 days', 'Long-term retention up to 10 years', 'Restore creates a new database', 'Cosmos DB continuous backup'],
    topics: ['design-database-backup-and-recovery'],
    tasks: [
      { text: 'Create **rg-arc-db**, the server **sql-arc-orders01** (login **sqladmin**) and the database **orders** on **GP_Gen5_2**.', cli: `az group create -n rg-arc-db -l eastus && az sql server create -g rg-arc-db -n sql-arc-orders01 -l eastus -u sqladmin -p ${PW} && az sql db create -g rg-arc-db -s sql-arc-orders01 -n orders --service-objective GP_Gen5_2`, check: (s) => ev(s, 'sec.sql.db', (d) => d.name === 'orders') },
      { text: 'Try to keep point-in-time backups for **90** days. Read why it\'s refused.', cli: 'az sql db str-policy set -g rg-arc-db -s sql-arc-orders01 -n orders --retention-days 90', check: (s) => refused(s, 'InvalidRetentionDays') },
      { text: 'Set short-term retention to **35** days and long-term retention: weekly **P4W**, monthly **P12M**, yearly **P7Y**.', cli: 'az sql db str-policy set -g rg-arc-db -s sql-arc-orders01 -n orders --retention-days 35 && az sql db ltr-policy set -g rg-arc-db -s sql-arc-orders01 -n orders --weekly-retention P4W --monthly-retention P12M --yearly-retention P7Y --week-of-year 1', check: (s) => ev(s, 'arc.sql.str', (d) => d.days === 35) && ev(s, 'arc.sql.ltr', (d) => d.yearly === 'P7Y') },
      { text: 'Restore **orders** as it was **2 days ago** into **orders-restored**.', cli: `az sql db restore --dest-name orders-restored -g rg-arc-db -s sql-arc-orders01 -n orders --time ${AGO(2)}`, check: (s) => ev(s, 'arc.sql.restore', (d) => d.dest === 'orders-restored') },
      { text: 'Create Cosmos DB account **cosmos-arc-periodic01** with default backup, then try a point-in-time restore. It\'s refused.', cli: `az cosmosdb create -g rg-arc-db -n cosmos-arc-periodic01 && az cosmosdb restore -g rg-arc-db --account-name cosmos-arc-periodic01 --target-database-account-name cosmos-arc-copy01 --restore-timestamp ${AGO(1)} --location eastus`, check: (s) => refused(s, 'PeriodicBackupNoSelfRestore') },
      { text: 'Do it right: create **cosmos-arc-pitr01** with **continuous** backup and restore it into a new account.', cli: `az cosmosdb create -g rg-arc-db -n cosmos-arc-pitr01 --backup-policy-type Continuous && az cosmosdb restore -g rg-arc-db --account-name cosmos-arc-pitr01 --target-database-account-name cosmos-arc-copy02 --restore-timestamp ${AGO(1)} --location eastus`, check: (s) => ev(s, 'arc.cosmos.restore', (d) => d.source === 'cosmos-arc-pitr01') },
    ],
    wrap: 'PITR in Azure SQL Database reaches back 1 to 35 days, long-term retention keeps full backups for up to 10 years, and every restore creates a new database. In Cosmos DB, self-service point-in-time restore needs continuous backup, and it restores into another account in this command.',
  },
  {
    id: 'arc-bc-blob-backup', title: 'Design blob protection: PITR and a Backup vault', icon: '🗂️', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Contract scans must survive a bad script, a deleted container and a deleted account. Turn on the in-account protections in the right order, then add an offsite vaulted copy.',
    learn: ['What point-in-time restore depends on', 'Soft delete and versioning', 'Backup vault for blobs', 'The vault identity needs a role'],
    topics: ['design-unstructured-data-backup'],
    tasks: [
      { text: 'Create **rg-arc-blob**, the account **starcdocs01** and the container **contracts**.', cli: 'az group create -n rg-arc-blob -l eastus && az storage account create -g rg-arc-blob -n starcdocs01 --sku Standard_LRS && az storage container create --account-name starcdocs01 -n contracts', check: (s) => ran(s, /storage container create .*contracts/) },
      { text: 'Try to switch on **point-in-time restore** straight away. Read what it depends on.', cli: 'az storage account blob-service-properties update -g rg-arc-blob -n starcdocs01 --enable-restore-policy true --restore-days 29', check: (s) => ran(s, /--enable-restore-policy true/) },
      { text: 'Turn on **blob soft delete (30 days)**, **container soft delete**, **versioning** and **change feed**, then point-in-time restore for **29** days.', cli: 'az storage account blob-service-properties update -g rg-arc-blob -n starcdocs01 --enable-delete-retention true --delete-retention-days 30 --enable-container-delete-retention true --container-delete-retention-days 30 --enable-versioning true --enable-change-feed true && az storage account blob-service-properties update -g rg-arc-blob -n starcdocs01 --enable-restore-policy true --restore-days 29', check: (s) => ev(s, 'adm.st.blobsvc', (d) => d.account === 'starcdocs01' && d.restoreDays === 29) },
      { text: 'For an offsite copy, create the **Backup vault** **bv-arc-docs** (geo-redundant) and a blob policy **blob-policy**.', cli: `az dataprotection backup-vault create -g rg-arc-blob --vault-name bv-arc-docs --storage-setting "[{type:GeoRedundant,datastore-type:VaultStore}]" --type SystemAssigned -l eastus && az dataprotection backup-policy create -g rg-arc-blob --vault-name bv-arc-docs -n blob-policy --policy @blob-policy.json`, check: (s) => ev(s, 'adm.bpolicy', (d) => d.name === 'blob-policy') },
      { text: 'Initialise the backup instance and try to create it **without** giving the vault any role. It\'s refused.', cli: `az dataprotection backup-instance initialize --datasource-type AzureBlob --datasource-id starcdocs01 --datasource-location eastus --policy-id blob-policy && az dataprotection backup-instance create -g rg-arc-blob --vault-name bv-arc-docs --backup-instance @backup_instance.json`, check: (s) => ev(s, 'adm.blocked', (d) => d.what === 'bi.permission') },
      { text: 'Grant the vault identity its role and create the backup instance.', cli: 'az dataprotection backup-instance update-msi-permissions -g rg-arc-blob --vault-name bv-arc-docs --datasource-type AzureBlob && az dataprotection backup-instance create -g rg-arc-blob --vault-name bv-arc-docs --backup-instance @backup_instance.json', check: (s) => ev(s, 'adm.bi.create', (d) => d.src === 'starcdocs01') },
    ],
    wrap: 'Soft delete, versioning, change feed and point-in-time restore undo mistakes inside the account. A Backup vault keeps a separate copy that survives the account, and it needs a role on the source before it can protect anything.',
  },
  {
    id: 'arc-bc-compute-ha', title: 'Design compute high availability: sets and zones', icon: '🧩', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'The web tier needs to survive a rack and a datacenter. Build an availability set, try to mix it with a zone, then move to a zone-spread scale set.',
    learn: ['Fault and update domains', 'A VM can\'t be in a set and a zone', 'Zone-spread Flexible scale sets', 'SLA by layout'],
    topics: ['design-compute-high-availability'],
    tasks: [
      { text: 'Create **rg-arc-ha** and the availability set **avset-web** (2 fault domains, 5 update domains).', cli: 'az group create -n rg-arc-ha -l eastus && az vm availability-set create -g rg-arc-ha -n avset-web --platform-fault-domain-count 2 --platform-update-domain-count 5', check: (s) => ran(s, /availability-set create .*avset-web/) },
      { text: 'Add **web01** and **web02** to the set so they land in different fault domains.', cli: 'az vm create -g rg-arc-ha -n web01 --image Ubuntu2204 --availability-set avset-web --generate-ssh-keys && az vm create -g rg-arc-ha -n web02 --image Ubuntu2204 --availability-set avset-web --generate-ssh-keys', check: (s) => ev(s, 'adm.vm.avset', (d) => d.name === 'web02') },
      { text: 'Try to create **web03** in the set **and** in zone 1. Read why it\'s refused.', cli: 'az vm create -g rg-arc-ha -n web03 --image Ubuntu2204 --availability-set avset-web --zone 1 --generate-ssh-keys', check: (s) => ev(s, 'adm.vm.blocked', (d) => d.reason === 'avset+zone') },
      { text: 'Build the zone design: a **Flexible** scale set **vmss-web** across zones **1 2 3** with **3** instances, then list where they landed.', cli: 'az vmss create -g rg-arc-ha -n vmss-web --image Ubuntu2204 --orchestration-mode Flexible --zones 1 2 3 --instance-count 3 --vm-sku Standard_B2s --generate-ssh-keys && az vmss list-instances -g rg-arc-ha -n vmss-web -o table', check: (s) => ev(s, 'adm.vmss.create', (d) => d.name === 'vmss-web' && d.zones.length === 3) && ev(s, 'adm.vmss.instances', (d) => d.name === 'vmss-web') },
    ],
    wrap: 'Availability sets spread VMs over racks in one datacenter (99.95%). Zones spread them over datacenters (99.99% for two or more VMs in two or more zones). A VM can\'t be in both, so choose zones for new designs where the region has them.',
  },
  {
    id: 'arc-bc-sql-ha', title: 'Design SQL high availability: zones and failover groups', icon: '🔀', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'The orders database must lose nothing if a datacenter fails and recover fast if a whole region fails. Add zone redundancy, then a failover group to West US 2, and test both kinds of failover.',
    learn: ['Zone redundancy inside one region', 'Partner servers in another region', 'Listener names', 'Planned versus forced failover'],
    topics: ['design-relational-data-high-availability'],
    tasks: [
      { text: 'Create **rg-arc-sqlha** with server **sql-arc-eus01** (East US) and database **orders** on **GP_Gen5_2**.', cli: `az group create -n rg-arc-sqlha -l eastus && az sql server create -g rg-arc-sqlha -n sql-arc-eus01 -l eastus -u sqladmin -p ${PW} && az sql db create -g rg-arc-sqlha -s sql-arc-eus01 -n orders --service-objective GP_Gen5_2`, check: (s) => ev(s, 'sec.sql.db', (d) => d.server === 'sql-arc-eus01' && d.name === 'orders') },
      { text: 'Turn **zone redundancy** on, so a datacenter failure loses no committed data.', cli: 'az sql db update -g rg-arc-sqlha -s sql-arc-eus01 -n orders --zone-redundant true', check: (s) => ev(s, 'arc.sql.tier', (d) => d.server === 'sql-arc-eus01' && d.zone === true) },
      { text: 'Create a second server **sql-arc-eus02** in **East US** and try to use it as the partner. It\'s refused.', cli: `az sql server create -g rg-arc-sqlha -n sql-arc-eus02 -l eastus -u sqladmin -p ${PW} && az sql failover-group create -g rg-arc-sqlha -s sql-arc-eus01 --partner-server sql-arc-eus02 -n fog-arc-orders --add-db orders`, check: (s) => refused(s, 'FailoverGroupSameRegion') },
      { text: 'Create **sql-arc-wus01** in **West US 2** and the failover group **fog-arc-orders** with a customer managed (Manual) policy.', cli: `az sql server create -g rg-arc-sqlha -n sql-arc-wus01 -l westus2 -u sqladmin -p ${PW} && az sql failover-group create -g rg-arc-sqlha -s sql-arc-eus01 --partner-server sql-arc-wus01 -n fog-arc-orders --failover-policy Manual --add-db orders`, check: (s) => ev(s, 'arc.fog.create', (d) => d.secondary === 'sql-arc-wus01' && d.policy === 'Manual') },
      { text: 'Run a **planned failover** from the secondary server, then check the group.', cli: 'az sql failover-group set-primary -g rg-arc-sqlha -s sql-arc-wus01 -n fog-arc-orders && az sql failover-group show -g rg-arc-sqlha -s sql-arc-wus01 -n fog-arc-orders', check: (s) => ev(s, 'arc.fog.failover', (d) => d.primary === 'sql-arc-wus01' && !d.forced) },
    ],
    wrap: 'Zone redundancy covers a datacenter with zero committed data loss and needs General Purpose, Business Critical, Premium or Hyperscale. A failover group covers a region, replicates asynchronously and gives the app one name. Planned failover loses nothing; forced failover can.',
  },
  {
    id: 'arc-bc-data-ha', title: 'Design storage and Cosmos DB availability', icon: '🌍', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Product images must stay readable through a region outage and orders must survive losing the write region. Try the cheap design, watch it fail the requirement, then fix both stores.',
    learn: ['Which redundancy allows failover', 'Planned storage failover', 'Two-region Cosmos DB accounts', 'Changing the write region'],
    topics: ['design-nonrelational-data-high-availability'],
    tasks: [
      { text: 'Create **rg-arc-data** and the account **starcimages01** with **ZRS**.', cli: 'az group create -n rg-arc-data -l eastus && az storage account create -g rg-arc-data -n starcimages01 --sku Standard_ZRS', check: (s) => ran(s, /storage account create .*starcimages01/) },
      { text: 'Try a **failover**. Zone redundancy has no second region, so it\'s refused.', cli: 'az storage account failover -g rg-arc-data -n starcimages01 --failover-type Planned --yes', check: (s) => ev(s, 'adm.st.failover.blocked', (d) => d.account === 'starcimages01') },
      { text: 'Change the redundancy to **GZRS** and run a **planned** failover.', cli: 'az storage account update -g rg-arc-data -n starcimages01 --sku Standard_GZRS && az storage account failover -g rg-arc-data -n starcimages01 --failover-type Planned --yes', check: (s) => ev(s, 'adm.st.failover', (d) => d.account === 'starcimages01' && d.type === 'Planned') },
      { text: 'Create a **single-region** Cosmos DB account **cosmos-arc-one01** and try to change its write region. It\'s refused.', cli: 'az cosmosdb create -g rg-arc-data -n cosmos-arc-one01 --locations regionName=eastus failoverPriority=0 && az cosmosdb failover-priority-change -g rg-arc-data -n cosmos-arc-one01 --failover-policies eastus=0', check: (s) => refused(s, 'SingleRegionAccount') },
      { text: 'Create **cosmos-arc-two01** with **East US** and **West US 2** (zone redundant), then move the write region to West US 2.', cli: 'az cosmosdb create -g rg-arc-data -n cosmos-arc-two01 --locations regionName=eastus failoverPriority=0 isZoneRedundant=True --locations regionName=westus2 failoverPriority=1 isZoneRedundant=True && az cosmosdb failover-priority-change -g rg-arc-data -n cosmos-arc-two01 --failover-policies westus2=0 eastus=1', check: (s) => ev(s, 'arc.cosmos.priority', (d) => d.account === 'cosmos-arc-two01' && d.writeRegion === 'westus2') },
    ],
    wrap: 'Zone redundancy protects against a datacenter, geo-redundancy adds a second region and a way to fail over. A Cosmos DB account with one region has nowhere to go, and with two regions you can move the write region or let the service do it.',
  },
];
