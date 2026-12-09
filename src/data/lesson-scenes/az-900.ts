import type { SceneSpec } from '@msdevbuild/config/scenes';

/**
 * AZ-900: one stick-figure scene per lesson, shown under "Explain it like I'm 10"
 * (components/mdx/Eli10.astro). Key = <cert>/<module>/<lesson slug>.
 * Templates and their data: @msdevbuild/config src/scenes.ts.
 * Lessons with a hand-made <StickScene> in their MDX (scalability) are not listed.
 */
const CA = 'az-900/cloud-concepts/';
const AS = 'az-900/azure-architecture-and-services/';
const MG = 'az-900/management-and-governance/';

export const AZ900_SCENES: Record<string, SceneSpec> = {
  /* ------------------------------------------------------ cloud concepts */
  [`${CA}what-is-cloud-computing`]: { scene: 'az-cloud-power', caption: 'Like electricity: plug in, the meter counts, and you pay only for what you used.' },
  [`${CA}what-is-microsoft-azure`]: { scene: 'az-azure-shop', caption: 'Azure lends you computers, storage, networks and AI, and you give them back when done.' },
  [`${CA}why-companies-use-cloud`]: { scene: 'az-why-cloud', caption: 'Rent chairs for the party day instead of buying 200 and storing them all year.' },
  [`${CA}on-premises-vs-cloud`]: { scene: 'az-onprem-cloud', caption: 'Move the app to the cloud: no servers to buy or refresh, just a monthly bill.' },
  [`${CA}capex-vs-opex`]: { scene: 'az-capex-opex', caption: 'CapEx pays a big amount up front; OpEx pays a little each month for what you use.' },
  [`${CA}consumption-based-model`]: { scene: 'az-consumption', caption: 'Like a water meter: a busy month costs more, a holiday month almost nothing.' },
  [`${CA}cloud-pricing-models`]: { scene: 'az-pricing', caption: 'Pay per game, buy a season pass, or take a spare lane that may be bumped: three ways to pay.' },
  [`${CA}public-cloud`]: { scene: 'az-public-cloud', caption: 'Like a public pool: the provider runs it, many customers share it, each in their own lane.' },
  [`${CA}private-cloud`]: { scene: 'az-private-cloud', caption: 'Like a pool in your own garden: only your organisation gets in, and you look after it.' },
  [`${CA}hybrid-cloud`]: { scene: 'az-hybrid', caption: 'Keep some things at home (on-premises) and borrow more from the library (the cloud).' },
  [`${CA}iaas`]: { scene: 'az-iaas', caption: 'Like renting an empty flat: the provider owns the building, you bring the OS, apps and data.' },
  [`${CA}paas`]: { scene: 'az-paas', caption: 'Like a lab that is already set up: you walk in and just do your experiment (your app).' },
  [`${CA}saas`]: { scene: 'az-saas', caption: 'Like pizza delivery: no ingredients, no oven, no washing up. Just use it.' },
  [`${CA}choosing-iaas-paas-saas`]: { scene: 'az-choose-model', caption: 'From on-premises to SaaS you do less and the provider does more: convenience versus control.' },
  [`${CA}shared-responsibility-model`]: { scene: 'az-shared-resp', caption: 'Microsoft secures the building; you always look after your own data and who can access it.' },
  [`${CA}high-availability`]: { scene: 'az-cc-batch4/az-ha-bulbs', caption: 'Many bulbs: one breaks and the room stays bright. Copies keep your app up.' },
  [`${CA}elasticity`]: { scene: 'az-cc-batch4/az-elastic-band', caption: 'Like a rubber band: it stretches as load grows and shrinks back on its own.' },
  [`${CA}reliability`]: { scene: 'az-cc-batch4/az-reliable-copies', caption: 'Keep copies elsewhere: when the laptop dies, you open the backup and carry on.' },
  [`${CA}predictability`]: { scene: 'az-cc-batch4/az-predict-money', caption: 'Steady, known amounts let you plan: three weeks of pocket money buys the game.' },
  [`${CA}security`]: { scene: 'az-cc-batch4/az-security-vault', caption: 'A bank vault protects far better than a piggy bank. The cloud adds that protection.' },
  [`${CA}governance`]: { scene: 'az-cc-batch4/az-governance-door', caption: 'Rules Azure enforces: the door only opens when you follow the rule.' },
  [`${CA}manageability`]: { scene: 'az-cc-batch4/az-manage-panel', caption: 'Manage everything from one panel: build, watch for alerts and fix.' },
  [`${CA}serverless`]: { scene: 'az-cc-batch4/az-serverless-lights', caption: 'Lights that switch on only when someone passes: you pay only while it runs.' },

  /* ------------------------------------------- architecture and services */
  [`${AS}regions-and-region-pairs`]: { scene: 'az-arch-a/az-regions-pizza', caption: 'Order from the nearest kitchen and it arrives hot; each kitchen has a partner for disasters.' },
  [`${AS}availability-zones`]: { scene: 'az-zones', caption: 'A storm takes out Zone 2, and the app keeps running in Zones 1 and 3.' },
  [`${AS}datacenters`]: { scene: 'az-arch-a/az-datacenter', caption: 'A guarded building full of racks, with its own power and cooling.' },
  [`${AS}resources-and-resource-groups`]: { scene: 'az-arch-a/az-rg-bag', caption: 'Resources go into one bag, so you manage or delete them together.' },
  [`${AS}subscriptions`]: { scene: 'az-arch-a/az-sub-plans', caption: 'Like family phone plans: each subscription has its own bill; the owner can see them all.' },
  [`${AS}management-groups`]: { scene: 'az-arch-a/az-mg-rules', caption: 'Set a rule once on the management group and every subscription below follows it.' },
  [`${AS}management-hierarchy`]: { scene: 'az-arch-a/az-hierarchy-dolls', caption: 'Like nesting dolls: a sticker on the biggest doll shows on every doll inside.' },
  [`${AS}virtual-machines`]: { scene: 'az-arch-a/az-vm-split', caption: 'One physical server splits into several virtual machines; Azure lends you one.' },
  [`${AS}vm-scale-sets-and-availability-sets`]: { scene: 'az-arch-a/az-scaleset-bakery', caption: 'More bakers when the queue is long, fewer when it is quiet: a scale set adds and removes VMs.' },
  [`${AS}azure-virtual-desktop`]: { scene: 'az-arch-b/az-avd-stream', caption: 'The desktop runs in Azure and streams to your device, like streaming a cartoon.' },
  [`${AS}container-instances-and-aks`]: { scene: 'az-arch-b/az-containers-lunch', caption: 'One lunchbox now (ACI), more as people come (Container Apps), a whole kitchen managed (AKS).' },
  [`${AS}azure-functions`]: { scene: 'az-arch-b/az-func-doorbell', caption: 'Like a doorbell: it runs once when pressed and costs nothing while it waits.' },
  [`${AS}app-service`]: { scene: 'az-arch-b/az-appservice-stall', caption: 'Like a market stall: the market gives the roof and table, you bring your website.' },
  [`${AS}compute-types`]: { scene: 'az-arch-b/az-compute-homes', caption: 'A VM is a whole house, a container a caravan, a function a pop-up tent.' },
  [`${AS}virtual-networks-and-subnets`]: { scene: 'az-arch-b/az-vnet-school', caption: 'A VNet is the school building, subnets are classrooms, and outsiders meet the guard.' },
  [`${AS}vnet-peering`]: { scene: 'az-arch-b/az-peering-gate', caption: 'Peering is a private gate between two gardens, off the busy street.' },
  [`${AS}vpn-gateway`]: { scene: 'az-arch-b/az-vpn-box', caption: 'A VPN sends your data in a locked box over public roads; only you hold the key.' },
  [`${AS}expressroute`]: { scene: 'az-arch-c/az-expressroute-road', caption: 'VPN uses the public motorway; ExpressRoute is your own private road to Microsoft.' },
  [`${AS}azure-dns`]: { scene: 'az-arch-c/az-dns-contacts', caption: 'Like your contacts app: type a name, DNS finds the number (IP address).' },
  [`${AS}virtual-wan`]: { scene: 'az-arch-c/az-vwan-station', caption: 'One central station connects every branch, VNet and remote user.' },
  [`${AS}network-security-groups`]: { scene: 'az-arch-c/az-nsg-bouncer', caption: 'The bouncer checks the guest list from the top; the first matching rule wins.' },
  [`${AS}public-and-private-endpoints`]: { scene: 'az-arch-c/az-endpoints-doors', caption: 'Close the street door; reach the service through a private door from inside your network.' },
  [`${AS}load-balancer-application-gateway-front-door`]: { scene: 'az-arch-c/az-lb-appgw', caption: 'Application Gateway reads each request and sends it to the right servers.' },
  [`${AS}storage-accounts`]: { scene: 'az-arch-c/az-storage-lockers', caption: 'One storage account, four lockers: blobs, files, queues and tables.' },
  [`${AS}storage-redundancy`]: { scene: 'az-arch-c/az-redundancy-copies', caption: 'More copies, further apart: LRS, then ZRS, then GRS survives a whole region going down.' },
  [`${AS}blob-storage-and-tiers`]: { scene: 'az-arch-d/az-blob-tiers', caption: 'As a file gets older it moves to cheaper tiers: Hot, Cool, Cold, then Archive.' },
  [`${AS}files-queues-tables-disks`]: { scene: 'az-arch-d/az-storage-types', caption: 'Files: a shared cupboard. Queues: an in-tray. Tables: a register. Disks: drives in a VM.' },
  [`${AS}moving-files`]: { scene: 'az-arch-d/az-filesync-twins', caption: 'File Sync keeps a folder and its twin in Azure Files the same, both ways.' },
  [`${AS}azure-migrate-and-data-box`]: { scene: 'az-arch-d/az-migrate-move', caption: 'Migrate lists and plans the move; Data Box carries the heavy data by van.' },
  [`${AS}azure-databases`]: { scene: 'az-arch-d/az-db-shelves', caption: 'From your own shelf (SQL on a VM) to one the library runs for you (SQL Database).' },
  [`${AS}microsoft-entra-id`]: { scene: 'az-arch-d/az-entra-card', caption: 'Show your ID once, and every door you are allowed through opens.' },
  [`${AS}authentication-methods`]: { scene: 'az-arch-d/az-auth-mfa', caption: 'MFA needs the password and the badge; the password alone stays outside.' },
  [`${AS}external-identities`]: { scene: 'az-arch-d/az-guest-sticker', caption: 'Guests sign in with their own account and get a visitor sticker for allowed rooms.' },
  [`${AS}conditional-access`]: { scene: 'az-arch-d/az-ca-gate', caption: 'A smart gate: allow, ask for MFA, or block, depending on who, when and which device.' },
  [`${AS}azure-rbac`]: { scene: 'az-arch-d/az-rbac-keys', caption: 'Owner opens every door, Contributor their own room, Reader only looks in.' },
  [`${AS}zero-trust`]: { scene: 'az-arch-d/az-zero-trust', caption: 'Verify at every door, every time, even inside the building.' },
  [`${AS}defense-in-depth`]: { scene: 'az-arch-d/az-defense-layers', caption: 'Layer after layer, so an attacker is stopped before reaching the treasure.' },
  [`${AS}microsoft-defender-for-cloud`]: { scene: 'az-arch-d/az-defender-checkup', caption: 'A check-up for your cloud: a score, a list of fixes and an alarm when something is wrong.' },

  /* ------------------------------------------- management and governance */
  [`${MG}factors-affecting-cost`]: { scene: 'az-mgmt/az-cost-bill', caption: 'Like a phone bill: size, hours, region, data out and anything you forgot all add up.' },
  [`${MG}pricing-calculator`]: { scene: 'az-mgmt/az-pricing-basket', caption: 'Fill a basket, change sizes, see the monthly total. Nothing is bought yet.' },
  [`${MG}tco-calculator`]: { scene: 'az-mgmt/az-tco-puppy', caption: 'A server costs far more than its price: power, cooling, space and staff. TCO counts it all.' },
  [`${MG}cost-management`]: { scene: 'az-mgmt/az-cost-tracker', caption: 'Track spending against a budget and get an alert before you run out.' },
  [`${MG}resource-tags`]: { scene: 'az-mgmt/az-tags-stickers', caption: 'Name stickers on resources let you sort them by owner or who pays.' },
  [`${MG}microsoft-purview`]: { scene: 'az-mgmt/az-purview-librarian', caption: 'A librarian for your data: it scans every shelf, catalogues it and labels the secret ones.' },
  [`${MG}azure-policy`]: { scene: 'az-mgmt/az-policy-robot', caption: 'A robot monitor that stops rule-breakers and notes who broke the rule before.' },
  [`${MG}resource-locks`]: { scene: 'az-mgmt/az-lock-cap', caption: 'A safety cap: you cannot delete by accident; remove the lock on purpose first.' },
  [`${MG}azure-portal`]: { scene: 'az-mgmt/az-portal-panel', caption: 'A control panel: click to create resources and see how they are doing.' },
  [`${MG}cloud-shell-cli-powershell`]: { scene: 'az-mgmt/az-cli-robot', caption: 'Written commands make a robot draw the same result perfectly every time.' },
  [`${MG}azure-arc`]: { scene: 'az-mgmt/az-arc-remote', caption: 'One remote for servers everywhere: your datacenter, other clouds and the edge.' },
  [`${MG}azure-resource-manager`]: { scene: 'az-mgmt/az-arm-chef', caption: 'Every order, from portal, CLI or template, goes to the same chef and comes out the same.' },
  [`${MG}infrastructure-as-code`]: { scene: 'az-mgmt/az-iac-lego', caption: 'Like LEGO instructions: build the same thing every time, and rebuild it in minutes.' },
  [`${MG}azure-advisor`]: { scene: 'az-mgmt/az-advisor-coach', caption: 'A coach who watches your setup and suggests fixes for cost, security and more.' },
  [`${MG}service-health-and-azure-status`]: { scene: 'az-mgmt/az-health-weather', caption: 'National weather, your town\'s forecast, and your own window: global, your services, your VM.' },
  [`${MG}azure-monitor`]: { scene: 'az-mgmt/az-monitor-tracker', caption: 'A fitness tracker for your cloud: metrics, logs, and a buzz when something is wrong.' },
  [`${MG}slas-and-service-lifecycle`]: { scene: 'az-mgmt/az-sla-release', caption: 'Preview is the beta; general availability comes with support and an SLA promise.' },
};
