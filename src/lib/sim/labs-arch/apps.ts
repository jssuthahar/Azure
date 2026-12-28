/** AZ-305 "apps" practice labs. Lab ids start arc-. Every task's cli hint must complete it when run as written, in order. */
import { SUB_ID, type Sim } from '../engine';
import type { Lab } from '../labs';

export const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const refused = (s: Sim, code: string) => ev(s, 'arc.refused', (d) => d.code === code);
const SUB = `/subscriptions/${SUB_ID}`;
const res = (rg: string, path: string) => `${SUB}/resourceGroups/${rg}/providers/${path}`;

export const LABS: Lab[] = [
  {
    id: 'arc-ap-compute-choice', exam: 'az-305', title: 'Match three workloads to three compute services', icon: '🧮', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Contoso has a nightly export script, a public API that is quiet at night and a web app that needs staging releases. Pick a different host for each and find out what the cheap choice cannot do.',
    learn: ['Run-to-completion work fits Container Instances', 'Scale to zero fits Container Apps', 'Deployment slots need App Service Standard or higher'],
    topics: ['choose-compute-components'],
    tasks: [
      { text: 'Create **rg-arc-compute** and run the nightly export as a container instance that stops when it finishes (restart policy **OnFailure**).', cli: 'az group create -n rg-arc-compute -l eastus && az container create -g rg-arc-compute -n aci-nightly --image mcr.microsoft.com/azuredocs/aci-helloworld --cpu 1 --memory 1.5 --restart-policy OnFailure', check: (s) => ev(s, 'adm.aci.create', (d) => d.ok && d.restartPolicy === 'OnFailure') },
      { text: 'Host the API in **Container Apps** with **min replicas 0**, so it costs nothing for compute overnight.', cli: 'az containerapp env create -g rg-arc-compute -n cae-arc -l eastus && az containerapp create -g rg-arc-compute -n ca-orders --environment cae-arc --image mcr.microsoft.com/k8se/quickstart:latest --ingress external --target-port 80 --min-replicas 0 --max-replicas 10', check: (s) => ev(s, 'aca.create', (d) => d.min === 0) },
      { text: 'Put the web app on a **Basic** App Service plan, then ask for a staging slot. It is refused.', cli: 'az appservice plan create -g rg-arc-compute -n plan-arc-web --sku B1 && az webapp create -g rg-arc-compute -p plan-arc-web -n app-arc-shop01 --runtime "NODE:20-lts" && az webapp deployment slot create -g rg-arc-compute -n app-arc-shop01 --slot staging', check: (s) => ev(s, 'adm.app.slot', (d) => d.ok === false) },
      { text: 'Scale the plan to **S1** and create the slot.', cli: 'az appservice plan update -g rg-arc-compute -n plan-arc-web --sku S1 && az webapp deployment slot create -g rg-arc-compute -n app-arc-shop01 --slot staging', check: (s) => ev(s, 'adm.app.slot', (d) => d.ok === true) },
    ],
    wrap: 'Three workloads, three answers. A job that ends fits Container Instances, a spiky API that may sleep fits Container Apps with a minimum of zero, and a web app that needs safe releases needs at least Standard App Service for slots.',
  },
  {
    id: 'arc-ap-vm-design', exam: 'az-305', title: 'Spread, save and isolate virtual machines', icon: '🖥️', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Fabrikam needs a zone-spread web tier, cheap rendering capacity it can afford to lose, and one VM that must sit on hardware no other customer uses.',
    learn: ['Flexible scale sets across zones', 'Spot VMs and the sizes that cannot be Spot', 'Dedicated host groups, hosts and placement'],
    topics: ['design-virtual-machine-solution'],
    tasks: [
      { text: 'Create **rg-arc-vm** and a **Flexible** scale set across zones 1, 2 and 3 with three instances.', cli: 'az group create -n rg-arc-vm -l eastus && az vmss create -g rg-arc-vm -n vmss-web --image Ubuntu2204 --orchestration-mode Flexible --zones 1 2 3 --instance-count 3 --vm-sku Standard_D2s_v5', check: (s) => ev(s, 'adm.vmss.create', (d) => d.mode === 'Flexible' && d.zones.length === 3) },
      { text: 'Try to get a cheap **Spot** render node on a B-series size. Azure refuses.', cli: 'az vm create -g rg-arc-vm -n vm-render01 --image Ubuntu2204 --size Standard_B2s --priority Spot', check: (s) => refused(s, 'SpotSizeNotSupported') },
      { text: 'Use a **Standard_D2s_v5** Spot VM with the **Deallocate** eviction policy.', cli: 'az vm create -g rg-arc-vm -n vm-render01 --image Ubuntu2204 --size Standard_D2s_v5 --priority Spot --eviction-policy Deallocate --max-price -1', check: (s) => ev(s, 'arc.spot', (d) => d.eviction === 'deallocate') },
      { text: 'For the isolated workload, create a **host group** in zone 1 with automatic placement and add a **Dsv5** dedicated host.', cli: 'az vm host group create -g rg-arc-vm -n hg-regulated --platform-fault-domain-count 2 --zone 1 --automatic-placement true && az vm host create -g rg-arc-vm --host-group hg-regulated -n host-01 --sku Dsv5-Type1 --platform-fault-domain 0', check: (s) => ev(s, 'arc.host.create', (d) => d.sku === 'Dsv5-Type1') },
      { text: 'Place a **Standard_D4s_v5** VM in the group, in zone 1.', cli: 'az vm create -g rg-arc-vm -n vm-ledger01 --image Ubuntu2204 --size Standard_D4s_v5 --zone 1 --host-group hg-regulated', check: (s) => ev(s, 'arc.host.vm', (d) => d.host === 'host-01') },
    ],
    wrap: 'A Flexible scale set spreads ordinary VMs across zones. Spot saves money only for work that can be interrupted, and B-series cannot be Spot. A dedicated host gives single-customer hardware, at the price of paying for the whole server.',
  },
  {
    id: 'arc-ap-containers', exam: 'az-305', title: 'Containers: scale on traffic and release safely', icon: '📦', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Northwind wants its API in containers without running a Kubernetes cluster, with a safe way to try a new version on a slice of users.',
    learn: ['Container Apps HTTP scaling and minimum replicas', 'Single and multiple revision mode', 'Traffic splitting between revisions'],
    topics: ['design-container-solution'],
    tasks: [
      { text: 'Create **rg-arc-aca**, a registry **acrarcnorthwind** and a Container Apps environment.', cli: 'az group create -n rg-arc-aca -l eastus && az acr create -g rg-arc-aca -n acrarcnorthwind --sku Standard && az containerapp env create -g rg-arc-aca -n cae-nw -l eastus', check: (s) => ev(s, 'aca.env', (d) => d.name === 'cae-nw') && ev(s, 'acr.create', (d) => d.name === 'acrarcnorthwind') },
      { text: 'Deploy the API with **1 to 20** replicas and an HTTP scale rule of 50 concurrent requests.', cli: 'az containerapp create -g rg-arc-aca -n ca-api --environment cae-nw --image mcr.microsoft.com/k8se/quickstart:latest --ingress external --target-port 80 --min-replicas 1 --max-replicas 20 --scale-rule-name http --scale-rule-http-concurrency 50 --revision-suffix v1', check: (s) => ev(s, 'aca.create', (d) => d.max === 20) && ev(s, 'aca.scale', (d) => d.type === 'http') },
      { text: 'Deploy **v2**, then try to split traffic while the app is still in single revision mode. It is refused.', cli: 'az containerapp update -g rg-arc-aca -n ca-api --revision-suffix v2 --set-env-vars RELEASE=v2 && az containerapp ingress traffic set -g rg-arc-aca -n ca-api --revision-weight ca-api--v1=80 ca-api--v2=20', check: (s) => ev(s, 'cli', (d) => d.path === 'containerapp ingress traffic set') },
      { text: 'Switch to **multiple** revision mode and send 80% to v1 and 20% to v2.', cli: 'az containerapp revision set-mode -g rg-arc-aca -n ca-api --mode multiple && az containerapp ingress traffic set -g rg-arc-aca -n ca-api --revision-weight ca-api--v1=80 ca-api--v2=20', check: (s) => ev(s, 'aca.traffic', (d) => d.weights['ca-api--v2'] === 20) },
    ],
    wrap: 'Container Apps gives you revisions, traffic splitting and event or HTTP scaling without a cluster to run. Choose AKS only when you need the Kubernetes API itself.',
  },
  {
    id: 'arc-ap-serverless', exam: 'az-305', title: 'Flex Consumption or Premium for Functions', icon: '⚡', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Tailspin has two function apps. One is bursty and idle most of the day. The other needs deployment slots for releases.',
    learn: ['Flex Consumption for bursty, pay-per-use work', 'Slots are not available on Flex Consumption', 'Premium plans keep instances ready'],
    topics: ['design-serverless-solution'],
    tasks: [
      { text: 'Create **rg-arc-func** and a storage account **starcfunc01**, then a **Flex Consumption** function app for the bursty work.', cli: 'az group create -n rg-arc-func -l eastus && az storage account create -g rg-arc-func -n starcfunc01 --sku Standard_LRS && az functionapp create -g rg-arc-func -n func-arc-burst01 -s starcfunc01 --flexconsumption-location eastus --runtime python', check: (s) => ev(s, 'func.create', (d) => d.flex === true) },
      { text: 'Ask for a **staging slot** on that app. Flex Consumption refuses.', cli: 'az functionapp deployment slot create -g rg-arc-func -n func-arc-burst01 --slot staging', check: (s) => refused(s, 'SlotsNotSupported') },
      { text: 'Create a **Premium (EP1)** plan and the second app on it.', cli: 'az functionapp plan create -g rg-arc-func -n plan-arc-ep --sku EP1 -l eastus && az functionapp create -g rg-arc-func -n func-arc-orders01 -s starcfunc01 --plan plan-arc-ep --runtime python', check: (s) => ev(s, 'arc.func.app', (d) => d.plan === 'EP1') },
      { text: 'Create the staging slot on the Premium app.', cli: 'az functionapp deployment slot create -g rg-arc-func -n func-arc-orders01 --slot staging', check: (s) => ev(s, 'arc.func.slot', (d) => d.app === 'func-arc-orders01') },
    ],
    wrap: 'Flex Consumption is the default for new serverless apps: scale to zero, virtual network integration and pay per use. Pick Premium or Dedicated when you need slots, Windows or predictable always-on capacity.',
  },
  {
    id: 'arc-ap-batch', exam: 'az-305', title: 'A Batch pool that mixes dedicated and Spot nodes', icon: '🧾', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Litware renders thousands of frames overnight. It wants most of the capacity to be cheap, with a small dedicated floor so the job still finishes.',
    learn: ['Accounts, pools, jobs and tasks', 'Dedicated and Spot targets in one pool', 'A job needs an existing pool'],
    topics: ['design-batch-processing-solution'],
    tasks: [
      { text: 'Create **rg-arc-batch**, a Batch account **batcharclitware** and sign in to it.', cli: 'az group create -n rg-arc-batch -l eastus && az batch account create -g rg-arc-batch -n batcharclitware -l eastus && az batch account login -g rg-arc-batch -n batcharclitware', check: (s) => ev(s, 'arc.batch.account', (d) => d.name === 'batcharclitware') },
      { text: 'Point a job at a pool that does not exist yet and see it refused.', cli: 'az batch job create --id job-frames --pool-id pool-render', check: (s) => refused(s, 'PoolNotFound') },
      { text: 'Create **pool-render** with 2 dedicated and 20 Spot (low-priority) nodes.', cli: 'az batch pool create --id pool-render --vm-size Standard_D4s_v5 --image canonical:0001-com-ubuntu-server-jammy:22_04-lts --node-agent-sku-id "batch.node.ubuntu 22.04" --target-dedicated-nodes 2 --target-low-priority-nodes 20', check: (s) => ev(s, 'arc.batch.pool', (d) => d.dedicated === 2 && d.spot === 20) },
      { text: 'Create the job and add two frame tasks.', cli: 'az batch job create --id job-frames --pool-id pool-render && az batch task create --job-id job-frames --task-id frame-001 --command-line "render --frame 1" && az batch task create --job-id job-frames --task-id frame-002 --command-line "render --frame 2"', check: (s) => ev(s, 'arc.batch.task', (d) => d.count === 2) },
      { text: 'Check the pool.', cli: 'az batch pool show --pool-id pool-render', check: (s) => ev(s, 'arc.batch.show') },
    ],
    wrap: 'Batch schedules tasks across a pool so you do not build a scheduler. Spot nodes cut the cost, evicted tasks are requeued, and the dedicated floor protects the deadline.',
  },
  {
    id: 'arc-ap-messaging', exam: 'az-305', title: 'Orders through Service Bus queues and topics', icon: '🚌', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Adventure Works must not lose an order, and two teams want their own copy of each one.',
    learn: ['Queues for one consumer, topics for many', 'Maximum delivery count and dead-lettering', 'Topics need Standard or Premium'],
    topics: ['design-messaging-architecture'],
    tasks: [
      { text: 'Create **rg-arc-msg** and a **Basic** namespace, then try to create a topic. Basic has none.', cli: 'az group create -n rg-arc-msg -l eastus && az servicebus namespace create -g rg-arc-msg -n sbarcbasic01 --sku Basic && az servicebus topic create -g rg-arc-msg --namespace-name sbarcbasic01 -n orders', check: (s) => ev(s, 'sb.ns', (d) => d.sku === 'Basic') && ev(s, 'cli', (d) => d.path === 'servicebus topic create' && String(d.line).includes('sbarcbasic01')) },
      { text: 'Create a **Standard** namespace with a queue that dead-letters after **5** failed deliveries.', cli: 'az servicebus namespace create -g rg-arc-msg -n sbarcorders01 --sku Standard && az servicebus queue create -g rg-arc-msg --namespace-name sbarcorders01 -n payments --max-delivery-count 5', check: (s) => ev(s, 'sb.queue', (d) => d.maxDelivery === 5) },
      { text: 'Create the topic **orders** with subscriptions **billing** and **shipping**.', cli: 'az servicebus topic create -g rg-arc-msg --namespace-name sbarcorders01 -n orders && az servicebus topic subscription create -g rg-arc-msg --namespace-name sbarcorders01 --topic-name orders -n billing && az servicebus topic subscription create -g rg-arc-msg --namespace-name sbarcorders01 --topic-name orders -n shipping', check: (s) => ev(s, 'sb.sub', (d) => d.name === 'billing') && ev(s, 'sb.sub', (d) => d.name === 'shipping') },
      { text: 'Make **shipping** take only physical goods: add a SQL filter and delete the default rule.', cli: "az servicebus topic subscription rule create -g rg-arc-msg --namespace-name sbarcorders01 --topic-name orders --subscription-name shipping -n physical --filter-sql-expression \"type='physical'\" && az servicebus topic subscription rule delete -g rg-arc-msg --namespace-name sbarcorders01 --topic-name orders --subscription-name shipping -n '$Default'", check: (s) => ev(s, 'sb.rule.delete', (d) => d.sub === 'shipping' && d.rules.includes('physical')) },
    ],
    wrap: 'A queue hands each message to one consumer and a topic copies it to every subscription. Failed messages move to the dead-letter queue instead of looping forever.',
  },
  {
    id: 'arc-ap-events', exam: 'az-305', title: 'Event Grid for notices, Event Hubs for streams', icon: '📣', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Wingtip needs to react to a few business events and also swallow a flood of telemetry. One service is not enough.',
    learn: ['Event subscriptions, retries and dead-lettering', 'Consumer groups and partitions', 'Basic Event Hubs limits'],
    topics: ['design-event-driven-architecture'],
    tasks: [
      { text: 'Create **rg-arc-evt**, a storage account **starcevt01** and a custom topic **evgt-orders**.', cli: 'az group create -n rg-arc-evt -l eastus && az storage account create -g rg-arc-evt -n starcevt01 --sku Standard_LRS && az eventgrid topic create -g rg-arc-evt -n evgt-orders -l eastus', check: (s) => ev(s, 'eg.topic', (d) => d.name === 'evgt-orders') },
      { text: 'Subscribe a webhook with **5** delivery attempts and dead-letter failures to a blob container.', cli: `az storage container create --account-name starcevt01 -n deadletter && az eventgrid event-subscription create -n notify --source-resource-id ${res('rg-arc-evt', 'Microsoft.EventGrid/topics/evgt-orders')} --endpoint https://api.wingtip.example/events --max-delivery-attempts 5 --deadletter-endpoint ${res('rg-arc-evt', 'Microsoft.Storage/storageAccounts/starcevt01/blobServices/default/containers/deadletter')}`, check: (s) => ev(s, 'eg.sub', (d) => d.maxAttempts === 5 && !!d.deadletter) },
      { text: 'Create a **Basic** Event Hubs namespace and a hub, then add a second consumer group. It is refused.', cli: 'az eventhubs namespace create -g rg-arc-evt -n ehns-arc-basic --sku Basic && az eventhubs eventhub create -g rg-arc-evt --namespace-name ehns-arc-basic -n telemetry --partition-count 4 && az eventhubs eventhub consumer-group create -g rg-arc-evt --namespace-name ehns-arc-basic --eventhub-name telemetry -n analytics', check: (s) => refused(s, 'ConsumerGroupLimit') },
      { text: 'Use a **Standard** namespace, **8** partitions and consumer groups **analytics** and **archive**.', cli: 'az eventhubs namespace create -g rg-arc-evt -n ehns-arc-std --sku Standard && az eventhubs eventhub create -g rg-arc-evt --namespace-name ehns-arc-std -n telemetry --partition-count 8 && az eventhubs eventhub consumer-group create -g rg-arc-evt --namespace-name ehns-arc-std --eventhub-name telemetry -n analytics && az eventhubs eventhub consumer-group create -g rg-arc-evt --namespace-name ehns-arc-std --eventhub-name telemetry -n archive', check: (s) => ev(s, 'arc.eh.group', (d) => d.name === 'archive' && d.sku === 'Standard') },
    ],
    wrap: 'Event Grid pushes separate notices to handlers, retries and can dead-letter. Event Hubs keeps an ordered stream per partition that several consumer groups read at their own pace.',
  },
  {
    id: 'arc-ap-api', exam: 'az-305', title: 'Put one front door on your APIs', icon: '🚪', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Contoso wants partners to call one gateway with a key and a rate limit, and a security reviewer keeps asking about the network.',
    learn: ['API Management tiers and virtual network support', 'Importing an OpenAPI API', 'Rate limit policies at API scope'],
    topics: ['design-api-integration'],
    tasks: [
      { text: 'Create **rg-arc-api**, then try to place a **Consumption** instance inside a virtual network. It is refused.', cli: 'az group create -n rg-arc-api -l eastus && az apim create -g rg-arc-api -n apim-arc-contoso --publisher-name Contoso --publisher-email api@contoso.example --sku-name Consumption --virtual-network Internal', check: (s) => refused(s, 'ApimVnetTier') },
      { text: 'Create the gateway in the **Standard v2** tier.', cli: 'az apim create -g rg-arc-api -n apim-arc-contoso --publisher-name Contoso --publisher-email api@contoso.example --sku-name StandardV2', check: (s) => ev(s, 'sec.apim.create', (d) => d.sku === 'StandardV2') },
      { text: 'Import the **orders** API from its OpenAPI document.', cli: 'az apim api import -g rg-arc-api --service-name apim-arc-contoso --api-id orders --path orders --specification-format OpenApiJson --specification-url https://api.contoso.example/openapi.json', check: (s) => ev(s, 'sec.apim.api', (d) => d.api === 'orders') },
      { text: 'Apply a **rate limit** policy of 100 calls per minute to the API.', cli: `az rest --method put --uri ${res('rg-arc-api', 'Microsoft.ApiManagement/service/apim-arc-contoso/apis/orders/policies/policy')}?api-version=2024-05-01 --body '{"properties":{"format":"rawxml","value":"<policies><inbound><base /><rate-limit calls=\\"100\\" renewal-period=\\"60\\" /></inbound></policies>"}}'`, check: (s) => ev(s, 'sec.apim.policy', (d) => d.api === 'orders') },
    ],
    wrap: 'API Management gives consumers one front door with keys, limits and documentation. Check the tier against your network need before anything else, because not every tier can live inside a virtual network.',
  },
  {
    id: 'arc-ap-cache', exam: 'az-305', title: 'Choose a Redis cache that can do the job', icon: '🧠', level: 'Intermediate', minutes: 8, start: 'shell',
    intro: 'Fabrikam wants to cache product pages and also search embeddings. One creation setting decides whether search works at all.',
    learn: ['Azure Managed Redis SKUs', 'Modules are chosen at creation', 'RediSearch needs the right clustering policy'],
    topics: ['design-caching-solution'],
    tasks: [
      { text: 'Create **rg-arc-cache** and try a cache with **RediSearch** on the OSS clustering policy. It is refused.', cli: 'az group create -n rg-arc-cache -l eastus && az redisenterprise create -g rg-arc-cache --cluster-name redis-arc-fabrikam --sku Balanced_B5 --modules name=RediSearch', check: (s) => ev(s, 'cli', (d) => d.path === 'redisenterprise create' && /redisearch/i.test(String(d.line)) && !/enterprisecluster/i.test(String(d.line))) },
      { text: 'Create it again with the **EnterpriseCluster** clustering policy.', cli: 'az redisenterprise create -g rg-arc-cache --cluster-name redis-arc-fabrikam --sku Balanced_B5 --modules name=RediSearch --clustering-policy EnterpriseCluster', check: (s) => ev(s, 'redis.create', (d) => d.clustering === 'EnterpriseCluster') },
      { text: 'Confirm the host name your app will use.', cli: 'az redisenterprise show -g rg-arc-cache --cluster-name redis-arc-fabrikam', check: (s) => ev(s, 'cli', (d) => d.path === 'redisenterprise show') },
    ],
    wrap: 'Azure Managed Redis is the service to design with, since Azure Cache for Redis is being retired. Modules and clustering policy are decisions you make at creation, so take them from the requirements first.',
  },
  {
    id: 'arc-ap-config', exam: 'az-305', title: 'Settings in App Configuration, secrets in Key Vault', icon: '🎛️', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Northwind keeps a payment key in appsettings.json. Move settings to App Configuration and the secret to Key Vault, with a feature flag for the new checkout.',
    learn: ['Labels for environments', 'Key Vault references', 'Feature flags and data-plane roles'],
    topics: ['design-application-configuration'],
    tasks: [
      { text: 'Create **rg-arc-config**, a store **appcs-arc-nw** and a setting **Checkout:Currency** with the label **prod**.', cli: 'az group create -n rg-arc-config -l eastus && az appconfig create -g rg-arc-config -n appcs-arc-nw --sku Standard && az appconfig kv set -n appcs-arc-nw --key Checkout:Currency --value INR --label prod --yes', check: (s) => ev(s, 'appconfig.set', (d) => d.label === 'prod') },
      { text: 'Create a vault and try to store the payment key. You hold no data role yet.', cli: 'az keyvault create -g rg-arc-config -n kv-arc-nw01 && az keyvault secret set --vault-name kv-arc-nw01 -n PaymentKey --value sample-value', check: (s) => { const i = s.events.findIndex((e) => e.type === 'cli' && e.data.path === 'keyvault secret set'); const j = s.events.findIndex((e) => e.type === 'kv.secret' && e.data.action === 'set'); return i >= 0 && (j < 0 || i < s.events.findIndex((e) => e.type === 'role.assign')); } },
      { text: 'Give yourself **Key Vault Secrets Officer** on the vault and store the secret.', cli: `az role assignment create --assignee learner@msdevbuild.com --role "Key Vault Secrets Officer" --scope ${res('rg-arc-config', 'Microsoft.KeyVault/vaults/kv-arc-nw01')} && az keyvault secret set --vault-name kv-arc-nw01 -n PaymentKey --value sample-value`, check: (s) => ev(s, 'kv.secret', (d) => d.action === 'set') },
      { text: 'Add a **Key Vault reference** in App Configuration, so the store never holds the secret.', cli: 'az appconfig kv set-keyvault -n appcs-arc-nw --key Checkout:PaymentKey --secret-identifier https://kv-arc-nw01.vault.azure.net/secrets/PaymentKey --label prod --yes', check: (s) => ev(s, 'appconfig.kvref', (d) => d.vault === 'kv-arc-nw01') },
      { text: 'Add the feature flag **NewCheckout** and turn it on.', cli: 'az appconfig feature set -n appcs-arc-nw --feature NewCheckout --label prod --yes && az appconfig feature enable -n appcs-arc-nw --feature NewCheckout --label prod --yes', check: (s) => ev(s, 'appconfig.feature', (d) => d.name === 'NewCheckout' && d.enabled === true) },
    ],
    wrap: 'Settings and flags live in App Configuration, secrets live in Key Vault, and a reference joins them. The app reads the secret with its own identity.',
  },
  {
    id: 'arc-ap-deploy', exam: 'az-305', title: 'Ship infrastructure as code and release without downtime', icon: '🚀', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Litware deploys by clicking. Preview changes before they happen, manage the set of resources as one stack and swap releases through a slot.',
    learn: ['what-if before deploying Bicep', 'Deployment stacks and unmanaged resources', 'Slot swap as a release step'],
    topics: ['design-automated-deployment'],
    tasks: [
      { text: 'Create **rg-arc-deploy** and preview the template with **what-if**.', cli: 'az group create -n rg-arc-deploy -l eastus && az deployment group what-if -g rg-arc-deploy --template-file storage.bicep --parameters storageName=starclitware01', check: (s) => ev(s, 'adm.deploy.whatif', (d) => d.rg === 'rg-arc-deploy') },
      { text: 'Create a **deployment stack** and forget to say what happens to removed resources. The command is refused.', cli: 'az stack group create -g rg-arc-deploy -n stack-litware --template-file storage.bicep --parameters storageName=starclitware01', check: (s) => ev(s, 'cli', (d) => d.path === 'stack group create' && !(String(d.line).includes('--action-on-unmanage') && String(d.line).includes('--deny-settings-mode'))) },
      { text: 'Create the stack with **detachAll** and **denyDelete**.', cli: 'az stack group create -g rg-arc-deploy -n stack-litware --template-file storage.bicep --parameters storageName=starclitware01 --action-on-unmanage detachAll --deny-settings-mode denyDelete', check: (s) => ev(s, 'arc.stack', (d) => d.aou === 'detachAll' && d.deny === 'denyDelete') },
      { text: 'Create an **S1** plan, a web app and a **staging** slot.', cli: 'az appservice plan create -g rg-arc-deploy -n plan-arc-rel --sku S1 && az webapp create -g rg-arc-deploy -p plan-arc-rel -n app-arc-litware01 --runtime "NODE:20-lts" && az webapp deployment slot create -g rg-arc-deploy -n app-arc-litware01 --slot staging', check: (s) => ev(s, 'adm.app.slot', (d) => d.ok === true) },
      { text: 'Deploy the new build to **staging**, then **swap** it into production.', cli: 'az webapp deploy -g rg-arc-deploy -n app-arc-litware01 --slot staging --src-path app-v2.zip --type zip && az webapp deployment slot swap -g rg-arc-deploy -n app-arc-litware01 --slot staging', check: (s) => ev(s, 'adm.app.swap', (d) => d.action === 'swap') },
    ],
    wrap: 'what-if shows changes before they happen, a deployment stack tracks a set of resources and can protect them, and a slot swap releases a warmed-up build you can swap back.',
  },
];
