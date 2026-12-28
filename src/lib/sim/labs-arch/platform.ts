/**
 * AZ-305 "platform" practice labs (migrations and networking design). Lab ids
 * start arc-. Every task's cli hint must complete it when run as written, in
 * order. New commands live in src/lib/sim/admin/arc-platform.ts.
 */
import type { Sim } from '../engine';
import { SUB_ID } from '../engine';
import type { Lab } from '../labs';

export const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const refused = (s: Sim, code: string) => ev(s, 'arc.refused', (d) => d.code === code);
const pw = 'Fabr1k4m-Mig-2026x';
const stId = (rg: string, name: string) => `/subscriptions/${SUB_ID}/resourceGroups/${rg}/providers/Microsoft.Storage/storageAccounts/${name}`;

export const LABS: Lab[] = [
  /* ------------------------------------------------ CAF plan + assessment */
  {
    id: 'arc-pf-migration-plan', title: 'Turn an assessment into a migration plan', icon: '🧭', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Contoso finished discovery. Two apps go to Azure, one retires. Record each decision where everyone can see it, then enforce what the assessment said: the landing zone lives in West Europe and servers use right-sized VMs, not copies of the old hardware.',
    learn: ['Recording a migration strategy and wave as tags', 'Data residency with an allowed-locations policy', 'Rightsizing instead of like-for-like sizing', 'Why a refusal is useful during a migration'],
    topics: ['evaluate-migration-with-cloud-adoption-framework', 'assess-workloads-for-migration'],
    tasks: [
      { text: 'Create a resource group for the ordering app in **West Europe** and tag it **strategy=rehost** and **wave=1**.', cli: 'az group create -n rg-mig-orders -l westeurope --tags strategy=rehost wave=1', check: (s) => s.rgs.some((r) => r.name === 'rg-mig-orders' && r.tags.strategy === 'rehost' && r.tags.wave === '1') },
      { text: 'Create **rg-mig-intranet** tagged **strategy=replatform** and **wave=2**, then list the groups to see the plan.', cli: 'az group create -n rg-mig-intranet -l westeurope --tags strategy=replatform wave=2 && az group list -o table', check: (s) => s.rgs.some((r) => r.name === 'rg-mig-intranet' && r.tags.strategy === 'replatform') },
      { text: 'Legal says ordering data stays in West Europe. Assign **Allowed locations** to rg-mig-orders.', cli: 'az policy assignment create -n mig-eu-only --policy allowed-locations --params locations=westeurope -g rg-mig-orders', check: (s) => ev(s, 'policy.assign', (d) => d.name === 'mig-eu-only') },
      { text: 'The assessment says the app server needs 2 vCPUs. Assign **Allowed virtual machine size SKUs** (D2s v5 and B2s) to the same group.', cli: 'az policy assignment create -n mig-rightsize --policy allowed-vm-sizes --params sizes=Standard_D2s_v5,Standard_B2s -g rg-mig-orders', check: (s) => ev(s, 'policy.assign', (d) => d.name === 'mig-rightsize') },
      { text: 'Someone copies the old server spec and asks for a **D8s v5** VM. Try it, and read the refusal.', cli: 'az vm create -g rg-mig-orders -n app01 --image Ubuntu2204 --size Standard_D8s_v5', check: (s) => ev(s, 'policy.deny', (d) => d.policy === 'mig-rightsize') },
      { text: 'Create **app01** at the rightsized **Standard_D2s_v5**.', cli: 'az vm create -g rg-mig-orders -n app01 --image Ubuntu2204 --size Standard_D2s_v5', check: (s) => ev(s, 'vm.create', (d) => d.name === 'app01') },
    ],
    wrap: 'Cloud Adoption Framework planning turns into small, checkable things: a strategy and wave on each workload, a residency rule, and sizes that come from measured use. Real assessments from Azure Migrate give you the size; policy stops people drifting back to the old spec.',
  },

  /* ------------------------------------------------ rehost vs replatform */
  {
    id: 'arc-pf-rehost-replatform', title: 'Rehost one app, replatform another', icon: '🚚', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'The legacy ordering server needs its operating system, so it moves to a VM. The intranet is a plain web app, so it moves to App Service. First prove the VM works in an isolated test network, then build the production network.',
    learn: ['Test migration in an isolated VNet', 'Rehost to IaaS and replatform to PaaS', 'Why the production network comes after a clean test', 'Deployment slots need at least the Standard tier'],
    topics: ['migrate-workloads-to-iaas-and-paas'],
    tasks: [
      { text: 'Create **rg-mig-app** and an isolated **vnet-test** (10.90.0.0/16, subnet snet-test 10.90.1.0/24). It has no peering and no VPN.', cli: 'az group create -n rg-mig-app -l westeurope && az network vnet create -g rg-mig-app -n vnet-test --address-prefixes 10.90.0.0/16 --subnet-name snet-test --subnet-prefixes 10.90.1.0/24', check: (s) => ev(s, 'vnet.create', (d) => d.name === 'vnet-test') },
      { text: 'Stand up the test copy **ord-test** in that VNet: the stand-in for a test migration.', cli: 'az network nic create -g rg-mig-app -n nic-ord-test --vnet-name vnet-test --subnet snet-test && az vm create -g rg-mig-app -n ord-test --image Win2022Datacenter --size Standard_D2s_v5 --nics nic-ord-test', check: (s) => ev(s, 'vm.create', (d) => d.name === 'ord-test') },
      { text: 'The test passed. Delete the test VM, then create the production **vnet-prod** and the migrated VM **ord01**.', cli: 'az vm delete -g rg-mig-app -n ord-test --yes && az network vnet create -g rg-mig-app -n vnet-prod --address-prefixes 10.10.0.0/16 --subnet-name snet-app --subnet-prefixes 10.10.1.0/24 && az network nic create -g rg-mig-app -n nic-ord01 --vnet-name vnet-prod --subnet snet-app && az vm create -g rg-mig-app -n ord01 --image Win2022Datacenter --size Standard_D2s_v5 --nics nic-ord01', check: (s) => ev(s, 'vm.create', (d) => d.name === 'ord01') },
      { text: 'Replatform the intranet: create a **B1** App Service plan **plan-intranet** and the web app **contoso-intranet-mig**.', cli: 'az appservice plan create -g rg-mig-app -n plan-intranet --sku B1 --is-linux && az webapp create -g rg-mig-app -p plan-intranet -n contoso-intranet-mig --runtime "NODE:22-lts"', check: (s) => ev(s, 'webapp.create', (d) => d.name === 'contoso-intranet-mig') },
      { text: 'The team wants a staging slot for the cutover. Try to create one on the B1 plan and read why it fails.', cli: 'az webapp deployment slot create -g rg-mig-app -n contoso-intranet-mig --slot staging', check: (s) => ev(s, 'adm.app.slot', (d) => d.ok === false) },
      { text: 'Move the plan to **S1** and create the **staging** slot.', cli: 'az appservice plan update -g rg-mig-app -n plan-intranet --sku S1 && az webapp deployment slot create -g rg-mig-app -n contoso-intranet-mig --slot staging', check: (s) => ev(s, 'adm.app.slot', (d) => d.ok === true && d.slot === 'staging') },
    ],
    wrap: 'Rehost when the app depends on the server. Replatform when the app can live on a managed platform and you want to stop patching it. In both cases, test somewhere isolated before real users see it. Azure Migrate does the replication and test migration for servers; this lab shows the shape of the targets.',
  },

  /* ------------------------------------------------ databases */
  {
    id: 'arc-pf-database-migration', title: 'Move a database the right way', icon: '🛢️', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'A small line-of-business database can be offline for an evening, so it can go to Azure SQL Database as a BACPAC. See what happens when someone hands you a native backup instead.',
    learn: ['Offline migration with BACPAC import', 'Why Azure SQL Database refuses a .bak file', 'When to choose Managed Instance or SQL on a VM instead', 'Check the database exists before cutting over'],
    topics: ['migrate-databases-to-azure'],
    tasks: [
      { text: 'Create **rg-mig-sql** and a logical server **sql-mig-contoso** with admin **sqlmigadmin**.', cli: `az group create -n rg-mig-sql -l westeurope && az sql server create -g rg-mig-sql -n sql-mig-contoso -u sqlmigadmin -p ${pw}`, check: (s) => ev(s, 'sec.sql.server', (d) => d.name === 'sql-mig-contoso') },
      { text: 'A colleague exported **crm.bak**. Try to import it into Azure SQL Database.', cli: `az sql db import -g rg-mig-sql -s sql-mig-contoso -n crmdb -u sqlmigadmin -p ${pw} --storage-key-type StorageAccessKey --storage-key mykey123== --storage-uri https://stmigbackups.blob.core.windows.net/exports/crm.bak`, check: (s) => refused(s, 'BacpacRequired') },
      { text: 'Export a BACPAC from the source and import **crm.bacpac** instead.', cli: `az sql db import -g rg-mig-sql -s sql-mig-contoso -n crmdb -u sqlmigadmin -p ${pw} --storage-key-type StorageAccessKey --storage-key mykey123== --storage-uri https://stmigbackups.blob.core.windows.net/exports/crm.bacpac`, check: (s) => ev(s, 'arc.sql.import', (d) => d.name === 'crmdb') },
      { text: 'Show the server list and confirm the server before you hand over the new connection string.', cli: 'az sql server list -g rg-mig-sql -o table', check: (s) => ev(s, 'cli', (d) => String(d.path) === 'sql server list') },
    ],
    wrap: 'BACPAC is an offline, export-and-import route that suits small databases that can wait. If you can\'t take the downtime, use an online method such as Database Migration Service, transactional replication or the Managed Instance link. A .bak file only restores to Managed Instance or SQL Server on a VM.',
  },

  /* ------------------------------------------------ unstructured data */
  {
    id: 'arc-pf-file-migration', title: 'Copy files to Azure with AzCopy', icon: '📂', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'HR documents sit in a folder on a server. The network is good and the data is small, so you move it over the wire with AzCopy. Your own account is Owner, and you will find out why that is not enough.',
    learn: ['AzCopy with Microsoft Entra sign-in', 'Data plane roles versus management roles', 'sync for a second pass that copies only changes', 'Creating an Azure file share for the file server'],
    topics: ['migrate-unstructured-data'],
    tasks: [
      { text: 'Create **rg-mig-files**, the account **stmigfiles01**, a container **hrdocs** and a file share **hrshare**.', cli: 'az group create -n rg-mig-files -l westeurope && az storage account create -g rg-mig-files -n stmigfiles01 --sku Standard_ZRS && az storage container create --account-name stmigfiles01 -n hrdocs && az storage share-rm create -g rg-mig-files --storage-account stmigfiles01 -n hrshare --quota 100', check: (s) => ev(s, 'adm.st.share', (d) => d.name === 'hrshare') },
      { text: 'Sign in with **azcopy login** and try to copy **hr-docs**. Read the 403.', cli: 'azcopy login && azcopy copy ./hr-docs https://stmigfiles01.blob.core.windows.net/hrdocs --recursive', check: (s) => ev(s, 'adm.azcopy', (d) => d.ok === false && d.reason === 'rbac') },
      { text: 'Give yourself **Storage Blob Data Contributor** on the account and copy again.', cli: `az role assignment create --assignee learner@msdevbuild.com --role "Storage Blob Data Contributor" --scope ${stId('rg-mig-files', 'stmigfiles01')} && azcopy copy ./hr-docs https://stmigfiles01.blob.core.windows.net/hrdocs --recursive`, check: (s) => ev(s, 'adm.azcopy', (d) => d.ok && d.op === 'copy' && d.account === 'stmigfiles01') },
      { text: 'The day before cutover, run a **sync** so only new or changed files move.', cli: 'azcopy sync ./hr-docs https://stmigfiles01.blob.core.windows.net/hrdocs', check: (s) => ev(s, 'adm.azcopy', (d) => d.ok && d.op === 'sync') },
    ],
    wrap: 'AzCopy suits online copies when the link is fast enough. If the transfer would take weeks, order a Data Box. If users must keep a local cache of the file server, look at Azure File Sync, and use Storage Mover when you want a managed, repeatable migration from NAS or file servers.',
  },

  /* ------------------------------------------------ outbound internet */
  {
    id: 'arc-pf-outbound', title: 'Design outbound internet access', icon: '🌐', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'New virtual networks no longer get default outbound access, so you choose it. One subnet needs a stable outbound IP. Another must be filtered through a firewall. Build both and hit two refusals on the way.',
    learn: ['Explicit outbound after default outbound access retirement', 'NAT Gateway SKU and public IP SKU must match', 'A route table sends 0.0.0.0/0 to a firewall', 'Why Basic public IPs are gone'],
    topics: ['design-internet-connectivity'],
    tasks: [
      { text: 'Create **rg-mig-net** and **vnet-app** (10.40.0.0/16, subnet snet-app 10.40.1.0/24).', cli: 'az group create -n rg-mig-net -l westeurope && az network vnet create -g rg-mig-net -n vnet-app --address-prefixes 10.40.0.0/16 --subnet-name snet-app --subnet-prefixes 10.40.1.0/24', check: (s) => ev(s, 'vnet.create', (d) => d.name === 'vnet-app') },
      { text: 'An old template asks for a **Basic** public IP. Try it.', cli: 'az network public-ip create -g rg-mig-net -n pip-nat --sku Basic', check: (s) => ev(s, 'adm.pip.blocked', (d) => d.reason === 'basic-retired') },
      { text: 'Create a **Standard** public IP, then try to put it on a **StandardV2** NAT gateway.', cli: 'az network public-ip create -g rg-mig-net -n pip-nat --sku Standard && az network nat gateway create -g rg-mig-net -n nat-app --sku StandardV2 --public-ip-addresses pip-nat', check: (s) => refused(s, 'NatPublicIpSkuMismatch') },
      { text: 'Create a **StandardV2** public IP prefix (/28) and a zone-redundant **StandardV2** NAT gateway on it.', cli: 'az network public-ip prefix create -g rg-mig-net -n pfx-nat --length 28 --sku StandardV2 && az network nat gateway create -g rg-mig-net -n nat-app --sku StandardV2 --public-ip-prefixes pfx-nat', check: (s) => ev(s, 'arc.nat', (d) => d.name === 'nat-app' && d.sku === 'StandardV2') },
      { text: 'For the filtered subnet, create a route table with **0.0.0.0/0** to the firewall at **10.40.2.4** and attach it to snet-app.', cli: 'az network route-table create -g rg-mig-net -n rt-egress && az network route-table route create -g rg-mig-net --route-table-name rt-egress -n to-firewall --address-prefix 0.0.0.0/0 --next-hop-type VirtualAppliance --next-hop-ip-address 10.40.2.4 && az network vnet subnet update -g rg-mig-net --vnet-name vnet-app -n snet-app --route-table rt-egress', check: (s) => ev(s, 'adm.subnet.update', (d) => d.routeTable === 'rt-egress') },
    ],
    wrap: 'NAT Gateway gives many VMs a stable outbound IP with no inbound exposure. Azure Firewall (reached through a route) is the choice when you must filter or log what leaves. In real Azure you attach the NAT gateway with az network vnet subnet update --nat-gateway.',
  },

  /* ------------------------------------------------ hybrid connectivity */
  {
    id: 'arc-pf-hybrid', title: 'Connect on-premises: VPN, ExpressRoute and Virtual WAN', icon: '🔗', level: 'Intermediate', minutes: 15, start: 'shell',
    intro: 'Fabrikam has a head office, dozens of branches and a datacentre. Build the first VPN gateway, order an ExpressRoute circuit, then find out why the cheap Virtual WAN type cannot carry it.',
    learn: ['Site-to-site VPN needs a GatewaySubnet', 'AZ SKUs for VPN gateways', 'ExpressRoute circuit SKU and billing choices', 'Basic versus Standard Virtual WAN'],
    topics: ['design-on-premises-connectivity'],
    tasks: [
      { text: 'Create **rg-mig-hybrid** and **vnet-hub** (10.50.0.0/16), then try to create a VPN gateway.', cli: 'az group create -n rg-mig-hybrid -l westeurope && az network vnet create -g rg-mig-hybrid -n vnet-hub --address-prefixes 10.50.0.0/16 && az network vnet-gateway create -g rg-mig-hybrid -n vpngw-hub --vnet vnet-hub --sku VpnGw1AZ', check: (s) => ev(s, 'vnet.create', (d) => d.name === 'vnet-hub') },
      { text: 'Add the **GatewaySubnet** (10.50.255.0/27) and create the zone-redundant **VpnGw1AZ** gateway.', cli: 'az network vnet subnet create -g rg-mig-hybrid --vnet-name vnet-hub -n GatewaySubnet --address-prefixes 10.50.255.0/27 && az network vnet-gateway create -g rg-mig-hybrid -n vpngw-hub --vnet vnet-hub --sku VpnGw1AZ', check: (s) => ev(s, 'vpngw.create', (d) => d.name === 'vpngw-hub') },
      { text: 'Order a **200 Mbps** ExpressRoute circuit (Standard tier, metered) with Equinix in Amsterdam.', cli: 'az network express-route create -g rg-mig-hybrid -n er-ams --bandwidth 200 --peering-location Amsterdam --provider "Equinix" --sku-tier Standard --sku-family MeteredData', check: (s) => ev(s, 'arc.er.circuit', (d) => d.name === 'er-ams') },
      { text: 'For the branches, create a **Basic** Virtual WAN with a hub, then try to add an ExpressRoute gateway to it.', cli: 'az network vwan create -g rg-mig-hybrid -n vwan-basic --type Basic && az network vhub create -g rg-mig-hybrid -n hub-basic --vwan vwan-basic --address-prefix 10.60.0.0/23 && az network express-route gateway create -g rg-mig-hybrid -n ergw-basic --virtual-hub hub-basic', check: (s) => refused(s, 'BasicVirtualWan') },
      { text: 'Build a **Standard** Virtual WAN and hub, then add the ExpressRoute gateway.', cli: 'az network vwan create -g rg-mig-hybrid -n vwan-std --type Standard && az network vhub create -g rg-mig-hybrid -n hub-std --vwan vwan-std --address-prefix 10.61.0.0/23 && az network express-route gateway create -g rg-mig-hybrid -n ergw-std --virtual-hub hub-std', check: (s) => ev(s, 'arc.er.gateway', (d) => d.name === 'ergw-std') },
    ],
    wrap: 'VPN is quick and cheap over the internet. ExpressRoute is private and predictable but takes a provider and weeks of lead time, so many designs start on VPN and keep it as the backup. Virtual WAN Basic only does site-to-site VPN; ExpressRoute, user VPN and hub-to-hub transit need Standard.',
  },

  /* ------------------------------------------------ network performance */
  {
    id: 'arc-pf-network-performance', title: 'Cut latency between tiers and regions', icon: '⚡', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'A trading app needs its app and database VMs physically close, and a second region needs a fast private path to the first. Use a proximity placement group and global VNet peering, and watch a placement rule refuse you.',
    learn: ['Proximity placement groups put VMs in the same place', 'A zone needs a list of intended VM sizes', 'Global VNet peering keeps traffic on the Microsoft backbone', 'Latency and resilience pull in different directions'],
    topics: ['optimize-network-performance'],
    tasks: [
      { text: 'Create **rg-mig-perf** in East US, then try a proximity placement group pinned to **zone 1** only.', cli: 'az group create -n rg-mig-perf -l eastus && az ppg create -g rg-mig-perf -n ppg-trading -l eastus --zone 1', check: (s) => refused(s, 'PpgZoneNeedsIntent') },
      { text: 'Add the intended VM sizes and create the group.', cli: 'az ppg create -g rg-mig-perf -n ppg-trading -l eastus --zone 1 --intent-vm-sizes Standard_D4s_v5 Standard_E2s_v5', check: (s) => ev(s, 'arc.ppg', (d) => d.name === 'ppg-trading') },
      { text: 'Check the group\'s colocation status.', cli: 'az ppg show -g rg-mig-perf -n ppg-trading', check: (s) => ev(s, 'arc.ppg.show') },
      { text: 'Create **vnet-east** (10.70.0.0/16) and **vnet-west** (10.71.0.0/16) in West Europe.', cli: 'az network vnet create -g rg-mig-perf -n vnet-east --address-prefixes 10.70.0.0/16 && az network vnet create -g rg-mig-perf -n vnet-west -l westeurope --address-prefixes 10.71.0.0/16', check: (s) => ev(s, 'vnet.create', (d) => d.name === 'vnet-west') },
      { text: 'Peer them from **both** sides (this is global VNet peering).', cli: 'az network vnet peering create -g rg-mig-perf -n east-to-west --vnet-name vnet-east --remote-vnet vnet-west && az network vnet peering create -g rg-mig-perf -n west-to-east --vnet-name vnet-west --remote-vnet vnet-east', check: (s) => ev(s, 'vnet.peer', (d) => d.connected) },
    ],
    wrap: 'A proximity placement group reduces latency inside a region, at the price of spreading across zones: one group can\'t span zones. Global peering gives private, low-latency traffic between regions. Accelerated networking on each VM is the other easy win.',
  },

  /* ------------------------------------------------ network security */
  {
    id: 'arc-pf-network-security', title: 'Segment the network and close public access', icon: '🛡️', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Fabrikam\'s app reaches its storage account over the public internet, and anything can talk to anything. Segment the app subnet, then give the storage account a private address and close its public door.',
    learn: ['An NSG on a subnet for segmentation', 'A private endpoint and why DNS matters', 'privatelink private DNS zones', 'Disabling public network access last'],
    topics: ['optimize-network-security'],
    tasks: [
      { text: 'Create **rg-mig-sec**, **vnet-app** (10.80.0.0/16) with **snet-app** and **snet-pe**, and the account **stmigsec01**.', cli: 'az group create -n rg-mig-sec -l eastus && az network vnet create -g rg-mig-sec -n vnet-app --address-prefixes 10.80.0.0/16 --subnet-name snet-app --subnet-prefixes 10.80.1.0/24 && az network vnet subnet create -g rg-mig-sec --vnet-name vnet-app -n snet-pe --address-prefixes 10.80.2.0/24 && az storage account create -g rg-mig-sec -n stmigsec01 -l eastus --sku Standard_LRS', check: (s) => ev(s, 'storage.create', (d) => d.name === 'stmigsec01') },
      { text: 'Create **nsg-app** with a rule that denies inbound RDP (3389) from the internet, and attach it to snet-app.', cli: 'az network nsg create -g rg-mig-sec -n nsg-app && az network nsg rule create -g rg-mig-sec --nsg-name nsg-app -n Deny-RDP --priority 200 --direction Inbound --access Deny --protocol Tcp --source-address-prefixes Internet --destination-port-ranges 3389 && az network vnet subnet update -g rg-mig-sec --vnet-name vnet-app -n snet-app --network-security-group nsg-app', check: (s) => ev(s, 'adm.subnet.update', (d) => d.subnet === 'snet-app' && d.networkSecurityGroup === 'nsg-app') },
      { text: 'Add a VM **app01** and a **private endpoint** for blob, then look the name up. It is still public.', cli: 'az network nic create -g rg-mig-sec -n nic-app01 --vnet-name vnet-app --subnet snet-app && az vm create -g rg-mig-sec -n app01 --image Ubuntu2204 --nics nic-app01 && az network private-endpoint create -g rg-mig-sec -n pe-blob --vnet-name vnet-app --subnet snet-pe --private-connection-resource-id stmigsec01 --group-id blob --connection-name pe-blob-conn && nslookup stmigsec01.blob.core.windows.net', check: (s) => ev(s, 'adm.dns.lookup', (d) => d.pe && d.private === false) },
      { text: 'Create the **privatelink.blob.core.windows.net** zone, link it and add a zone group. Look the name up again.', cli: 'az network private-dns zone create -g rg-mig-sec -n privatelink.blob.core.windows.net && az network private-dns link vnet create -g rg-mig-sec -n link-vnet-app --zone-name privatelink.blob.core.windows.net --virtual-network vnet-app --registration-enabled false && az network private-endpoint dns-zone-group create -g rg-mig-sec --endpoint-name pe-blob -n default --private-dns-zone privatelink.blob.core.windows.net --zone-name blob && nslookup stmigsec01.blob.core.windows.net', check: (s) => ev(s, 'adm.dns.lookup', (d) => d.pe && d.private === true) },
      { text: 'Now **disable public network access** on the account.', cli: 'az storage account update -g rg-mig-sec -n stmigsec01 --public-network-access Disabled', check: (s) => ev(s, 'storage.public', (d) => d.name === 'stmigsec01' && d.value === 'Disabled') },
    ],
    wrap: 'NSGs cut traffic between subnets and from the internet. A private endpoint gives the storage account a private IP, the privatelink zone makes the name resolve to it, and disabling public access removes the other door. Order matters: get DNS right before you close the door.',
  },

  /* ------------------------------------------------ load balancing */
  {
    id: 'arc-pf-load-balancing', title: 'Pick the load balancer for the job', icon: '⚖️', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Three jobs, three services: a TCP service inside one region, a global HTTP site with a web application firewall, and a DNS-level failover for anything. Try the cheap option first and see where it stops.',
    learn: ['Load Balancer is layer 4 and regional', 'Front Door is global HTTP(S) with WAF', 'Managed WAF rules need Front Door Premium', 'Traffic Manager answers DNS only'],
    topics: ['design-load-balancing-and-routing'],
    tasks: [
      { text: 'Create **rg-mig-lb** and a **Standard** public IP, then try a **Basic** load balancer.', cli: 'az group create -n rg-mig-lb -l westeurope && az network public-ip create -g rg-mig-lb -n pip-lb --sku Standard && az network lb create -g rg-mig-lb -n lb-orders --sku Basic --public-ip-address pip-lb', check: (s) => ev(s, 'adm.lb.blocked', (d) => d.reason === 'basic-retired') },
      { text: 'Create the **Standard** load balancer with a TCP health probe and rule on port 443.', cli: 'az network lb create -g rg-mig-lb -n lb-orders --sku Standard --public-ip-address pip-lb && az network lb probe create -g rg-mig-lb --lb-name lb-orders -n probe-tcp --protocol Tcp --port 443 && az network lb rule create -g rg-mig-lb --lb-name lb-orders -n rule-443 --protocol Tcp --frontend-port 443 --backend-port 443 --probe-name probe-tcp', check: (s) => ev(s, 'adm.lb.rule', (d) => d.name === 'rule-443') },
      { text: 'For the global site, create a **Standard_AzureFrontDoor** WAF policy and try to add the Microsoft managed rule set.', cli: 'az network front-door waf-policy create -g rg-mig-lb -n wafshop --sku Standard_AzureFrontDoor --mode Prevention && az network front-door waf-policy managed-rules add -g rg-mig-lb --policy-name wafshop --type Microsoft_DefaultRuleSet --version 2.1 --action Block', check: (s) => ev(s, 'sec.waf.refused', (d) => d.reason === 'afd-sku') },
      { text: 'Create a **Premium** WAF policy with the managed rules, then the **Premium** Front Door profile.', cli: 'az network front-door waf-policy create -g rg-mig-lb -n wafshopprem --sku Premium_AzureFrontDoor --mode Prevention && az network front-door waf-policy managed-rules add -g rg-mig-lb --policy-name wafshopprem --type Microsoft_DefaultRuleSet --version 2.1 --action Block && az afd profile create --profile-name afd-shop -g rg-mig-lb --sku Premium_AzureFrontDoor', check: (s) => ev(s, 'arc.afd', (d) => d.sku === 'Premium_AzureFrontDoor') },
      { text: 'Create a **Traffic Manager** profile with **Priority** routing for a DNS failover.', cli: 'az network traffic-manager profile create -g rg-mig-lb -n tm-failover --routing-method Priority --unique-dns-name contoso-failover-mig', check: (s) => ev(s, 'arc.tm', (d) => d.method === 'Priority') },
    ],
    wrap: 'Load Balancer spreads TCP and UDP inside a region. Front Door serves global HTTP(S) with caching and WAF, and its managed rule sets need Premium. Application Gateway is the regional HTTP load balancer. Traffic Manager only answers DNS, so it works for any protocol but fails over at the speed of DNS caching.',
  },
];
