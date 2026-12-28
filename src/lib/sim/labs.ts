/**
 * Guided practice labs for the Azure simulator. Each task is checked
 * automatically against the simulated state and activity log.
 */
import type { Sim } from './engine';
import { ME, type World } from './world';
import { AI_LABS } from './labs-ai';
import { DEV_LABS } from './labs-dev';
import { ADMIN_LABS } from './labs-admin';
import { SEC_LABS } from './labs-sec';
import { ARCH_LABS } from './labs-arch';
import { AGENT_LABS } from './labs-agent';
import { MULTI_LABS } from './labs-multi';
import { MLOPS_LABS } from './labs-mlops';
import { CHALLENGES } from './labs-challenge';
import { GH_LABS, GH_SANDBOX } from './labs-gh';

export interface LabTask {
  text: string;
  portal?: string;
  cli?: string;
  check: (s: Sim) => boolean;
}
export interface Lab {
  id: string;
  /** Exam the lab belongs to (default 'az-900'). */
  exam?: string;
  title: string;
  icon: string;
  level: 'Beginner' | 'Intermediate';
  minutes: number;
  /** 'terminal' = a local developer terminal with GitHub Copilot CLI (GitHub exams, see ghsim.ts). */
  start: 'portal' | 'shell' | 'terminal';
  intro: string;
  learn: string[];
  topics: string[]; // related lesson slugs
  tasks: LabTask[];
  wrap: string;
  /** 'challenge' = starts broken (Troubleshooting Centre); default is a guided lab. */
  kind?: 'lab' | 'challenge';
  /** Challenges: the support ticket the learner starts from. */
  symptom?: string;
  /** Cloud Shell commands run once when the lab first opens; their events are cleared. */
  setup?: string[];
}

const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const eq = (a = '', b = '') => a.toLowerCase() === b.toLowerCase();

export const LABS: Lab[] = [
  {
    id: 'first-resource-group',
    title: 'Your first resource group',
    icon: '📦',
    level: 'Beginner',
    minutes: 5,
    start: 'portal',
    intro: 'Every Azure resource lives in a resource group: a folder for things that belong together. Create one, label it with a tag, and find it again.',
    learn: ['What a resource group is', 'How to pick a region', 'How tags help organise resources'],
    topics: ['what-is-cloud-computing', 'what-is-microsoft-azure', 'public-cloud', 'governance', 'resources-and-resource-groups', 'management-hierarchy', 'azure-portal'],
    tasks: [
      { text: 'Create a resource group named **rg-learn-azure** in any region.', portal: 'Create a resource ➜ Resource group ➜ name it rg-learn-azure ➜ Review + create.', cli: 'az group create --name rg-learn-azure --location westeurope', check: (s) => !!s.rg('rg-learn-azure') },
      { text: 'Add the tag **env = learning** to it.', portal: 'Open the resource group ➜ Tags ➜ name env, value learning ➜ Add.', cli: 'az group update --name rg-learn-azure --tags env=learning', check: (s) => s.rg('rg-learn-azure')?.tags.env?.toLowerCase() === 'learning' },
      { text: 'Open the **Resource groups** list and find your group.', portal: 'Click “Resource groups” in the left menu.', cli: 'az group list -o table', check: (s) => ev(s, 'view', (d) => d.page === 'rgs') || ev(s, 'cli', (d) => d.path === 'group list') },
    ],
    wrap: 'Resource groups keep related resources together, so you can manage, secure and delete them as one unit. Tags are labels that help with cost reports and ownership.',
  },
  {
    id: 'vm-and-cost',
    title: 'Launch a VM and save money',
    icon: '🖥️',
    level: 'Beginner',
    minutes: 10,
    start: 'portal',
    intro: 'Create a virtual machine (IaaS), discover the extra resources Azure creates for it, then stop it and watch the cost meter drop. That is the consumption model in action.',
    learn: ['Creating an IaaS virtual machine', 'Resources a VM needs (disk, NIC, network, IP)', 'Stopped vs deallocated, and why it matters for your bill'],
    topics: ['what-is-cloud-computing', 'why-companies-use-cloud', 'on-premises-vs-cloud', 'iaas', 'choosing-iaas-paas-saas', 'shared-responsibility-model', 'consumption-based-model', 'cloud-pricing-models', 'capex-vs-opex', 'predictability', 'security', 'virtual-machines', 'compute-types', 'virtual-networks-and-subnets', 'network-security-groups', 'factors-affecting-cost', 'pricing-calculator', 'cost-management'],
    tasks: [
      { text: 'Create a resource group named **rg-vm-lab**.', cli: 'az group create -n rg-vm-lab -l westeurope', portal: 'Create a resource ➜ Resource group.', check: (s) => !!s.rg('rg-vm-lab') || ev(s, 'rg.delete', (d) => eq(d.name, 'rg-vm-lab')) },
      { text: 'Create an **Ubuntu** virtual machine named **web01** (size Standard_B1s) in rg-vm-lab.', portal: 'Create a resource ➜ Virtual machine ➜ choose rg-vm-lab, name web01, Ubuntu, Standard_B1s ➜ Review + create.', cli: 'az vm create -g rg-vm-lab -n web01 --image Ubuntu2204 --size Standard_B1s --generate-ssh-keys', check: (s) => ev(s, 'vm.create', (d) => eq(d.rg, 'rg-vm-lab') && eq(d.name, 'web01')) },
      { text: 'Open **rg-vm-lab** and look at the extra resources Azure created for the VM.', portal: 'Resource groups ➜ rg-vm-lab. Spot the disk, network interface, virtual network, public IP and NSG.', cli: 'az resource list -g rg-vm-lab -o table', check: (s) => ev(s, 'vm.create', (d) => eq(d.rg, 'rg-vm-lab')) && (ev(s, 'view', (d) => d.page === 'rg' && eq(d.name, 'rg-vm-lab')) || ev(s, 'cli', (d) => d.path === 'resource list')) },
      { text: '**Stop (deallocate)** web01 and check the cost meter drop.', portal: 'Open web01 ➜ ⏹ Stop. Then open Cost Management.', cli: 'az vm deallocate -g rg-vm-lab -n web01', check: (s) => ev(s, 'vm.deallocate', (d) => eq(d.name, 'web01')) },
      { text: 'Clean up: **delete the resource group** rg-vm-lab (this deletes everything in it).', portal: 'Open rg-vm-lab ➜ Delete resource group ➜ type the name to confirm.', cli: 'az group delete -n rg-vm-lab --yes', check: (s) => ev(s, 'rg.delete', (d) => eq(d.name, 'rg-vm-lab')) },
    ],
    wrap: 'A VM is IaaS: you choose the OS and size, and Azure adds a disk, network and IP. A deallocated VM stops compute charges, but disks still cost money. Deleting the resource group is the cleanest way to remove everything.',
  },
  {
    id: 'storage-redundancy',
    title: 'Storage accounts and redundancy',
    icon: '🗄️',
    level: 'Beginner',
    minutes: 8,
    start: 'portal',
    intro: 'Storage account names have strict rules, and redundancy decides how many copies of your data exist and where. Break the rules on purpose, then do it right.',
    learn: ['Storage account naming rules (globally unique)', 'LRS, ZRS, GRS and GZRS', 'Changing redundancy later'],
    topics: ['high-availability', 'reliability', 'storage-accounts', 'storage-redundancy', 'availability-zones', 'files-queues-tables-disks'],
    tasks: [
      { text: 'Create a resource group named **rg-storage-lab**.', cli: 'az group create -n rg-storage-lab -l northeurope', portal: 'Create a resource ➜ Resource group.', check: (s) => !!s.rg('rg-storage-lab') },
      { text: 'Make a mistake on purpose: try to create a storage account named **My-Storage!** and read the error.', portal: 'Create a resource ➜ Storage account ➜ type My-Storage! ➜ Review + create.', cli: 'az storage account create -n My-Storage! -g rg-storage-lab', check: (s) => ev(s, 'storage.invalid') },
      { text: 'Now create one with a valid, unique name (e.g. **stlearn** + your birthday) using **ZRS**.', portal: 'Name: lowercase letters and numbers only. Redundancy: Zone-redundant storage (ZRS).', cli: 'az storage account create -n stlearn0412 -g rg-storage-lab --sku Standard_ZRS', check: (s) => ev(s, 'storage.create', (d) => d.sku === 'Standard_ZRS') },
      { text: 'Your company wants a copy in another region too. Change it to **GZRS**.', portal: 'Open the storage account ➜ Change redundancy ➜ Geo-zone-redundant storage (GZRS) ➜ Save.', cli: 'az storage account update -n stlearn0412 -g rg-storage-lab --sku Standard_GZRS', check: (s) => ev(s, 'storage.sku', (d) => d.sku === 'Standard_GZRS') },
    ],
    wrap: 'Storage names are 3–24 lowercase letters and numbers, unique across Azure, because they become part of a URL. ZRS protects against a datacenter failure. GZRS adds a copy in a second region to survive a regional disaster.',
  },
  {
    id: 'locks-and-tags',
    title: 'Protect resources with locks',
    icon: '🔒',
    level: 'Beginner',
    minutes: 7,
    start: 'portal',
    intro: 'Production resources should never be deleted by accident. Add a delete lock, watch it block even an admin, then remove it properly.',
    learn: ['CanNotDelete vs ReadOnly locks', 'Locks apply to everyone, even owners', 'Tags for ownership'],
    topics: ['governance', 'security', 'shared-responsibility-model', 'resource-locks', 'resource-tags', 'azure-policy'],
    tasks: [
      { text: 'Create a resource group **rg-prod** with the tag **owner = yourname**.', portal: 'Create a resource ➜ Resource group ➜ tag owner = your name.', cli: 'az group create -n rg-prod -l uksouth --tags owner=sam', check: (s) => !!s.rg('rg-prod')?.tags.owner || ev(s, 'rg.delete', (d) => eq(d.name, 'rg-prod')) },
      { text: 'Add a **Delete (CanNotDelete)** lock named **do-not-delete**.', portal: 'Open rg-prod ➜ Locks ➜ name do-not-delete, type Delete ➜ Add.', cli: 'az lock create --name do-not-delete --lock-type CanNotDelete -g rg-prod', check: (s) => ev(s, 'lock.create', (d) => eq(d.rg, 'rg-prod') && d.level === 'CanNotDelete') },
      { text: 'Try to **delete rg-prod**. It should be blocked!', portal: 'Open rg-prod ➜ Delete resource group.', cli: 'az group delete -n rg-prod --yes', check: (s) => ev(s, 'delete.blocked', (d) => eq(d.rg, 'rg-prod')) },
      { text: 'Remove the lock, then delete rg-prod for real.', portal: 'Locks ➜ Delete the lock ➜ then Delete resource group.', cli: 'az lock delete --name do-not-delete -g rg-prod && az group delete -n rg-prod --yes', check: (s) => ev(s, 'lock.delete', (d) => eq(d.rg, 'rg-prod')) && ev(s, 'rg.delete', (d) => eq(d.name, 'rg-prod')) },
    ],
    wrap: 'A Delete lock stops deletion but allows changes; a ReadOnly lock stops changes too. Locks override permissions, so even an Owner must remove the lock first. That is exactly what you want for production.',
  },
  {
    id: 'cloud-shell-webapp',
    title: 'Cloud Shell: deploy a web app',
    icon: '⌨️',
    level: 'Intermediate',
    minutes: 10,
    start: 'shell',
    intro: 'Real cloud engineers script everything. Use the Azure CLI in Cloud Shell to create a PaaS web app, then see it appear in the portal.',
    learn: ['Azure CLI command structure', 'Table output', 'PaaS: App Service plan + web app'],
    topics: ['paas', 'choosing-iaas-paas-saas', 'manageability', 'app-service', 'cloud-shell-cli-powershell', 'azure-resource-manager', 'infrastructure-as-code'],
    tasks: [
      { text: 'Create a resource group **rg-shell** using the CLI.', cli: 'az group create --name rg-shell --location westeurope', check: (s) => ev(s, 'rg.create', (d) => eq(d.name, 'rg-shell') && d.via === 'cli') },
      { text: 'List your resource groups as a **table**.', cli: 'az group list --output table', check: (s) => s.events.some((e) => e.type === 'cli' && e.data.path === 'group list' && /(-o|--output)\s+table/i.test(e.data.line)) },
      { text: 'Create a **Free (F1)** App Service plan named **plan-shell**.', cli: 'az appservice plan create -n plan-shell -g rg-shell --sku F1', check: (s) => ev(s, 'plan.create', (d) => eq(d.name, 'plan-shell') && d.sku === 'F1') },
      { text: 'Create a web app on that plan with a **unique name**.', cli: 'az webapp create -n my-shell-app-4821 -g rg-shell -p plan-shell --runtime NODE:20-lts', check: (s) => ev(s, 'webapp.create', (d) => eq(d.rg, 'rg-shell')) },
      { text: 'Switch to the **Portal** tab and open your web app, then click 🌐 Browse.', portal: 'Portal ➜ App Services ➜ your app ➜ Browse.', cli: 'az webapp browse -n my-shell-app-4821 -g rg-shell', check: (s) => ev(s, 'webapp.browse') },
    ],
    wrap: 'The CLI and the portal both talk to Azure Resource Manager, so whatever you create in one appears in the other. App Service is PaaS: no VMs or OS patching, just your code.',
  },
  {
    id: 'scale-sets',
    title: 'Black Friday: scale out and in',
    icon: '🧮',
    level: 'Intermediate',
    minutes: 8,
    start: 'shell',
    intro: 'Your shop expects a huge sale. Use a Virtual Machine Scale Set to add servers for the rush, then remove them to stop paying. Watch the cost meter.',
    learn: ['Horizontal scaling (scale out/in)', 'VM Scale Sets', 'How scaling changes cost'],
    topics: ['scalability', 'elasticity', 'cloud-pricing-models', 'vm-scale-sets-and-availability-sets', 'load-balancer-application-gateway-front-door'],
    tasks: [
      { text: 'Create a resource group **rg-shop**.', cli: 'az group create -n rg-shop -l eastus', check: (s) => !!s.rg('rg-shop') },
      { text: 'Create a scale set **shop-web** with **2 instances**.', cli: 'az vmss create -g rg-shop -n shop-web --image Ubuntu2204 --instance-count 2', check: (s) => ev(s, 'vmss.create', (d) => eq(d.name, 'shop-web')) },
      { text: 'Black Friday! Scale out to **6 instances**.', cli: 'az vmss scale -g rg-shop -n shop-web --new-capacity 6', check: (s) => ev(s, 'vmss.scale', (d) => eq(d.name, 'shop-web') && d.to >= 6) },
      { text: 'The sale is over. Scale back in to **2 instances** and check the cost.', cli: 'az vmss scale -g rg-shop -n shop-web --new-capacity 2', check: (s) => s.events.some((e) => e.type === 'vmss.scale' && e.data.to >= 6) && s.events.some((e) => e.type === 'vmss.scale' && e.data.to <= 2 && e.data.from >= 6) },
    ],
    wrap: 'Scaling out adds identical instances to share the load; scaling in removes them so you stop paying. With autoscale rules, Azure does this automatically: that is elasticity.',
  },
  {
    id: 'zones-ha',
    title: 'Survive a datacenter failure',
    icon: '🏢',
    level: 'Intermediate',
    minutes: 10,
    start: 'portal',
    intro: 'One VM in one datacenter goes down when that building does. Spread two web servers across availability zones so one keeps running if a zone fails, then see what Azure Advisor thinks.',
    learn: ['What an availability zone is', 'Placing VMs in different zones', 'Advisor reliability recommendations'],
    topics: ['availability-zones', 'high-availability', 'reliability', 'datacenters', 'regions-and-region-pairs', 'vm-scale-sets-and-availability-sets', 'slas-and-service-lifecycle', 'load-balancer-application-gateway-front-door'],
    tasks: [
      { text: 'Create a resource group **rg-ha** in a region with zones, such as West Europe.', portal: 'Create a resource ➜ Resource group ➜ rg-ha, West Europe.', cli: 'az group create -n rg-ha -l westeurope', check: (s) => !!s.rg('rg-ha') || ev(s, 'rg.delete', (d) => eq(d.name, 'rg-ha')) },
      { text: 'Create a VM **web-a** in rg-ha, placed in **Zone 1**.', portal: 'Create a resource ➜ Virtual machine ➜ Availability options: Availability zone ➜ Zone 1.', cli: 'az vm create -g rg-ha -n web-a --image Ubuntu2204 --zone 1', check: (s) => ev(s, 'vm.create', (d) => eq(d.rg, 'rg-ha') && eq(d.name, 'web-a') && d.zone === '1') },
      { text: 'Create a second VM **web-b** in rg-ha, this time in **Zone 2**.', portal: 'Same steps, but pick Zone 2.', cli: 'az vm create -g rg-ha -n web-b --image Ubuntu2204 --zone 2', check: (s) => ev(s, 'vm.create', (d) => eq(d.rg, 'rg-ha') && eq(d.name, 'web-b') && d.zone === '2') },
      { text: 'Open **Azure Advisor** and read its reliability advice.', portal: 'Search or click Advisor in the left menu.', check: (s) => ev(s, 'view', (d) => d.page === 'advisor') },
      { text: 'Clean up: delete **rg-ha**.', portal: 'Open rg-ha ➜ Delete resource group.', cli: 'az group delete -n rg-ha --yes', check: (s) => ev(s, 'rg.delete', (d) => eq(d.name, 'rg-ha')) },
    ],
    wrap: 'Availability zones are separate datacenters inside one region, each with its own power, cooling and network. Two VMs in two zones survive the loss of one zone. To survive a whole region going down, you need a second region.',
  },
  {
    id: 'readonly-lock',
    title: 'Freeze production with a read-only lock',
    icon: '🧊',
    level: 'Beginner',
    minutes: 7,
    start: 'portal',
    intro: 'A Delete lock stops deletion. A ReadOnly lock goes further and stops changes too. Freeze a storage account during an audit and watch even a simple setting change get refused.',
    learn: ['ReadOnly vs CanNotDelete', 'Locks block changes for every user', 'Removing a lock before a planned change'],
    topics: ['resource-locks', 'governance', 'azure-rbac', 'azure-policy', 'storage-accounts'],
    tasks: [
      { text: 'Create a resource group **rg-finance** and a storage account in it with **LRS**.', portal: 'Create a resource group, then Create a resource ➜ Storage account ➜ Redundancy: LRS.', cli: 'az group create -n rg-finance -l uksouth && az storage account create -n stfinance2026 -g rg-finance --sku Standard_LRS', check: (s) => ev(s, 'storage.create', (d) => eq(d.rg, 'rg-finance')) },
      { text: 'Add a **Read-only** lock named **audit-freeze** to rg-finance.', portal: 'Open rg-finance ➜ Locks ➜ name audit-freeze, type Read-only ➜ Add.', cli: 'az lock create --name audit-freeze --lock-type ReadOnly -g rg-finance', check: (s) => ev(s, 'lock.create', (d) => eq(d.rg, 'rg-finance') && d.level === 'ReadOnly') },
      { text: 'Try to change the storage account to **GRS**. It should be refused.', portal: 'Open the storage account ➜ Change redundancy ➜ GRS ➜ Save.', cli: 'az storage account update -n stfinance2026 -g rg-finance --sku Standard_GRS', check: (s) => ev(s, 'blocked', (d) => eq(d.rg, 'rg-finance')) },
      { text: 'The audit is over. Remove the lock, then make the GRS change for real.', portal: 'Locks ➜ delete audit-freeze ➜ then change redundancy to GRS.', cli: 'az lock delete --name audit-freeze -g rg-finance && az storage account update -n stfinance2026 -g rg-finance --sku Standard_GRS', check: (s) => ev(s, 'lock.delete', (d) => eq(d.rg, 'rg-finance')) && ev(s, 'storage.sku', (d) => eq(d.rg, 'rg-finance') && d.sku === 'Standard_GRS') },
    ],
    wrap: 'ReadOnly locks block every write, which can break things you might not expect, such as listing storage keys. Use them for short freezes. CanNotDelete is the everyday choice for production. Either way, locks apply to everyone, Owners included.',
  },
  {
    id: 'cost-detective',
    title: 'Cost detective: find the expensive VM',
    icon: '🔍',
    level: 'Beginner',
    minutes: 8,
    start: 'portal',
    intro: 'Someone left a big VM running over the weekend. Find it in Cost Management, shrink the bill by deallocating it, and check what Advisor suggests.',
    learn: ['How VM size drives cost', 'Reading Cost Management', 'Deallocating to stop compute charges'],
    topics: ['cost-management', 'factors-affecting-cost', 'azure-advisor', 'pricing-calculator', 'tco-calculator', 'consumption-based-model', 'cloud-pricing-models'],
    tasks: [
      { text: 'Create **rg-weekend** and a **Standard_D4s_v5** VM named **bigbox** in it.', portal: 'Create a resource ➜ Virtual machine ➜ size Standard_D4s_v5.', cli: 'az group create -n rg-weekend -l eastus && az vm create -g rg-weekend -n bigbox --image Ubuntu2204 --size Standard_D4s_v5', check: (s) => ev(s, 'vm.create', (d) => eq(d.rg, 'rg-weekend') && d.size === 'Standard_D4s_v5') },
      { text: 'Open **Cost Management** and spot which resource costs the most.', portal: 'Click Cost Management in the left menu.', check: (s) => ev(s, 'view', (d) => d.page === 'cost') },
      { text: '**Deallocate** bigbox so compute charges stop.', portal: 'Open bigbox ➜ ⏹ Stop.', cli: 'az vm deallocate -g rg-weekend -n bigbox', check: (s) => ev(s, 'vm.deallocate', (d) => eq(d.name, 'bigbox')) },
      { text: 'Open **Azure Advisor** for more ways to save.', portal: 'Click Advisor in the left menu.', check: (s) => ev(s, 'view', (d) => d.page === 'advisor') },
    ],
    wrap: 'VM size is one of the biggest cost factors: a D4s_v5 costs many times more per hour than a B1s. Cost Management shows where the money goes, Advisor suggests savings, and deallocating stops compute charges. The disk is still billed.',
  },
  {
    id: 'tags-chargeback',
    title: 'Tags: who pays for what?',
    icon: '🏷️',
    level: 'Beginner',
    minutes: 6,
    start: 'shell',
    intro: 'Finance wants each department to pay for its own cloud use. Tag two departments’ resource groups from Cloud Shell, so cost reports can be split by the dept tag.',
    learn: ['Adding tags from the CLI', 'Tags for cost reporting (chargeback)', 'Updating tags later'],
    topics: ['resource-tags', 'cost-management', 'management-hierarchy', 'subscriptions', 'governance', 'resources-and-resource-groups'],
    tasks: [
      { text: 'Create **rg-marketing** with the tag **dept = marketing**.', cli: 'az group create -n rg-marketing -l westeurope --tags dept=marketing', portal: 'Create a resource ➜ Resource group ➜ Tags: dept = marketing.', check: (s) => s.rg('rg-marketing')?.tags.dept?.toLowerCase() === 'marketing' },
      { text: 'Create **rg-sales** with the tag **dept = sales**.', cli: 'az group create -n rg-sales -l westeurope --tags dept=sales', portal: 'Same steps with dept = sales.', check: (s) => s.rg('rg-sales')?.tags.dept?.toLowerCase() === 'sales' },
      { text: 'Sales also wants a cost centre. Add **costcenter = 4100** to rg-sales.', cli: 'az group update -n rg-sales --tags dept=sales costcenter=4100', portal: 'Open rg-sales ➜ Tags ➜ add costcenter = 4100.', check: (s) => s.rg('rg-sales')?.tags.costcenter === '4100' },
      { text: 'List your resource groups as a **table** to check the result.', cli: 'az group list -o table', check: (s) => s.events.some((e) => e.type === 'cli' && e.data.path === 'group list') },
    ],
    wrap: 'Tags are name and value pairs on resources and resource groups. Cost Management can group and filter by tag, which is how companies split one Azure bill between teams. Tags on a resource group aren’t inherited by the resources inside unless a policy adds them.',
  },
  {
    id: 'vm-power-states',
    title: 'Restart, stop or deallocate?',
    icon: '🔌',
    level: 'Beginner',
    minutes: 7,
    start: 'shell',
    intro: 'Three buttons, three different bills. Walk a VM through restart, stop and deallocate, and learn which one actually stops the compute meter.',
    learn: ['Restart keeps the VM running', 'Stop (from the OS or CLI) can leave the VM allocated', 'Deallocate releases the hardware and stops compute charges'],
    topics: ['virtual-machines', 'consumption-based-model', 'compute-types', 'iaas'],
    tasks: [
      { text: 'Create **rg-power** and a VM named **app01**.', cli: 'az group create -n rg-power -l westeurope && az vm create -g rg-power -n app01 --image Ubuntu2204', portal: 'Create a resource ➜ Virtual machine.', check: (s) => ev(s, 'vm.create', (d) => eq(d.rg, 'rg-power') && eq(d.name, 'app01')) },
      { text: '**Restart** app01, as you would after patching.', cli: 'az vm restart -g rg-power -n app01', portal: 'Open app01 ➜ Restart.', check: (s) => ev(s, 'vm.restart', (d) => eq(d.name, 'app01')) },
      { text: '**Stop** app01 with az vm stop and read the warning about billing.', cli: 'az vm stop -g rg-power -n app01', check: (s) => ev(s, 'vm.stop', (d) => eq(d.name, 'app01')) },
      { text: 'Now **deallocate** it so compute billing really stops, then **start** it again.', cli: 'az vm deallocate -g rg-power -n app01 && az vm start -g rg-power -n app01', portal: 'Open app01 ➜ Stop, then Start.', check: (s) => ev(s, 'vm.deallocate', (d) => eq(d.name, 'app01')) && s.events.some((e) => e.type === 'vm.start' && eq(e.data.name, 'app01')) },
    ],
    wrap: 'Restart reboots a running VM. A stopped-but-allocated VM still holds its hardware, so compute is still billed. Deallocate releases it and the compute meter stops. When you start it again it may get a new public IP unless that IP is static.',
  },
  {
    id: 'governance-tour',
    title: 'Tour the governance and security tools',
    icon: '🛡️',
    level: 'Beginner',
    minutes: 6,
    start: 'portal',
    intro: 'The exam asks which tool does what. Open each one in the portal and connect the name to the screen: Policy, Defender for Cloud, Monitor, Advisor and Microsoft Entra ID.',
    learn: ['Azure Policy enforces rules', 'Defender for Cloud scores your security', 'Monitor collects metrics and logs', 'Advisor recommends improvements', 'Entra ID manages identities'],
    topics: ['azure-policy', 'microsoft-defender-for-cloud', 'azure-monitor', 'azure-advisor', 'microsoft-entra-id', 'governance', 'defense-in-depth', 'zero-trust', 'azure-portal', 'service-health-and-azure-status'],
    tasks: [
      { text: 'Open **Azure Policy**: rules that allow or deny what people create.', portal: 'Click Policy in the left menu.', check: (s) => ev(s, 'view', (d) => d.page === 'policy') },
      { text: 'Open **Microsoft Defender for Cloud** and find the secure score.', portal: 'Click Defender for Cloud.', check: (s) => ev(s, 'view', (d) => d.page === 'defender') },
      { text: 'Open **Azure Monitor**: metrics, logs and alerts.', portal: 'Click Monitor.', check: (s) => ev(s, 'view', (d) => d.page === 'monitor') },
      { text: 'Open **Azure Advisor**: personalised recommendations.', portal: 'Click Advisor.', check: (s) => ev(s, 'view', (d) => d.page === 'advisor') },
      { text: 'Open **Microsoft Entra ID**: users, groups and sign-in.', portal: 'Click Microsoft Entra ID.', check: (s) => ev(s, 'view', (d) => d.page === 'entra') },
    ],
    wrap: 'A quick way to remember them: Policy says what is allowed, Defender says how secure you are, Monitor says what is happening, Advisor says what to improve, and Entra ID says who you are.',
  },
  {
    id: 'cli-storage',
    title: 'Storage from the command line',
    icon: '💾',
    level: 'Intermediate',
    minutes: 8,
    start: 'shell',
    intro: 'Create, inspect, upgrade and remove a storage account without touching the portal. The same commands work in a real Cloud Shell.',
    learn: ['az storage account commands', 'Redundancy SKUs on the command line', 'Deleting a single resource vs a whole group'],
    topics: ['storage-accounts', 'storage-redundancy', 'cloud-shell-cli-powershell', 'blob-storage-and-tiers', 'files-queues-tables-disks', 'moving-files'],
    tasks: [
      { text: 'Create **rg-data** and a storage account with **Standard_LRS**.', cli: 'az group create -n rg-data -l northeurope && az storage account create -n stdata0412 -g rg-data --sku Standard_LRS', check: (s) => ev(s, 'storage.create', (d) => eq(d.rg, 'rg-data') && d.sku === 'Standard_LRS') },
      { text: 'Show it with **az storage account show** and find its SKU.', cli: 'az storage account show -n stdata0412 -g rg-data', check: (s) => s.events.some((e) => e.type === 'cli' && e.data.path === 'storage account show') },
      { text: 'Upgrade it to **Standard_GRS** for a copy in the paired region.', cli: 'az storage account update -n stdata0412 -g rg-data --sku Standard_GRS', check: (s) => ev(s, 'storage.sku', (d) => eq(d.rg, 'rg-data') && d.sku === 'Standard_GRS') },
      { text: 'Delete just the storage account, keeping the resource group.', cli: 'az storage account delete -n stdata0412 -g rg-data --yes', check: (s) => ev(s, 'storage.delete', (d) => eq(d.rg, 'rg-data')) },
    ],
    wrap: 'Everything in the portal has a CLI command, and scripts are repeatable where clicking isn’t. LRS keeps three copies in one datacenter, GRS adds three more in the paired region. Deleting one resource leaves the rest of the group alone.',
  },
  {
    id: 'service-models',
    title: 'IaaS, PaaS and SaaS side by side',
    icon: '🍕',
    level: 'Beginner',
    minutes: 6,
    start: 'shell',
    intro: 'Build one thing of each service model and see how much is left for you to manage: a VM (IaaS), a web app (PaaS) and a user in a SaaS tenant.',
    learn: ['What you manage with IaaS', 'What PaaS takes off your hands', 'Why SaaS leaves you only users and data'],
    topics: ['saas', 'iaas', 'paas', 'choosing-iaas-paas-saas', 'shared-responsibility-model'],
    tasks: [
      { text: 'Create a resource group named **rg-models**.', cli: 'az group create -n rg-models -l westeurope', check: (s) => !!s.rg('rg-models') },
      { text: '**IaaS:** create a Linux VM named **vm-iaas** in it. You patch its OS from now on.', cli: 'az vm create -g rg-models -n vm-iaas --image Ubuntu2204 --size Standard_B1s', check: (s) => ev(s, 'vm.create', (d) => eq(d.rg, 'rg-models')) },
      { text: '**PaaS:** create an App Service plan and a web app. Azure runs the OS and the runtime.', cli: 'az appservice plan create -g rg-models -n plan-paas --sku B1 && az webapp create -g rg-models -p plan-paas -n app-paas-0412', check: (s) => ev(s, 'webapp.create', (d) => eq(d.rg, 'rg-models')) },
      { text: '**SaaS:** add a user to your Microsoft 365 style tenant. Users and data are all you look after.', cli: 'az ad user create --display-name "Asha Rao" --user-principal-name asha@msdevbuild.onmicrosoft.com', check: (s) => ev(s, 'user.create') },
      { text: 'List what landed in **rg-models**. Count the extra pieces the VM brought with it.', cli: 'az resource list -g rg-models -o table', check: (s) => s.events.some((e) => e.type === 'cli' && e.data.path === 'resource list') },
    ],
    wrap: 'The VM came with a disk, a network card, a public IP and a security group, and all of them are yours to run. The web app is one resource. The SaaS user is just a name in a directory. Less to manage means less control, and that trade is the whole IaaS, PaaS, SaaS question.',
  },
  {
    id: 'serverless-function',
    title: 'Serverless: a function that runs on upload',
    icon: '⚡',
    level: 'Beginner',
    minutes: 6,
    start: 'shell',
    intro: 'Create a function app on the Consumption plan, drop a file into storage, and watch the function wake up, run and go back to sleep. No server to pick or patch.',
    learn: ['What serverless means in practice', 'Event triggers', 'Pay per execution'],
    topics: ['serverless', 'azure-functions', 'consumption-based-model', 'compute-types'],
    tasks: [
      { text: 'Create **rg-func** and a storage account for the function to use.', cli: 'az group create -n rg-func -l westeurope && az storage account create -n stfunc0412 -g rg-func --sku Standard_LRS', check: (s) => ev(s, 'storage.create', (d) => eq(d.rg, 'rg-func')) },
      { text: 'Create a function app on the **Consumption** plan.', cli: 'az functionapp create -g rg-func -n func-thumbs-0412 --storage-account stfunc0412 --consumption-plan-location westeurope --runtime node', check: (s) => ev(s, 'functionapp.create', (d) => eq(d.rg, 'rg-func')) },
      { text: 'Create a blob container named **uploads**.', cli: 'az storage container create --account-name stfunc0412 -n uploads', check: (s) => ev(s, 'container.create', (d) => d.name === 'uploads') },
      { text: 'Upload a photo. The upload is the event that triggers the function.', cli: 'az storage blob upload --account-name stfunc0412 -c uploads -n cat.jpg -f cat.jpg', check: (s) => ev(s, 'function.run') },
      { text: 'Read the function logs to see the run.', cli: 'az functionapp logs -g rg-func -n func-thumbs-0412', check: (s) => ev(s, 'function.logs') },
    ],
    wrap: 'You never chose a VM size or an OS. The function sat idle, ran once when the file arrived, and stopped. On the Consumption plan that single run costs a fraction of a cent, and an idle hour costs nothing. That is serverless: you bring code and an event, Azure brings everything else.',
  },
  {
    id: 'hybrid-arc',
    title: 'Hybrid cloud: manage an on-premises server',
    icon: '🛰️',
    level: 'Intermediate',
    minutes: 6,
    start: 'shell',
    intro: 'A server in your own datacenter can be managed from Azure. Connect it with Azure Arc, tag it like any Azure resource and put a policy on it.',
    learn: ['Hybrid and private cloud working together', 'What Azure Arc does', 'One set of governance rules everywhere'],
    topics: ['hybrid-cloud', 'private-cloud', 'azure-arc', 'governance'],
    tasks: [
      { text: 'Create a resource group named **rg-hybrid** to hold your on-premises servers.', cli: 'az group create -n rg-hybrid -l westeurope', check: (s) => !!s.rg('rg-hybrid') },
      { text: 'On the server **web-srv-01**, run the Arc agent to connect it to Azure.', cli: 'azcmagent connect --resource-group rg-hybrid --location westeurope --resource-name web-srv-01', check: (s) => ev(s, 'arc.connect', (d) => eq(d.rg, 'rg-hybrid')) },
      { text: 'List your Arc-enabled servers. It still lives in your datacenter.', cli: 'az connectedmachine list -o table', check: (s) => s.events.some((e) => e.type === 'cli' && e.data.path === 'connectedmachine list') },
      { text: 'Tag it **env = prod**, exactly as you would tag an Azure VM.', cli: 'az resource tag -g rg-hybrid -n web-srv-01 --tags env=prod owner=it', check: (s) => ev(s, 'res.tag', (d) => d.type === 'arc' && /^prod/i.test(d.tags?.env ?? '')) },
      { text: 'Assign the **require-tag** policy to **rg-hybrid** so every server needs an owner tag.', cli: 'az policy assignment create -n need-owner --policy require-tag --params tagName=owner --resource-group rg-hybrid', check: (s) => ev(s, 'policy.assign', (d) => /rg-hybrid/i.test(d.scope)) },
    ],
    wrap: 'The server never moved. Arc gave it an Azure identity, so tags, policy and monitoring now reach your own datacenter (a private cloud) as well as Azure (the public cloud). Running both under one set of rules is what makes a hybrid cloud manageable.',
  },
  {
    id: 'containers',
    title: 'Containers: ACI and AKS',
    icon: '☸️',
    level: 'Intermediate',
    minutes: 6,
    start: 'shell',
    intro: 'Run one container in seconds with Container Instances, then create a Kubernetes cluster for an app made of many containers and scale it.',
    learn: ['When ACI is enough', 'What AKS adds', 'Scaling nodes out and in'],
    topics: ['container-instances-and-aks', 'compute-types', 'scalability', 'elasticity'],
    tasks: [
      { text: 'Create a resource group named **rg-containers**.', cli: 'az group create -n rg-containers -l westeurope', check: (s) => !!s.rg('rg-containers') },
      { text: 'Run a single container with **Azure Container Instances**.', cli: 'az container create -g rg-containers -n hello-aci --image mcr.microsoft.com/azuredocs/aci-helloworld --ports 80', check: (s) => ev(s, 'aci.create', (d) => eq(d.rg, 'rg-containers')) },
      { text: 'Create an **AKS** cluster with 2 nodes for a bigger app.', cli: 'az aks create -g rg-containers -n aks-shop --node-count 2', check: (s) => ev(s, 'aks.create', (d) => eq(d.rg, 'rg-containers')) },
      { text: 'Sale day: scale the cluster **out** to 5 nodes.', cli: 'az aks scale -g rg-containers -n aks-shop --node-count 5', check: (s) => ev(s, 'aks.scale', (d) => d.to > d.from) },
      { text: 'Sale over: scale back **in** to 2 nodes and stop paying for the extra three.', cli: 'az aks scale -g rg-containers -n aks-shop --node-count 2', check: (s) => ev(s, 'aks.scale', (d) => d.to < d.from) },
    ],
    wrap: 'ACI is the quickest way to run one container: no cluster, billed by the second. AKS is for many containers that need orchestration, rolling updates and scaling. You only manage the nodes and your apps, because Azure runs the Kubernetes control plane for you.',
  },
  {
    id: 'build-network',
    title: 'Build a network: VNets, subnets and peering',
    icon: '🕸️',
    level: 'Intermediate',
    minutes: 8,
    start: 'shell',
    intro: 'Lay out a hub network with two subnets, guard one with a network security group, then add a second network and peer the two so they can talk privately.',
    learn: ['Address spaces and subnets', 'NSG allow rules', 'Peering works both ways'],
    topics: ['virtual-networks-and-subnets', 'vnet-peering', 'network-security-groups', 'virtual-wan'],
    tasks: [
      { text: 'Create **vnet-hub** (10.0.0.0/16) with a **web** subnet (10.0.1.0/24).', cli: 'az group create -n rg-net -l westeurope && az network vnet create -g rg-net -n vnet-hub --address-prefixes 10.0.0.0/16 --subnet-name web --subnet-prefixes 10.0.1.0/24', check: (s) => ev(s, 'vnet.create', (d) => eq(d.name, 'vnet-hub')) },
      { text: 'Add a **data** subnet (10.0.2.0/24). Try an overlapping range first if you want to see the error.', cli: 'az network vnet subnet create -g rg-net --vnet-name vnet-hub -n data --address-prefixes 10.0.2.0/24', check: (s) => ev(s, 'subnet.create', (d) => eq(d.vnet, 'vnet-hub') && eq(d.name, 'data')) },
      { text: 'Create an NSG and allow **HTTPS (443)** in.', cli: 'az network nsg create -g rg-net -n nsg-web && az network nsg rule create -g rg-net --nsg-name nsg-web -n allow-https --priority 100 --destination-port-ranges 443 --access Allow', check: (s) => ev(s, 'nsg.rule', (d) => d.port === '443' && /allow/i.test(d.access)) },
      { text: 'Create a second network, **vnet-spoke** (10.1.0.0/16).', cli: 'az network vnet create -g rg-net -n vnet-spoke --address-prefixes 10.1.0.0/16', check: (s) => ev(s, 'vnet.create', (d) => eq(d.name, 'vnet-spoke')) },
      { text: 'Peer them from **both** sides until the peering shows Connected.', cli: 'az network vnet peering create -g rg-net -n hub-to-spoke --vnet-name vnet-hub --remote-vnet vnet-spoke && az network vnet peering create -g rg-net -n spoke-to-hub --vnet-name vnet-spoke --remote-vnet vnet-hub', check: (s) => ev(s, 'vnet.peer', (d) => d.connected) },
    ],
    wrap: 'A VNet is your private address space in Azure, and subnets split it up without overlapping. NSGs decide which traffic gets in. Peering joins two VNets over Microsoft’s backbone, but only once both sides agree, and only if their address spaces don’t overlap. With dozens of networks, Virtual WAN does this hub-and-spoke wiring for you.',
  },
  {
    id: 'vpn-gateway',
    title: 'Connect the office with a VPN gateway',
    icon: '🚇',
    level: 'Intermediate',
    minutes: 5,
    start: 'shell',
    intro: 'Give your Azure network a VPN gateway so the office can reach it through an encrypted tunnel over the internet. Find out why the gateway needs its own subnet.',
    learn: ['Why GatewaySubnet exists', 'Site-to-site VPN', 'When ExpressRoute is the better choice'],
    topics: ['vpn-gateway', 'expressroute', 'hybrid-cloud', 'virtual-wan'],
    tasks: [
      { text: 'Create **vnet-office** (10.1.0.0/16) in **rg-hybridnet**.', cli: 'az group create -n rg-hybridnet -l westeurope && az network vnet create -g rg-hybridnet -n vnet-office --address-prefixes 10.1.0.0/16', check: (s) => ev(s, 'vnet.create', (d) => eq(d.name, 'vnet-office')) },
      { text: 'Add a subnet named exactly **GatewaySubnet**. Try the gateway first if you want to see why.', cli: 'az network vnet subnet create -g rg-hybridnet --vnet-name vnet-office -n GatewaySubnet --address-prefixes 10.1.255.0/27', check: (s) => ev(s, 'subnet.create', (d) => d.name === 'GatewaySubnet') },
      { text: 'Create the VPN gateway.', cli: 'az network vnet-gateway create -g rg-hybridnet -n vpngw-office --vnet vnet-office --gateway-type Vpn --sku VpnGw1', check: (s) => ev(s, 'vpngw.create', (d) => eq(d.rg, 'rg-hybridnet')) },
      { text: 'List the group and look at the monthly cost in the top bar. Gateways bill by the hour.', cli: 'az resource list -g rg-hybridnet -o table', check: (s) => ev(s, 'vpngw.create') && s.events.some((e) => e.type === 'cli' && e.data.path === 'resource list') },
    ],
    wrap: 'A VPN gateway encrypts traffic between your office and Azure, but it still travels over the public internet. When you need a private, dedicated line with steadier speed, that’s ExpressRoute: same idea, no internet in the path, ordered through a connectivity provider.',
  },
  {
    id: 'dns-private-endpoint',
    title: 'DNS and private endpoints',
    icon: '🔒',
    level: 'Intermediate',
    minutes: 8,
    start: 'shell',
    intro: 'Host a domain in Azure DNS and point a name at an IP. Then take a storage account off the public internet with a private endpoint and watch its name resolve to a private address.',
    learn: ['DNS zones and A records', 'Public vs private endpoints', 'Why name resolution changes'],
    topics: ['azure-dns', 'public-and-private-endpoints', 'defense-in-depth'],
    tasks: [
      { text: 'Create **rg-dns** and a DNS zone for **learn-azure-0412.com**.', cli: 'az group create -n rg-dns -l westeurope && az network dns zone create -g rg-dns -n learn-azure-0412.com', check: (s) => ev(s, 'dns.zone') },
      { text: 'Add an A record so **www** points to 20.50.10.5.', cli: 'az network dns record-set a add-record -g rg-dns -z learn-azure-0412.com -n www --ipv4-address 20.50.10.5', check: (s) => ev(s, 'dns.record', (d) => d.name === 'www') },
      { text: 'Look the name up.', cli: 'nslookup www.learn-azure-0412.com', check: (s) => ev(s, 'dns.lookup', (d) => d.found && /^www\./.test(d.host)) },
      { text: 'Create a storage account and a VNet with a **data** subnet.', cli: 'az storage account create -n stprivate0412 -g rg-dns --sku Standard_LRS && az network vnet create -g rg-dns -n vnet-app --address-prefixes 10.2.0.0/16 --subnet-name data --subnet-prefixes 10.2.1.0/24', check: (s) => ev(s, 'storage.create', (d) => eq(d.rg, 'rg-dns')) && ev(s, 'vnet.create', (d) => eq(d.rg, 'rg-dns')) },
      { text: 'Give the storage account a **private endpoint** in that subnet.', cli: 'az network private-endpoint create -g rg-dns -n pe-stprivate --vnet-name vnet-app --subnet data --private-connection-resource-id stprivate0412 --group-id blob --connection-name pe-conn', check: (s) => ev(s, 'pe.create') },
      { text: 'Turn off public access, then look up the storage name again.', cli: 'az storage account update -n stprivate0412 -g rg-dns --public-network-access Disabled && nslookup stprivate0412.blob.core.windows.net', check: (s) => ev(s, 'storage.public', (d) => d.value === 'Disabled') && ev(s, 'dns.lookup', (d) => d.private) },
    ],
    wrap: 'Azure DNS answers for your domain on Microsoft’s name servers. A public endpoint is reachable from the internet; a private endpoint gives the service an IP inside your VNet, so the same name now resolves to 10.2.1.x and traffic never leaves your network. Turning public access off closes the other door.',
  },
  {
    id: 'identity-access',
    title: 'Users, guests and least privilege',
    icon: '🪪',
    level: 'Intermediate',
    minutes: 8,
    start: 'shell',
    intro: 'Create a user in Microsoft Entra ID, put them in a group, give the group read-only access to one resource group, then sign in as them and see what they can’t do. Finish by inviting a partner as a guest.',
    learn: ['Users and groups in Entra ID', 'RBAC roles and scopes', 'B2B guests'],
    topics: ['microsoft-entra-id', 'azure-rbac', 'external-identities', 'zero-trust'],
    tasks: [
      { text: 'Create the user **Ben Clark**.', cli: 'az ad user create --display-name "Ben Clark" --user-principal-name ben@msdevbuild.onmicrosoft.com --password "Practice-only-1"', check: (s) => ev(s, 'user.create', (d) => /^ben@/i.test(d.upn)) },
      { text: 'Create the group **support-team** and add Ben to it.', cli: 'az ad group create --display-name support-team --mail-nickname support && az ad group member add --group support-team --member-id ben@msdevbuild.onmicrosoft.com', check: (s) => ev(s, 'group.member', (d) => /^ben@/i.test(d.upn)) },
      { text: 'Give the group **Reader** on **rg-support** only.', cli: 'az group create -n rg-support -l westeurope && az role assignment create --assignee support-team --role Reader --resource-group rg-support', check: (s) => ev(s, 'role.assign', (d) => d.role === 'Reader' && /rg-support/i.test(d.scope)) },
      { text: 'Sign in as Ben and try to create a resource group. It should be refused.', cli: 'az login -u ben@msdevbuild.onmicrosoft.com && az group create -n rg-ben-test -l westeurope', check: (s) => ev(s, 'rbac.denied') },
      { text: 'Sign out to go back to your own Owner account.', cli: 'az logout', check: (s) => ev(s, 'rbac.denied') && (s as World).current === ME },
      { text: 'Invite a partner, **maya@fabrikam.com**, as a guest.', cli: 'az ad guest invite --email maya@fabrikam.com', check: (s) => ev(s, 'guest.invite') },
    ],
    wrap: 'Entra ID says who someone is; RBAC says what they can do and where. Giving a group the smallest role at the smallest scope is least privilege, one of the Zero Trust rules. Guests sign in with their own company account, so you never manage a password for them.',
  },
  {
    id: 'conditional-access',
    title: 'Conditional Access: when to ask for MFA',
    icon: '🚦',
    level: 'Intermediate',
    minutes: 6,
    start: 'shell',
    intro: 'Write if-then sign-in rules: ask for MFA outside the office, block personal devices from unknown places, and test each rule with what-if before anyone gets locked out.',
    learn: ['Signals, decisions and enforcement', 'MFA as a second factor', 'Testing with what-if'],
    topics: ['conditional-access', 'authentication-methods', 'zero-trust'],
    tasks: [
      { text: 'Create the user **Ravi Iyer** to test with.', cli: 'az ad user create --display-name "Ravi Iyer" --user-principal-name ravi@msdevbuild.onmicrosoft.com', check: (s) => ev(s, 'user.create', (d) => /^ravi@/i.test(d.upn)) },
      { text: 'Create a policy: everyone signing in **outside the office** must use **MFA**.', cli: 'az ad conditional-access create -n mfa-outside-office --users all --location outside-office --grant mfa', check: (s) => ev(s, 'ca.create', (d) => d.grant === 'mfa') },
      { text: 'What-if: Ravi signs in **from the office**.', cli: 'az ad conditional-access what-if --user ravi --location office', check: (s) => ev(s, 'ca.whatif', (d) => d.location === 'office' && d.decision === 'Allow') },
      { text: 'What-if: Ravi signs in **from home**.', cli: 'az ad conditional-access what-if --user ravi --location home', check: (s) => ev(s, 'ca.whatif', (d) => d.location === 'home' && d.decision === 'Require MFA') },
      { text: 'Add a stricter rule: **block** personal devices outside the office, then test from an unknown country.', cli: 'az ad conditional-access create -n block-personal-away --users all --location outside-office --device personal --grant block && az ad conditional-access what-if --user ravi --location unknown-country --device personal', check: (s) => ev(s, 'ca.whatif', (d) => d.decision === 'Block access') },
    ],
    wrap: 'Conditional Access reads signals (who, where, which device) and makes a decision: allow, ask for MFA, or block. MFA turns a stolen password into a useless one. Testing with what-if first is how you avoid locking out the whole company on a Monday morning.',
  },
  {
    id: 'policy-guardrails',
    title: 'Management groups and policy guardrails',
    icon: '🏛️',
    level: 'Intermediate',
    minutes: 7,
    start: 'shell',
    intro: 'Build a small management group tree, move your subscription into it, and set one rule at the top: resources may only go to Europe. Then try to break it.',
    learn: ['Management groups above subscriptions', 'Policy inheritance', 'Deny effects in action'],
    topics: ['management-groups', 'azure-policy', 'management-hierarchy', 'governance', 'subscriptions'],
    tasks: [
      { text: 'Create **mg-corp** and a child group **mg-prod** under it.', cli: 'az account management-group create -n mg-corp && az account management-group create -n mg-prod --parent mg-corp', check: (s) => ev(s, 'mg.create', (d) => eq(d.name, 'mg-prod') && eq(d.parent, 'mg-corp')) },
      { text: 'Move your subscription under **mg-prod**.', cli: 'az account management-group subscription add -n mg-prod --subscription "Learning subscription"', check: (s) => ev(s, 'mg.sub', (d) => eq(d.mg, 'mg-prod')) },
      { text: 'Assign **allowed-locations** (West Europe, North Europe) at **mg-corp**, two levels up.', cli: 'az policy assignment create -n eu-only --policy allowed-locations --params locations=westeurope,northeurope --scope /providers/Microsoft.Management/managementGroups/mg-corp', check: (s) => ev(s, 'policy.assign', (d) => /^mg\/mg-corp$/i.test(d.scope)) },
      { text: 'Try to create a storage account in **East US**. Policy should deny it.', cli: 'az group create -n rg-us -l eastus && az storage account create -n stus0412 -g rg-us', check: (s) => ev(s, 'policy.deny') },
      { text: 'Create it in **West Europe** instead.', cli: 'az storage account create -n steu0412 -g rg-us -l westeurope', check: (s) => ev(s, 'policy.deny') && s.res.some((r) => r.type === 'storage' && r.location === 'westeurope' && eq(r.rg, 'rg-us')) },
    ],
    wrap: 'A policy set on a management group flows down to every subscription, resource group and resource beneath it, so one assignment covers the whole company. The resource group itself was allowed in East US (it only holds metadata), but the storage account inside it wasn’t.',
  },
  {
    id: 'bicep-deploy',
    title: 'Infrastructure as code with Bicep',
    icon: '📜',
    level: 'Intermediate',
    minutes: 6,
    start: 'shell',
    intro: 'Read a short Bicep file, preview what it would create, deploy it, then deploy it again and see that nothing changes. Resource Manager does the work every time.',
    learn: ['Declarative templates', 'What-if previews', 'Idempotent deployments'],
    topics: ['infrastructure-as-code', 'azure-resource-manager', 'cloud-shell-cli-powershell'],
    tasks: [
      { text: 'Read the template.', cli: 'cat main.bicep', check: (s) => ev(s, 'bicep.view') },
      { text: 'Create **rg-iac** and preview the deployment with **what-if**.', cli: 'az group create -n rg-iac -l westeurope && az deployment group what-if -g rg-iac --template-file main.bicep', check: (s) => ev(s, 'deploy.whatif', (d) => d.changes > 0) },
      { text: 'Deploy it.', cli: 'az deployment group create -g rg-iac --template-file main.bicep', check: (s) => ev(s, 'deploy.create', (d) => d.created > 0) },
      { text: 'Deploy the same file again. Count how many resources it creates this time.', cli: 'az deployment group create -g rg-iac --template-file main.bicep', check: (s) => ev(s, 'deploy.create', (d) => d.created === 0) },
      { text: 'List what the template built.', cli: 'az resource list -g rg-iac -o table', check: (s) => ev(s, 'deploy.create') && s.events.some((e) => e.type === 'cli' && e.data.path === 'resource list') },
    ],
    wrap: 'The Bicep file says what should exist, not the steps to get there. Resource Manager compares it with what’s already there and only creates the difference, so a second run does nothing. That’s why teams keep templates in Git: every environment comes out the same.',
  },
  {
    id: 'monitor-alerts',
    title: 'Monitor: alerts, logs and a budget',
    icon: '📈',
    level: 'Intermediate',
    minutes: 8,
    start: 'shell',
    intro: 'Watch a VM with Azure Monitor: set a CPU alert, push the CPU up until it fires, query the logs with KQL, and put a budget on the subscription.',
    learn: ['Metric alerts', 'Log Analytics and KQL', 'Budgets in Cost Management'],
    topics: ['azure-monitor', 'cost-management', 'azure-advisor', 'service-health-and-azure-status'],
    tasks: [
      { text: 'Create **rg-mon** and a VM named **vm-web**.', cli: 'az group create -n rg-mon -l westeurope && az vm create -g rg-mon -n vm-web --image Ubuntu2204 --size Standard_B1s', check: (s) => ev(s, 'vm.create', (d) => eq(d.rg, 'rg-mon')) },
      { text: 'Create a Log Analytics workspace.', cli: 'az monitor log-analytics workspace create -g rg-mon -n law-mon', check: (s) => ev(s, 'law.create') },
      { text: 'Alert when average CPU goes above **80%**.', cli: 'az monitor metrics alert create -g rg-mon -n cpu-high --scopes vm-web --condition "avg Percentage CPU > 80"', check: (s) => ev(s, 'alert.create') },
      { text: 'Put the VM under load and watch the alert fire.', cli: 'az vm run-command invoke -g rg-mon -n vm-web --command-id RunShellScript --scripts "stress --cpu 4"', check: (s) => ev(s, 'alert.fired') },
      { text: 'Query performance data with KQL.', cli: 'az monitor log-analytics query -w law-mon --analytics-query "Perf | take 10"', check: (s) => ev(s, 'kql') },
      { text: 'Create a monthly budget so you hear about overspending early.', cli: 'az consumption budget create --budget-name monthly-cap --amount 20 --time-grain Monthly', check: (s) => ev(s, 'budget.create') },
    ],
    wrap: 'Metrics are numbers over time and alerts act on them. Logs land in a Log Analytics workspace, where KQL lets you ask questions. Budgets don’t stop spending, they warn you at 50, 80 and 100 percent. For problems on Microsoft’s side, Service Health is the place to look.',
  },
  {
    id: 'migrate-databox',
    title: 'Move to Azure: Migrate and Data Box',
    icon: '🚚',
    level: 'Beginner',
    minutes: 6,
    start: 'shell',
    intro: 'Discover the servers in an on-premises datacenter, assess them, move one to Azure, then order a Data Box for 60 TB of archives that would take weeks to upload.',
    learn: ['Discover, assess, migrate', 'Right-sizing from real usage', 'Offline transfer with Data Box'],
    topics: ['azure-migrate-and-data-box', 'moving-files', 'on-premises-vs-cloud'],
    tasks: [
      { text: 'Discover the on-premises servers.', cli: 'az migrate discover', check: (s) => ev(s, 'migrate.discover') },
      { text: 'Assess them for Azure. Compare cores with the recommended sizes.', cli: 'az migrate assess', check: (s) => ev(s, 'migrate.assess') },
      { text: 'Migrate **web-srv-01** into **rg-migrated**.', cli: 'az group create -n rg-migrated -l westeurope && az migrate server -n web-srv-01 -g rg-migrated', check: (s) => ev(s, 'migrate.server') },
      { text: 'Order a Data Box for **60 TB** of archives.', cli: 'az databox job create -n archive-move --size-tb 60', check: (s) => ev(s, 'databox.order') },
      { text: 'Follow the box through all five steps until the data is in Azure.', cli: 'az databox job advance -n archive-move && az databox job advance -n archive-move && az databox job advance -n archive-move && az databox job advance -n archive-move && az databox job advance -n archive-move', check: (s) => ev(s, 'databox.complete') },
    ],
    wrap: 'Azure Migrate finds your servers, sizes them from real usage (a 4-core server idling at 18% doesn’t need 4 cores in Azure) and moves them. When the data is too big for the network, Data Box ships it: you copy, send the device back, and Microsoft uploads and wipes it.',
  },
  ...AI_LABS,
  ...DEV_LABS,
  ...ADMIN_LABS,
  ...SEC_LABS,
  ...ARCH_LABS,
  ...AGENT_LABS,
  ...MULTI_LABS,
  ...MLOPS_LABS,
  ...CHALLENGES,
  ...GH_LABS,
];

export const SANDBOX: Lab = {
  id: 'sandbox',
  title: 'Free sandbox',
  icon: '🎛️',
  level: 'Beginner',
  minutes: 0,
  start: 'portal',
  intro: 'No tasks, no rules. Create anything, break anything, and explore the portal and Cloud Shell freely. Nothing here costs real money.',
  learn: [],
  topics: [],
  tasks: [],
  wrap: '',
};

export const ALL_LABS = [...LABS, SANDBOX, GH_SANDBOX];
/** The free sandbox for an exam: the Azure portal one, or the Copilot terminal for GitHub exams. */
export const sandboxFor = (exam: string): Lab => (exam.startsWith('gh-') ? GH_SANDBOX : SANDBOX);
/** Guided labs for one exam (the sandbox is shared). */
export const labsForExam = (exam: string) => LABS.filter((l) => (l.exam ?? 'az-900') === exam);
export const labsForTopic = (slug: string) => LABS.filter((l) => l.topics.includes(slug));
