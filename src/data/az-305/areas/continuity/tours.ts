/**
 * AZ-305 continuity: guided walkthroughs of the simplified new Azure portal,
 * one for each design decision. Education only; nothing here talks to Azure.
 * Ids start arc-.
 */
import { find, wizard, resOf, form, note, tbl, sel, txt, ro, pane, type Tour, type Menu } from '../../../az-104/tour-kit';

const IAM = 'Access control (IAM)';

const RSV_MENU: Menu = ['Overview', 'Activity log', IAM, ['Settings', ['Properties', 'Networking']], ['Getting started', ['Backup', 'Site Recovery']], ['Protected items', ['Backup items', 'Replicated items']], ['Manage', ['Backup policies', 'Recovery Plans (Site Recovery)']]];
const rsv = resOf({ title: 'rsv-dr-westus2', type: 'Recovery Services vault', i: 'backup', menu: RSV_MENU, crumbs: ['rg-dr-westus2'], ess: [['Location', 'West US 2'], ['Resource group', 'rg-dr-westus2']] });
const rsvBk = resOf({ title: 'rsv-prod-eastus', type: 'Recovery Services vault', i: 'backup', menu: RSV_MENU, crumbs: ['rg-prod'], ess: [['Location', 'East US'], ['Resource group', 'rg-prod']] });

const DB_MENU: Menu = ['Overview', 'Activity log', IAM, ['Settings', ['Compute + storage', 'Replicas']], ['Data management', ['Backups', 'Restore']]];
const db = resOf({ title: 'orders (sql-orders-eus/orders)', type: 'SQL database', i: 'sql', menu: DB_MENU, crumbs: ['rg-data'], cmds: ['Restore', 'Copy', 'Export', 'Delete'], ess: [['Server name', 'sql-orders-eus.database.windows.net'], ['Pricing tier', 'General Purpose: 2 vCores'], ['Location', 'East US']] });
const SRV_MENU: Menu = ['Overview', IAM, ['Settings', ['SQL databases', 'Failover groups']], ['Data management', ['Backups']]];
const srv = resOf({ title: 'sql-orders-eus', type: 'SQL server', i: 'sql', menu: SRV_MENU, crumbs: ['rg-data'], ess: [['Location', 'East US'], ['Server name', 'sql-orders-eus.database.windows.net']] });

const ST_MENU: Menu = ['Overview', IAM, ['Data storage', ['Containers']], ['Security + networking', ['Networking']], ['Data management', ['Redundancy', 'Data protection', 'Object replication', 'Lifecycle management']]];
const st = resOf({ title: 'stfabrikamdocs', type: 'Storage account', i: 'storage', menu: ST_MENU, crumbs: ['rg-data'], ess: [['Location', 'East US'], ['Performance', 'Standard'], ['Replication', 'Locally-redundant storage (LRS)']] });

const BV_MENU: Menu = ['Overview', IAM, ['Manage', ['Backup instances', 'Backup policies', 'Properties']]];
const bv = resOf({ title: 'bv-docs-eastus', type: 'Backup vault', i: 'backup', menu: BV_MENU, crumbs: ['rg-data'], cmds: ['+ Backup', 'Restore', 'Refresh'], ess: [['Location', 'East US'], ['Storage redundancy', 'Geo-redundant']] });

const CS_MENU: Menu = ['Overview', IAM, ['Settings', ['Replicate data globally', 'Default consistency', 'Backup & Restore']]];
const cs = resOf({ title: 'cosmos-orders', type: 'Azure Cosmos DB account', i: 'cosmos', menu: CS_MENU, crumbs: ['rg-data'], ess: [['Write locations', 'East US'], ['Read locations', 'East US'], ['Capacity mode', 'Provisioned throughput']] });

const CREATE = ['Basics', 'Disks', 'Networking', 'Management', 'Health', 'Scaling', 'Review + create'];

export const TOURS: Record<string, Tour> = {
  'arc-recovery-site-recovery': {
    title: 'Design disaster recovery for a VM workload with Site Recovery',
    steps: [
      ...find('recovery services', 'Recovery Services vaults', 'backup', 'The business agreed **RTO 1 hour** and **RPO 15 minutes** for the order system. Search for **Recovery Services vaults**.'),
      { sc: rsv('Overview'), t: 'menu:Site Recovery', say: 'The vault is in **West US 2**, the target region. For Azure-to-Azure recovery the vault can\'t sit in the region you are protecting, because a regional outage would take it too. Open **Site Recovery**.' },
      { sc: rsv('Site Recovery', [form([{ h: 'Source', f: [sel('Source region', 'East US'), sel('Source resource group', 'rg-prod'), sel('Availability options', 'Availability zone 1')] }, { h: 'Target', f: [sel('Target region', 'West US 2'), sel('Target resource group', 'rg-prod-asr'), sel('Cache storage account', 'stcacheeastus')] }], 'Enable replication')]), t: 'btn:Enable replication', say: 'Under **Azure virtual machines**, choose **Enable replication**. Disk writes go to a cache storage account in the source region, then to the target. No VM runs in West US 2 yet, which keeps the cost low.' },
      { sc: rsv('Replicated items', [tbl(['Name', 'Replication Health', 'Status', 'Active location'], [['vm-web01', '✅ Healthy', 'Protected', 'East US'], ['vm-sql01', '✅ Healthy', 'Protected', 'East US']], 'Replicated items'), note('Crash-consistent recovery points are made **every 5 minutes**. App-consistent points use the frequency in the replication policy.', 'info')]), t: 'menu:Recovery Plans (Site Recovery)', say: 'Both servers are **Protected**. A database and a web server must come up in the right order, so build a **recovery plan**.' },
      { sc: rsv('Recovery Plans (Site Recovery)', [form([{ f: [txt('Name', 'rp-orders'), sel('Source', 'East US'), sel('Target', 'West US 2'), ['Items', '*Group 1: vm-sql01|*Group 2: vm-web01', 'c', 'Group 2 starts after Group 1. Add scripts or manual steps between them.']] }], 'Create')]), t: 'btn:Create', say: 'Put the database in **Group 1** and the web server in **Group 2**. A plan turns ten manual steps at 2 a.m. into one button, which is how you meet the RTO.' },
      { sc: rsv('Recovery Plans (Site Recovery)', [tbl(['Name', 'Last successful test failover'], [['rp-orders', 'Never']], 'Recovery plans', ['+ Recovery plan', 'Test failover'])]), t: 'cmd:Test failover', say: 'A plan you haven\'t tested is a guess. Select **Test failover**.' },
      { sc: rsv('Recovery Plans (Site Recovery)'), t: 'btn:OK', say: 'Pick a recovery point and an **isolated virtual network**. Production keeps running and replicating. Check the app, then run **Cleanup test failover**.', pane: pane('Test failover', [{ f: [sel('Recovery point', 'Latest processed (low RTO)'), sel('Azure virtual network', 'vnet-dr-test (isolated)')] }], ['OK', 'Cancel']) },
      { sc: rsv('Recovery Plans (Site Recovery)', [note('Test failover succeeded in **22 minutes**, inside the 1 hour RTO (teaching time). Real time depends on VM count and size.', 'ok')]), say: 'Design rule to remember: **Site Recovery** covers region and site loss for VMs. It doesn\'t replace **backup**, because it copies corruption and deletions too.' },
    ],
  },

  'arc-compute-backup': {
    title: 'Choose vault redundancy and a VM backup policy',
    steps: [
      { sc: rsvBk('Overview'), t: 'menu:Properties', say: 'The VM and the vault are both in **East US**. Before protecting anything, decide the vault\'s redundancy, because you can\'t change it after items are protected. Open **Properties**.' },
      { sc: rsvBk('Properties', [form([{ h: 'Backup Configuration', f: [['Storage replication type', 'Locally-redundant|Zone-redundant|*Geo-redundant', 'r', 'Geo-redundant keeps a copy in the paired region.'], ['Cross Region Restore', '*Enable|Disable', 'r', 'Lets you restore in the paired region when you choose, without waiting for Microsoft.']] }, { h: 'Security Settings', f: [['Soft delete', '*Enabled|Disabled', 'r'], ['Immutable vault', '*Enabled|Disabled', 'r', 'Blocks operations that would delete recovery points early.']] }], 'Save')]), t: 'btn:Save', say: 'A requirement to restore **in another region** means **Geo-redundant** plus **Cross Region Restore**. Keep **soft delete** on and consider an **immutable vault** against ransomware.' },
      { sc: rsvBk('Backup policies', [tbl(['Name', 'Backup type', 'Associated items'], [['DefaultPolicy', 'Azure Virtual Machine', '0']], 'Backup policies', ['+ Add'])]), t: 'cmd:+ Add', say: 'Add a policy. The default takes one backup a day.' },
      { sc: rsvBk('Backup policies', [form([{ f: [['Policy sub type', '*Enhanced|Standard', 'r', 'Enhanced is needed for hourly backups, Ultra and Premium SSD v2 disks, and longer instant restore.'], txt('Policy name', 'policy-vm-hourly'), sel('Frequency', 'Hourly'), sel('Schedule', 'Every 4 hours'), txt('Retain instant recovery snapshot(s) for (days)', '7'), txt('Retention of daily backup point (days)', '30'), txt('Retention of monthly backup point (months)', '12')] }], 'Create')]), t: 'btn:Create', say: 'The requirement is to lose at most **4 hours** of a VM\'s changes, so choose **Enhanced** with an **hourly** schedule. Its shortest RPO is 4 hours. If you need minutes, backup is the wrong tool and you need replication.' },
      { sc: rsvBk('Backup', [form([{ f: [sel('Where is your workload running?', 'Azure'), sel('What do you want to backup?', 'Virtual machine'), sel('Policy', 'policy-vm-hourly'), ['Virtual machines', '*vm-web01|*vm-sql01', 'c']] }], 'Enable Backup')]), t: 'btn:Enable Backup', say: 'Attach the VMs to the policy. Use the separate **SQL Server in Azure VM** backup type if the database needs point-in-time restore with 15 minute log backups.' },
      { sc: rsvBk('Backup items', [tbl(['Name', 'Last Backup Status', 'Policy'], [['vm-web01', 'Warning (initial backup pending)', 'policy-vm-hourly'], ['vm-sql01', 'Warning (initial backup pending)', 'policy-vm-hourly']], 'Azure Virtual Machine')]), say: 'VM backup gives you the whole VM, its disks or single files. It costs far less than a standby site, and it takes longer to come back.' },
    ],
  },

  'arc-sql-backup-retention': {
    title: 'Set short-term and long-term retention for Azure SQL Database',
    steps: [
      { sc: db('Overview'), t: 'menu:Backups', say: 'Azure SQL Database takes backups for you. The design work is choosing **how long** and **where**. Open the database\'s **Backups**.' },
      { sc: db('Backups', [tbl(['Database', 'Earliest PITR restore point', 'Available LTR backups'], [['orders', '7 days ago', 'None']], 'Available backups'), note('**Retention policies** are set from the server\'s Backups blade.', 'info')]), say: 'By default you can restore to any moment in the last **7 days**. The auditor wants **7 years** and support wants **35 days**.' },
      { sc: srv('Backups', [tbl(['Database', 'PITR retention', 'Weekly LTR', 'Monthly LTR', 'Yearly LTR'], [['orders', '7 days', '-', '-', '-']], 'Retention policies', ['Configure policies'])]), t: 'cmd:Configure policies', say: 'On the server, open **Backups**, then **Retention policies**, select the database and **Configure policies**.' },
      { sc: srv('Backups'), t: 'btn:Apply', say: 'Set **point-in-time** retention to **35 days** (the maximum) and add **long-term retention**: weekly 4 weeks, monthly 12 months, yearly 7 years. LTR keeps full backups for up to **10 years**.', pane: pane('Configure policies', [{ h: 'Point-in-time-restore', f: [txt('Days (1-35)', '35'), sel('Differential backup frequency', '12 hours')] }, { h: 'Long-term retention', f: [txt('Weekly LTR backups (weeks)', '4'), txt('Monthly LTR backups (months)', '12'), txt('Yearly LTR backups (years)', '7'), sel('Which weekly backup of the year would you like to keep?', 'Week 1')] }], ['Apply', 'Cancel']) },
      { sc: db('Overview'), t: 'menu:Compute + storage', say: 'One more choice hides in **Compute + storage**: the **backup storage redundancy**.' },
      { sc: db('Compute + storage', [form([{ f: [['Backup storage redundancy', 'Locally-redundant backup storage|Zone-redundant backup storage|*Geo-redundant backup storage', 'r', 'Geo-restore to another region needs geo-redundant or geo-zone-redundant backup storage.']] }], 'Apply')]), t: 'btn:Apply', say: 'Keep **Geo-redundant** if you need **geo-restore**. If a data residency rule forbids copies outside the region, choose zone-redundant and use another DR method.' },
      { sc: db('Restore', [form([{ f: [sel('Restore point', 'Point-in-time'), txt('Restore point (UTC)', 'Yesterday 15:55'), txt('Database name', 'orders-restored'), ro('Server', 'sql-orders-eus')] }], 'Review + create')]), say: 'A restore always makes a **new database**. You then copy the lost rows back or point the app at it, so plan that time inside your RTO.' },
    ],
  },

  'arc-blob-data-protection': {
    title: 'Layer blob data protection: soft delete, versioning, PITR and vaulted backup',
    steps: [
      { sc: st('Overview'), t: 'menu:Data protection', say: 'Scanned contracts live in **stfabrikamdocs**. They must survive a mistaken delete, a bad script and a deleted storage account. Open **Data protection**.' },
      { sc: st('Data protection', [form([{ h: 'Recovery', f: [['Enable point-in-time restore for containers', '*Enabled|Disabled', 'c', 'Needs versioning, change feed and blob soft delete.'], txt('Maximum restore point (days ago)', '29'), ['Enable soft delete for blobs', '*Enabled|Disabled', 'c'], txt('Days to retain deleted blobs', '30'), ['Enable soft delete for containers', '*Enabled|Disabled', 'c']] }, { h: 'Tracking', f: [['Enable versioning for blobs', '*Enabled|Disabled', 'c'], ['Enable blob change feed', '*Enabled|Disabled', 'c']] }], 'Save')]), t: 'btn:Save', say: 'These live **inside the account**, so they undo mistakes fast. The restore window must be shorter than the soft delete period. None of them saves you if the whole account is deleted.' },
      { sc: bv('Overview'), t: 'cmd:+ Backup', say: 'For an **offsite** copy you need a **Backup vault**, not a Recovery Services vault. Select **+ Backup**.' },
      { sc: bv('Backup instances', [form([{ f: [sel('Datasource type', 'Azure Blobs (Azure Storage)'), sel('Backup policy', 'blob-vaulted-daily'), ['Vaulted backup', '*Enabled|Disabled', 'c'], ['Operational backup', '*Enabled|Disabled', 'c'], sel('Storage account', 'stfabrikamdocs')] }], 'Configure backup')]), t: 'btn:Configure backup', say: '**Vaulted backup** copies block blobs into the vault on a schedule and can keep them for up to **10 years**. **Operational backup** keeps the continuous point-in-time restore in the source account, up to 360 days.' },
      { sc: bv('Backup instances', [note('The vault\'s managed identity needs the **Storage Account Backup Contributor** role on the account. The portal can assign it for you.', 'warn'), tbl(['Name', 'Datasource', 'Status'], [['stfabrikamdocs', 'Azure Blobs', 'Configuring protection']], 'Backup instances')]), t: 'menu:Properties', say: 'Protection is being set up. Vaulted backup restores to a **different** storage account. Check the vault\'s **Properties** for redundancy and soft delete.' },
      { sc: bv('Properties', [form([{ f: [ro('Backup storage redundancy', 'Geo-redundant'), ['Soft delete', '*On|Off', 'r'], ['Cross Region Restore', '*Enable|Disable', 'r'], ['Immutability', '*Enabled|Disabled', 'r']] }], 'Save')]), say: 'The layered answer: **soft delete and versioning** for quick undo, **point-in-time restore** for bulk mistakes, **vaulted backup** for account loss and long retention.' },
    ],
  },

  'arc-vmss-zones-ha': {
    title: 'Create a zone-redundant web tier with a Virtual Machine Scale Set',
    steps: [
      ...find('scale sets', 'Virtual machine scale sets', 'vmss', 'The web tier must survive the loss of a datacenter and grow on sale days. Search for **Virtual machine scale sets**.'),
      ...wizard('Create a virtual machine scale set', ['Virtual machine scale sets'], CREATE, [
        { tab: 0, groups: [{ h: 'Scale set details', f: [txt('Virtual machine scale set name *', 'vmss-web'), sel('Region *', 'East US'), ['Availability zone', '*Zones 1|*Zones 2|*Zones 3', 'c', 'Instances are spread across the zones you select.'], sel('Orchestration mode', 'Flexible')] }], say: 'Pick **all three zones**. Spreading VMs over two or more zones gives a **99.99%** VM connectivity SLA, against 99.95% for an availability set in one datacenter. Use **Flexible** orchestration for new designs.' },
        { tab: 2, t: 'btn:Next', groups: [{ h: 'Load balancing', f: [['Load balancing options', 'None|*Azure load balancer|Application gateway', 'r']] }], say: 'A zone-redundant app needs something in front that stops sending traffic to a dead zone. A **Standard load balancer** is zone-redundant.' },
        { tab: 4, groups: [{ h: 'Application health', f: [['Enable application health monitoring', '*Enabled|Disabled', 'c'], ['Automatic repairs', '*Enabled|Disabled', 'c', 'Replaces instances that report unhealthy.']] }], say: 'Health monitoring plus **automatic repairs** replaces broken instances without a person awake.' },
        { tab: 5, groups: [{ h: 'Scaling', f: [['Scaling policy', 'Manual|*Custom', 'r'], txt('Minimum number of instances', '3'), txt('Maximum number of instances', '12'), txt('CPU threshold to scale out (%)', '70')] }], say: 'A minimum of **3** keeps at least one instance in each zone.' },
        { tab: 6, groups: [{ h: 'Summary', f: [ro('Zones', '1, 2, 3'), ro('Instances', '3 to 12'), ro('Load balancer', 'Standard')] }], say: 'Review and **Create**. The design choice to remember: zones cover a datacenter loss. A **region** loss still needs a second region.' },
      ]),
    ],
  },

  'arc-sql-failover-group': {
    title: 'Make Azure SQL Database zone redundant and add a failover group',
    steps: [
      { sc: db('Overview'), t: 'menu:Compute + storage', say: 'The orders database must survive a **zone** outage with no data loss and a **region** outage with little. Start with **Compute + storage**.' },
      { sc: db('Compute + storage', [form([{ f: [sel('Service tier', 'General Purpose'), ['Would you like to make this database zone redundant?', '*Yes|No', 'r', 'Not available on Basic or Standard (DTU) tiers.']] }], 'Apply')]), t: 'btn:Apply', say: '**Zone redundancy** keeps compute and storage in separate zones. A zone failure loses no committed data. It is available in General Purpose, Business Critical, Premium and Hyperscale.' },
      { sc: srv('Overview'), t: 'menu:Failover groups', say: 'A region outage needs a copy in **another region**. Open **Failover groups** on the server.' },
      { sc: srv('Failover groups', [tbl(['Name', 'Primary', 'Secondary'], [], 'Failover groups', ['+ Add group'])]), t: 'cmd:+ Add group', say: 'Select **+ Add group**.' },
      { sc: srv('Failover groups', [form([{ f: [txt('Failover group name', 'fog-orders'), sel('Secondary server', 'sql-orders-wus2 (West US 2)'), sel('Read/Write failover policy', 'Customer managed'), txt('Read/Write grace period (hours)', '1'), ['Databases within the group', '*orders', 'c']] }], 'Create')]), t: 'btn:Create', say: 'Choose a partner server in **another region**. Keep the **customer managed** policy, so you decide when to fail over. The group gives a listener name such as **fog-orders.database.windows.net**, which the app keeps after failover.' },
      { sc: srv('Failover groups', [tbl(['Server', 'Role', 'Read/write failover policy'], [['sql-orders-eus (East US)', 'Primary', 'Customer managed'], ['sql-orders-wus2 (West US 2)', 'Secondary', 'Customer managed']], 'fog-orders', ['Failover', 'Forced Failover'])]), say: '**Failover** synchronises first and loses nothing. **Forced Failover** is for a dead primary and can lose recent transactions. The connection string stays the same either way.' },
    ],
  },

  'arc-cosmos-storage-ha': {
    title: 'Choose region and zone redundancy for Cosmos DB and storage',
    steps: [
      { sc: cs('Overview'), t: 'menu:Replicate data globally', say: 'Orders must keep being **written** even when a region fails, from two continents. Open **Replicate data globally** in Azure Cosmos DB.' },
      { sc: cs('Replicate data globally', [form([{ f: [['Multi-region writes', '*Enable|Disable', 'r', 'Every region accepts writes. Plan conflict resolution and pick a consistency other than Strong.'], sel('Write region', 'East US'), sel('Add region', 'West Europe'), ['Availability Zones', '*Enabled for East US|*Enabled for West Europe', 'c']] }], 'Save')]), t: 'btn:Save', say: 'Add **West Europe**, enable **zone redundancy** in each region and turn on **multi-region writes**. That is the active-active answer. If only one region must write, a single write region with service-managed failover or per-partition automatic failover is cheaper to reason about.' },
      { sc: cs('Default consistency', [form([{ f: [['Consistency level', 'Strong|Bounded staleness|*Session|Consistent prefix|Eventual', 'r', 'Strong is not available with multi-region writes.']] }], 'Save')]), t: 'btn:Save', say: 'Consistency is the RPO dial. **Strong** loses no data in a region failure but can\'t be combined with multi-region writes. **Session** is the usual choice for apps.' },
      { sc: st('Overview'), t: 'menu:Redundancy', say: 'Now the files. Open **Redundancy** on the storage account.' },
      { sc: st('Redundancy', [form([{ f: [sel('Redundancy', 'Read-access geo-zone-redundant storage (RA-GZRS)', 'Three zones in the primary plus a readable copy in the paired region.')] }], 'Save')]), t: 'btn:Save', say: 'Choose **RA-GZRS** when the data must stay **readable** during a region outage and survive a zone loss. LRS would fail both tests.' },
      { sc: st('Redundancy', [note('Geo-replication is **asynchronous**. Check **Last Sync Time** before an unplanned failover: newer writes are lost.', 'warn'), tbl(['Location', 'Data center type', 'Status'], [['East US', 'Primary', 'Available'], ['West US', 'Secondary', 'Available']], 'Storage endpoints', ['Prepare for failover'])]), say: 'You can start a **customer-managed failover** here. A planned one keeps geo-redundancy. An unplanned one leaves the account on **LRS** in the new primary until you turn geo-redundancy back on.' },
    ],
  },
};
