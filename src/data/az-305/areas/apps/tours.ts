/**
 * AZ-305 "apps" walkthroughs: the portal screens where each compute and
 * application design choice is actually made. Screens are simplified, prices
 * are left out, and nothing talks to Azure. Ids start arc-.
 */
import { find, list, wizard, wiz, done, proj, summary, resOf, form, note, tbl, code, sel, txt, ro, pane, type Tour, type Menu } from '../../../az-104/tour-kit';

const RG = 'rg-arc-prod';
const IAM = 'Access control (IAM)';

const PLAN_MENU: Menu = ['Overview', IAM, ['Settings', ['Scale up (App Service plan)', 'Scale out (App Service plan)', 'Apps']]];
const plan = resOf({ title: 'plan-contoso-web', type: 'App Service plan', i: 'plan', menu: PLAN_MENU, crumbs: [RG], ess: [['Pricing plan', 'Premium v3 P1V3'], ['Instance count', '2'], ['Operating system', 'Linux']] });
const CA_MENU: Menu = ['Overview', IAM, ['Application', ['Revisions and replicas', 'Containers', 'Scale']], ['Settings', ['Ingress', 'Secrets']]];
const ca = resOf({ title: 'ca-orders-api', type: 'Container App', i: 'capps', menu: CA_MENU, crumbs: [RG], cmds: ['Stop', 'Delete', 'Refresh'], ess: [['Environment', 'cae-contoso'], ['Application Url', 'https://ca-orders-api.example.azurecontainerapps.io'], ['Revision mode', 'Multiple']] });
const FUNC_MENU: Menu = ['Overview', IAM, ['Functions', ['Functions']], ['Settings', ['Scale and concurrency', 'Environment variables']], ['Networking', ['Networking']]];
const func = resOf({ title: 'func-contoso-ingest', type: 'Function App', i: 'func', menu: FUNC_MENU, crumbs: [RG], ess: [['Plan', 'Flex Consumption'], ['Runtime', 'Python'], ['Instance memory', '2048 MB']] });
const BATCH_MENU: Menu = ['Overview', IAM, ['Features', ['Pools', 'Jobs', 'Job schedules']], ['Settings', ['Keys', 'Quotas', 'Properties']]];
const batch = resOf({ title: 'batchcontoso', type: 'Batch account', i: 'vmss', menu: BATCH_MENU, crumbs: [RG], ess: [['Pool allocation mode', 'Batch service'], ['Account endpoint', 'batchcontoso.eastus.batch.azure.com'], ['Location', 'East US']] });
const SB_MENU: Menu = ['Overview', IAM, ['Entities', ['Queues', 'Topics']], ['Settings', ['Scale', 'Networking', 'Geo-Recovery']]];
const sb = resOf({ title: 'sb-contoso-orders', type: 'Service Bus Namespace', i: 'bus', menu: SB_MENU, crumbs: [RG], cmds: ['+ Queue', '+ Topic', 'Delete'], ess: [['Pricing tier', 'Standard'], ['Status', 'Active'], ['Host name', 'sb-contoso-orders.servicebus.windows.net']] });
const EG_MENU: Menu = ['Overview', IAM, ['Settings', ['Networking', 'Identity']], ['Entities', ['Event Subscriptions']]];
const eg = resOf({ title: 'evgt-orders', type: 'Event Grid Topic', i: 'evgrid', menu: EG_MENU, crumbs: [RG], cmds: ['+ Event Subscription', 'Delete'], ess: [['Topic Endpoint', 'https://evgt-orders.eastus-1.eventgrid.azure.net/api/events'], ['Location', 'East US']] });
const APIM_MENU: Menu = ['Overview', IAM, ['APIs', ['APIs', 'Products', 'Subscriptions', 'Backends']], ['Deployment + infrastructure', ['Network', 'Locations']]];
const apim = resOf({ title: 'apim-contoso', type: 'API Management service', i: 'web', menu: APIM_MENU, crumbs: [RG], cmds: ['Developer portal', 'Delete'], ess: [['Tier', 'Standard v2'], ['Gateway URL', 'https://apim-contoso.azure-api.net'], ['Location', 'East US']] });
const AC_MENU: Menu = ['Overview', IAM, ['Operations', ['Configuration explorer', 'Feature manager']], ['Settings', ['Access settings', 'Geo-replication', 'Networking']]];
const appcs = resOf({ title: 'appcs-contoso', type: 'App Configuration', i: 'appcfg', menu: AC_MENU, crumbs: [RG], ess: [['Pricing tier', 'Standard'], ['Endpoint', 'https://appcs-contoso.azconfig.io']] });
const WEB_MENU: Menu = ['Overview', IAM, ['Deployment', ['Deployment slots', 'Deployment Center']], ['Settings', ['Environment variables', 'Configuration']]];
const web = resOf({ title: 'app-contoso-shop', type: 'App Service', i: 'web', menu: WEB_MENU, crumbs: [RG], cmds: ['Browse', 'Stop', 'Swap', 'Restart'], ess: [['App Service Plan', 'plan-contoso-web (P1V3)'], ['Status', 'Running']] });

export const TOURS: Record<string, Tour> = {
  'arc-compute-choice': {
    title: 'Turn requirements into a compute choice',
    steps: [
      ...find('Container Apps', 'Container Apps', 'capps', 'Contoso has three workloads: a web app, an event-driven API and a lift-and-shift service that needs the operating system. Start with the search bar.', [{ g: 'Services', n: 'App Services', i: 'web' }, { g: 'Services', n: 'Virtual machines', i: 'vm' }]),
      { sc: list('Container Apps', 'capps'), t: 'cmd:+ Create', say: 'Ask four questions before you create anything: do you need the OS, do you have a container, is the load spiky, and do you need the Kubernetes API?' },
      { sc: wiz('Create Container App', ['Container Apps'], ['Basics', 'Container', 'Bindings', 'Ingress', 'Tags', 'Review + create'], 0, [proj(RG), { h: 'Instance details', f: [['Container app name *', 'ca-orders-api'], sel('Deployment source', 'Container image'), ['Optimize for Azure Functions', 'Optimize for Azure Functions', 'c']] }, { h: 'Container Apps environment', f: [sel('Region', 'East US'), sel('Container Apps environment *', 'cae-contoso')] }]), t: 'btn:Next', say: 'The API is containerised and spiky, so **Container Apps** fits. The **environment** is the shared boundary for apps that need to talk privately.' },
      { sc: list('App Service plans', 'plan', ['Name', 'Pricing plan', 'Apps'], [['plan-contoso-web', 'Premium v3 P1V3', '1']]), t: 'row:plan-contoso-web', say: 'The customer web app is code, not containers, and needs staging releases. It goes on an **App Service plan**.' },
      { sc: plan('Overview'), t: 'menu:Scale up (App Service plan)', say: 'The **plan** decides the features. Slots and autoscale need Standard or higher, so Basic is ruled out.' },
      { sc: plan('Scale up (App Service plan)', [tbl(['Tier', 'Deployment slots', 'Fits this web app?'], [['Basic', 'None', 'No, no staging slot'], ['Standard', '5', 'Yes'], ['Premium v3', '20', 'Yes, with zone redundancy options']], 'Pricing plans (simplified)')]), say: 'The third workload needs a custom OS service, so it stays on a **virtual machine**. One estate, three hosts, each picked by a requirement.' },
    ],
  },

  'arc-vm-design': {
    title: 'Design a resilient, cost-aware virtual machine tier',
    steps: [
      ...find('Virtual machine scale sets', 'Virtual machine scale sets', 'vmss', 'Fabrikam needs a web tier on VMs that survives a zone failure. Search for scale sets.'),
      { sc: list('Virtual machine scale sets', 'vmss'), t: 'cmd:+ Create', say: 'A scale set is the unit you design: size, spread, scaling and image.' },
      { sc: wiz('Create a virtual machine scale set', ['Virtual machine scale sets'], ['Basics', 'Spot', 'Disks', 'Networking', 'Management', 'Health', 'Advanced', 'Tags', 'Review + create'], 0, [proj(RG), { h: 'Scale set details', f: [['Virtual machine scale set name *', 'vmss-web'], sel('Region', 'East US'), ['Availability zone', '*Zone 1|*Zone 2|*Zone 3', 'c']] }, { h: 'Orchestration', f: [['Orchestration mode', '*Flexible|Uniform', 'r', 'Flexible is the recommended mode.']] }, { h: 'Instance details', f: [sel('Image *', 'Ubuntu Server 22.04 LTS'), sel('Size *', 'Standard_D2s_v5 (general purpose)')] }]), t: 'btn:Next', say: '**Flexible** orchestration and three **zones**. Pick the size family from the workload: D for general, E for memory, F for compute, L for local disk, N for GPU.' },
      { sc: wiz('Create a virtual machine scale set', ['Virtual machine scale sets'], ['Basics', 'Spot', 'Disks', 'Networking', 'Management', 'Health', 'Advanced', 'Tags', 'Review + create'], 1, [{ f: [['Run with Azure Spot discount', 'Run with Azure Spot discount', 'c', 'No SLA. Azure can evict with 30 seconds notice.'], sel('Eviction policy', 'Deallocate')] }]), t: 'btn:Next', say: 'Leave **Spot** off for a customer web tier. Turn it on only for work that can be interrupted, such as rendering.' },
      { sc: wiz('Create a virtual machine scale set', ['Virtual machine scale sets'], ['Basics', 'Spot', 'Disks', 'Networking', 'Management', 'Health', 'Advanced', 'Tags', 'Review + create'], 6, [{ h: 'Host', f: [sel('Host group', 'None')] }, { h: 'Spreading', f: [sel('Spreading algorithm', 'Max spreading (recommended)')] }]), t: 'btn:Review + create', say: 'A **host group** is only for requirements like single-customer hardware or licence control. It means buying whole servers, so don\'t pick it by habit.' },
      { sc: wiz('Create a virtual machine scale set', ['Virtual machine scale sets'], ['Basics', 'Spot', 'Disks', 'Networking', 'Management', 'Health', 'Advanced', 'Tags', 'Review + create'], 8, summary([['Orchestration', 'Flexible'], ['Zones', '1, 2, 3'], ['Size', 'Standard_D2s_v5'], ['Spot', 'No']])), say: 'Check the summary against the requirements, then create. Zones for resilience, autoscale for demand, right family for cost.' },
    ],
  },

  'arc-container-design': {
    title: 'Run containers without managing a cluster, and release safely',
    steps: [
      { sc: list('Container Apps', 'capps', ['Name', 'Environment', 'Resource group'], [['ca-orders-api', 'cae-contoso', RG]]), t: 'row:ca-orders-api', say: 'The team wants containers, scaling and safe releases, but no Kubernetes to run. Open the container app.' },
      { sc: ca('Overview'), t: 'menu:Scale', say: 'Start with **Scale**, because it decides cost.' },
      { sc: ca('Scale', [form([{ h: 'Replicas', f: [txt('Min replicas', '0'), txt('Max replicas', '20')] }, { h: 'Scale rule', f: [sel('Type', 'HTTP scaling'), txt('Concurrent requests', '50')] }], 'Create')]), t: 'btn:Create', say: '**Min 0** scales to zero, so an idle night costs no compute. Set min 1 if a cold start is unacceptable. A queue rule would use **KEDA** instead.' },
      { sc: ca('Scale'), t: 'menu:Revisions and replicas', say: 'Now the release design.' },
      { sc: ca('Revisions and replicas', [tbl(['Revision', 'Traffic', 'Active'], [['ca-orders-api--v1', '80%', 'Yes'], ['ca-orders-api--v2', '20%', 'Yes']], 'Revisions', ['Save']), note('Traffic splitting needs **multiple** revision mode.', 'info')]), t: 'cmd:Save', say: 'Send **20%** to v2 and watch errors. Rolling back means moving the weight back.' },
      { sc: ca('Revisions and replicas', [note('Choose **AKS** instead when you need the Kubernetes API, custom operators or node-level control. **AKS Automatic** keeps the API and hands most cluster operations to Azure.', 'info')]), say: 'Container Apps does not give you the Kubernetes API. That one requirement is what moves you to AKS.' },
    ],
  },

  'arc-serverless-design': {
    title: 'Pick a Functions hosting plan from the requirements',
    steps: [
      ...find('Function App', 'Function App', 'func', 'Tailspin processes uploads that arrive in bursts. Search for Function App.'),
      { sc: list('Function App', 'func'), t: 'cmd:+ Create', say: 'The first choice is the **hosting plan**, not the code.' },
      { sc: wiz('Create Function App', ['Function App'], ['Basics'], 0, [{ h: 'Select a hosting option', f: [['Plan', '*Flex Consumption|Functions Premium|App Service|Container Apps environment', 'r']] }], undefined, 'Select'), t: 'btn:Select', say: '**Flex Consumption** scales to zero, supports VNet integration and bills per use. Premium keeps instances ready and allows slots. Dedicated uses your App Service plan.' },
      { sc: wiz('Create Function App (Flex Consumption)', ['Function App'], ['Basics', 'Storage', 'Azure OpenAI', 'Networking', 'Monitoring', 'Deployment', 'Authentication', 'Tags', 'Review + create'], 0, [proj(RG), { h: 'Instance details', f: [['Function App name *', 'func-contoso-ingest'], sel('Region *', 'East US'), sel('Runtime stack *', 'Python'), sel('Instance size', '2048 MB')] }]), t: 'btn:Next', say: 'Instance memory can be **512 MB, 2048 MB or 4096 MB**. Start at 2048 unless testing says otherwise.' },
      { sc: func('Overview'), t: 'menu:Scale and concurrency', say: 'Look at the scaling controls on a running app.' },
      { sc: func('Scale and concurrency', [form([{ f: [txt('Maximum instance count', '100'), txt('Always ready instances (http)', '1')] }], 'Save')]), t: 'btn:Save', say: 'A **maximum** protects a slow database downstream. An **always ready** instance trades money for no cold start.' },
      { sc: func('Scale and concurrency', [note('Flex Consumption has no deployment slots. If the design requires slot swaps, choose Premium or Dedicated.', 'warn')]), say: 'Check the plan against every requirement, not only scale: slots, Windows, VNet and run time all differ.' },
    ],
  },

  'arc-batch-design': {
    title: 'Design a Batch pool that is cheap and still finishes',
    steps: [
      { sc: batch('Overview'), t: 'menu:Pools', say: 'Litware renders thousands of frames nightly. A **Batch account** holds pools, jobs and tasks.' },
      { sc: batch('Pools', [tbl(['Pool', 'VM size', 'Nodes'], [['(none yet)', '', '']], 'Pools', ['+ Add'])]), t: 'cmd:+ Add', say: 'Add a pool. The pool is where size, scale and cost are decided.' },
      { sc: batch('Pools'), t: 'btn:OK', say: 'Choose a size for one task, then how many nodes. Keep a small **dedicated** floor and add **Spot** nodes for the bulk.', pane: pane('Add pool', [{ h: 'Pool details', f: [txt('Pool ID', 'pool-render'), sel('Image', 'Ubuntu Server 22.04'), sel('VM size', 'Standard_D4s_v5')] }, { h: 'Scale', f: [['Mode', '*Fixed|Auto scale', 'r'], txt('Target dedicated nodes', '2'), txt('Target Spot/low-priority nodes', '20')] }, { h: 'Start task', f: [txt('Command line', './install-renderer.sh')] }], ['OK', 'Cancel']) },
      { sc: batch('Pools', [tbl(['Pool', 'Dedicated', 'Spot'], [['pool-render', '2', '20']], 'Pools'), note('Evicted Spot nodes lose unfinished work, so tasks are requeued. Save progress for long tasks.', 'warn')]), t: 'menu:Jobs', say: 'Spot nodes can disappear at any moment. Design tasks to be short or checkpointed.' },
      { sc: batch('Jobs', [tbl(['Job', 'Pool', 'State'], [['job-frames', 'pool-render', 'Active']], 'Jobs', ['+ Add'])]), say: 'A job is a group of tasks on a pool. An **auto scale** formula can grow the pool with the queue and shrink it to zero afterwards.' },
    ],
  },

  'arc-messaging-design': {
    title: 'Choose queues and topics for orders that must not be lost',
    steps: [
      ...find('Service Bus', 'Service Bus', 'bus', 'Adventure Works needs orders processed once, with billing and shipping both informed.', [{ g: 'Services', n: 'Storage accounts', i: 'storage' }]),
      { sc: list('Service Bus', 'bus'), t: 'cmd:+ Create', say: 'A Storage queue would do a simple backlog. Orders need topics, dead-lettering and transactions, so **Service Bus** it is.' },
      { sc: wiz('Create namespace', ['Service Bus'], ['Basics', 'Advanced', 'Networking', 'Tags', 'Review + create'], 0, [proj(RG), { h: 'Instance details', f: [['Namespace name *', 'sb-contoso-orders'], sel('Location *', 'East US'), sel('Pricing tier *', 'Standard')] }]), t: 'btn:Next', say: '**Basic** has no topics. Pick **Premium** for private endpoints, messages over 256 KB or predictable capacity.' },
      { sc: sb('Overview'), t: 'menu:Topics', say: 'Two teams need the same order, so use a **topic**.' },
      { sc: sb('Topics', [tbl(['Name', 'Subscriptions', 'Status'], [['orders', '2', 'Active']], 'Topics', ['+ Topic'])]), t: 'row:orders', say: 'Each subscription gets its own copy.' },
      { sc: sb('Topics', [tbl(['Subscription', 'Max delivery count', 'Filter'], [['billing', '10', 'All messages'], ['shipping', '10', "type = 'physical'"]], 'orders subscriptions')]), say: 'Filters keep each team\'s feed clean. After the maximum delivery count a message moves to the **dead-letter queue** for someone to inspect.' },
    ],
  },

  'arc-event-design': {
    title: 'Route business events and keep failed deliveries',
    steps: [
      { sc: eg('Overview'), t: 'cmd:+ Event Subscription', say: 'Wingtip raises a custom event when an order ships. Subscribe a handler to the topic.' },
      { sc: wiz('Create Event Subscription', ['evgt-orders'], ['Basic', 'Filters', 'Additional Features', 'Delivery Properties'], 0, [{ h: 'Event subscription details', f: [txt('Name', 'notify-customer'), sel('Event Schema', 'Cloud Events Schema v1.0')] }, { h: 'Endpoint details', f: [sel('Endpoint Type', 'Azure Function'), ro('Endpoint', 'func-contoso/SendShippingEmail')] }]), t: 'btn:Next', say: 'Event Grid **pushes** to the handler. The publisher never knows who listens.' },
      { sc: wiz('Create Event Subscription', ['evgt-orders'], ['Basic', 'Filters', 'Additional Features', 'Delivery Properties'], 1, [{ f: [['Enable subject filtering', 'Enable subject filtering', 'c'], txt('Subject Begins With', 'orders/eu/')] }]), t: 'btn:Next', say: 'Filter at the source so handlers aren\'t woken for events they ignore.' },
      { sc: wiz('Create Event Subscription', ['evgt-orders'], ['Basic', 'Filters', 'Additional Features', 'Delivery Properties'], 2, [{ h: 'Dead-lettering', f: [['Enable dead-lettering', 'Enable dead-lettering', 'c'], sel('Storage container', 'stwingtip/deadletter')] }, { h: 'Retry policy', f: [txt('Max Event Delivery Attempts', '10'), txt('Event time to live (minutes)', '1440')] }]), t: 'btn:Next', say: 'Without dead-lettering, an event that keeps failing is **dropped**. Turn it on when losing one matters.' },
      { sc: eg('Overview', [note('For millions of telemetry readings per second, this is the wrong service. Use **Event Hubs**: partitions, consumer groups and replay.', 'info')]), say: 'Event Grid announces that something happened. Event Hubs carries the stream of measurements. Service Bus carries work that must be done.' },
    ],
  },

  'arc-api-gateway': {
    title: 'Pick an API Management tier and protect an API',
    steps: [
      ...find('API Management', 'API Management services', 'web', 'Contoso wants partners to call one gateway with keys and limits. Search for API Management.'),
      { sc: list('API Management services', 'web'), t: 'cmd:+ Create', say: 'The **tier** is the design decision, since it sets networking and scale.' },
      { sc: wiz('Install API Management gateway', ['API Management services'], ['Basics', 'Monitor + secure', 'Virtual network', 'Managed identity', 'Tags', 'Review + install'], 0, [proj(RG), { h: 'Instance details', f: [['Resource name *', 'apim-contoso'], sel('Region *', 'East US'), ['Organization name *', 'Contoso'], ['Administrator email *', 'api@contoso.example'], sel('Pricing tier *', 'Standard v2')] }]), t: 'btn:Next', say: '**Consumption** is serverless with no VNet. **Standard v2** adds outbound VNet integration. **Premium** and **Premium v2** can isolate the whole gateway.' },
      { sc: apim('Overview'), t: 'menu:Network', say: 'Now check the network requirement.' },
      { sc: apim('Network', [tbl(['Requirement', 'Tier that meets it'], [['Reach private backends only (outbound)', 'Standard v2 integration'], ['Private inbound access', 'Private endpoint (not Consumption or Basic v2)'], ['Whole gateway inside the VNet', 'Premium v2 injection or classic Developer and Premium']], 'Networking options')]), t: 'menu:APIs', say: 'Match the sentence in the requirement to the row. Developer is for testing and has no production SLA.' },
      { sc: apim('APIs', [code('<policies>\n  <inbound>\n    <base />\n    <rate-limit calls="100" renewal-period="60" />\n    <validate-jwt header-name="Authorization">…</validate-jwt>\n  </inbound>\n</policies>', 'Inbound policy (orders API)')]), say: 'Keys, rate limits and token checks live in **policies**, so every backend gets them without code changes.' },
    ],
  },

  'arc-cache-design': {
    title: 'Create an Azure Managed Redis cache from the requirements',
    steps: [
      ...find('Azure Managed Redis', 'Azure Managed Redis', 'redis', 'Fabrikam\'s product pages hit the database on every view. Search for Azure Managed Redis.'),
      { sc: list('Azure Managed Redis', 'redis'), t: 'cmd:+ Create', say: 'For new designs use **Azure Managed Redis**. Azure Cache for Redis is being retired.' },
      { sc: wiz('New Azure Managed Redis', ['Azure Managed Redis'], ['Basics', 'Networking', 'Advanced', 'Tags', 'Review + create'], 0, [proj(RG), { h: 'Instance details', f: [['Name *', 'redis-fabrikam'], sel('Region *', 'East US'), sel('Data tier', 'In-memory'), sel('Performance tier', 'Balanced'), sel('Cache size', 'Balanced B5'), ['High availability', '*Enabled|Disabled', 'r']] }]), t: 'btn:Next', say: '**Memory Optimized** for big data sets with modest traffic, **Balanced** as the default, **Compute Optimized** for high throughput, **Flash Optimized** for very large caches.' },
      { sc: wiz('New Azure Managed Redis', ['Azure Managed Redis'], ['Basics', 'Networking', 'Advanced', 'Tags', 'Review + create'], 1, [{ f: [['Connectivity', 'Public endpoint|*Private endpoint', 'r']] }]), t: 'btn:Next', say: 'A **private endpoint** keeps the cache off the internet.' },
      { sc: wiz('New Azure Managed Redis', ['Azure Managed Redis'], ['Basics', 'Networking', 'Advanced', 'Tags', 'Review + create'], 2, [{ h: 'Modules', f: [['Modules', '*RedisJSON|*RediSearch|RedisBloom|RedisTimeSeries', 'c']] }, { h: 'Clustering', f: [sel('Clustering policy', 'Enterprise')] }, { h: 'Authentication', f: [['Access keys authentication', 'Access keys authentication', 'c']] }]), t: 'btn:Review + create', say: 'Modules and the clustering policy are decided **at creation**. Search needs the right policy. Use Microsoft Entra ID and leave access keys off.' },
      { sc: wiz('New Azure Managed Redis', ['Azure Managed Redis'], ['Basics', 'Networking', 'Advanced', 'Tags', 'Review + create'], 4, summary([['Tier', 'Balanced B5'], ['High availability', 'Enabled'], ['Modules', 'RedisJSON, RediSearch'], ['Access', 'Private endpoint']])), say: 'For static files served worldwide, don\'t use Redis. Put **Azure Front Door** caching in front of the origin.' },
    ],
  },

  'arc-config-design': {
    title: 'Keep settings, flags and secrets in the right places',
    steps: [
      { sc: appcs('Overview'), t: 'menu:Configuration explorer', say: 'Northwind has settings copied into six apps. One **App Configuration** store holds them.' },
      { sc: appcs('Configuration explorer', [tbl(['Key', 'Label', 'Value'], [['Checkout:Currency', 'prod', 'INR'], ['Checkout:Currency', 'dev', 'INR']], 'Key-values', ['+ Create'])]), t: 'cmd:+ Create', say: '**Labels** separate environments under the same key.' },
      { sc: appcs('Configuration explorer'), t: 'btn:Apply', say: 'Secrets stay in Key Vault. Add a **Key Vault reference**, so this store holds only the address.', pane: pane('Create Key Vault reference', [{ f: [txt('Key', 'Checkout:PaymentKey'), sel('Label', 'prod'), sel('Key vault', 'kv-contoso'), sel('Secret', 'PaymentKey')] }], ['Apply', 'Cancel']) },
      { sc: appcs('Configuration explorer'), t: 'menu:Feature manager', say: 'Releases and settings are different things. Flags live in **Feature manager**.' },
      { sc: appcs('Feature manager', [tbl(['Feature flag', 'Label', 'Enabled'], [['NewCheckout', 'prod', 'Off']], 'Feature flags', ['+ Create'])]), say: 'Turn a feature on without redeploying. Apps read the store with a **managed identity** and the App Configuration Data Reader role.' },
    ],
  },

  'arc-release-design': {
    title: 'Release through a staging slot with a pipeline',
    steps: [
      { sc: web('Overview'), t: 'menu:Deployment slots', say: 'Litware wants releases with no downtime and a quick way back.' },
      { sc: web('Deployment slots', [tbl(['Name', 'Status', 'Traffic %'], [['app-contoso-shop (production)', 'Running', '100'], ['app-contoso-shop-staging', 'Running', '0']], 'Deployment slots', ['+ Add Slot', 'Swap'])]), t: 'cmd:Swap', say: 'Deploy to **staging**, test it there, then **Swap**. The old build stays in staging for rollback.' },
      { sc: web('Deployment slots'), t: 'btn:Start Swap', say: 'Settings marked **deployment slot setting** stay with their slot, such as a test connection string.', pane: pane('Swap', [{ f: [sel('Source', 'app-contoso-shop-staging'), sel('Target', 'app-contoso-shop'), ['Perform swap with preview', 'Perform swap with preview', 'c']] }], ['Start Swap', 'Close']) },
      { sc: web('Overview'), t: 'menu:Deployment Center', say: 'Now automate it, so nobody deploys from a laptop.' },
      { sc: web('Deployment Center', [form([{ f: [sel('Source', 'GitHub'), ['Authentication type', '*User-assigned identity|Basic authentication', 'r', 'Uses workload identity federation, so no secret is stored.'], sel('Slot', 'staging')] }], 'Save')]), t: 'btn:Save', say: 'A pipeline signs in with **workload identity federation**, deploys to staging and swaps after checks. The infrastructure itself comes from **Bicep**.' },
    ],
  },
};
