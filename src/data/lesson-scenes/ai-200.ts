import type { SceneSpec } from '@msdevbuild/config/scenes';

/** AI-200: one scene per lesson (see az-900.ts for how they are shown). */
const CT = 'ai-200/containers/';
const DA = 'ai-200/data-for-ai/';
const MF = 'ai-200/messaging-and-functions/';
const SM = 'ai-200/secure-and-monitor/';

export const AI200_SCENES: Record<string, SceneSpec> = {
  /* -------------------------------------------------------- containers */
  [`${CT}acr-tasks`]: { template: 'flow', data: { steps: ['Send source', 'ACR builds', 'Image in registry'], item: 'Dockerfile' }, caption: 'ACR Tasks builds the image in Azure, so you do not need Docker locally.' },
  [`${CT}aks-manifests`]: { template: 'lever', data: { machine: 'Deployment: replicas 3', from: '2 pods running', to: '3 pods running' }, caption: 'A manifest says what should run; Kubernetes keeps it that way.' },
  [`${CT}app-service-containers`]: { template: 'flow', data: { steps: ['Pull image', 'Add app settings', 'Key Vault secrets'], item: 'api:v1' }, caption: 'App Service runs your image and injects settings and Key Vault secrets.' },
  [`${CT}azure-container-apps`]: { template: 'router', data: { hub: 'Traffic split', targets: ['Revision 1 (80%)', 'Revision 2 (20%)'] }, caption: 'Container Apps can split traffic between revisions to test a new version.' },
  [`${CT}azure-container-registry`]: { template: 'store', data: { box: 'ACR: myreg.azurecr.io', item: 'api:1.4', op: 'both' }, caption: 'Push tagged images to your registry and pull them wherever they run.' },
  [`${CT}containers-for-ai-apps`]: { template: 'compare', data: { a: { title: 'Container Apps', note: 'Serverless, scales to zero.' }, b: { title: 'AKS', note: 'Full Kubernetes control.' }, pick: 'none' }, caption: 'App Service for simple web apps, Container Apps for serverless, AKS for full control.' },
  [`${CT}keda-scaling`]: { template: 'lever', data: { machine: 'KEDA: 5 msgs each', from: '1 replica', to: '8 replicas' }, caption: 'KEDA adds replicas as the queue grows and removes them when it empties.' },
  [`${CT}troubleshoot-containers`]: { template: 'checklist', data: { title: 'Pod not running?', items: ['ImagePullBackOff: image?', 'CrashLoopBackOff: logs?', 'Events: what failed?'] }, caption: 'Read the status, then the events and logs, to find why a container will not start.' },

  /* ------------------------------------------------------- data for AI */
  [`${DA}cosmos-db-change-feed`]: { template: 'flow', data: { steps: ['Item changes', 'Change feed', 'Processor reacts'], item: 'order #9' }, caption: 'The change feed hands every new or changed item to your processor in order.' },
  [`${DA}cosmos-db-rus-indexing-consistency`]: { template: 'compare', data: { a: { title: 'Point read', note: 'By id + partition: about 1 RU.' }, b: { title: 'Cross-partition query', note: 'Scans many: many RUs.' }, pick: 'a', verdict: 'Read by key' }, caption: 'Every operation costs Request Units; point reads are the cheapest.' },
  [`${DA}cosmos-db-sdk-and-queries`]: { template: 'router', data: { hub: 'Partition key: /class', targets: ['5A', '5B', '5C'], tags: ['Ana', 'Ben', 'Chen'] }, caption: 'The partition key decides which partition each item goes to.' },
  [`${DA}cosmos-db-vector-search`]: { template: 'flow', data: { steps: ['Embed query', 'VectorDistance', 'Nearest items'], item: 'red shoes' }, caption: 'Cosmos DB stores embeddings and finds the items closest in meaning.' },
  [`${DA}embeddings-and-vector-search`]: { template: 'flow', data: { steps: ['Text', 'Embedding model', 'Vector [0.12, …]'], item: 'my cat' }, caption: 'An embedding turns text into numbers; similar meanings land close together.' },
  [`${DA}pgvector-rag`]: { template: 'flow', data: { steps: ['Filter metadata', 'Order by <=>', 'Top chunks to LLM'], item: 'question' }, caption: 'Filter by metadata, sort by vector distance, and pass the best chunks to the model.' },
  [`${DA}postgresql-connect-and-query`]: { template: 'flow', data: { steps: ['Entra token', 'Connect (TLS)', 'Run SQL'], item: 'app' }, caption: 'Connect with a Microsoft Entra token over TLS, then run your queries.' },
  [`${DA}postgresql-performance-for-vectors`]: { template: 'lever', data: { machine: 'HNSW index', from: 'Full scan: 800 ms', to: 'Index: 15 ms' }, caption: 'A vector index and enough memory turn slow scans into fast searches.' },
  [`${DA}postgresql-schema-and-indexes`]: { template: 'stack', data: { title: 'documents table', layers: ['id: bigint', 'content: text', 'embedding: vector(1536)'] }, caption: 'Each column has one type; the vector column needs the pgvector extension.' },
  [`${DA}redis-caching`]: { template: 'store', data: { box: 'Redis (TTL 60 s)', item: 'price:42', op: 'both' }, caption: 'Cache-aside: check Redis first, otherwise read the database and cache the result.' },
  [`${DA}redis-vector-search`]: { template: 'gate', data: { gate: 'Semantic cache', good: 'Same meaning: hit', bad: 'New question: miss', target: 'Cached answer' }, caption: 'Redis vector search finds an earlier question with the same meaning and reuses its answer.' },

  /* ------------------------------------------- messaging and functions */
  [`${MF}deploy-function-apps`]: { template: 'flow', data: { steps: ['Pick a plan', 'Set app settings', 'Deploy code'], item: 'function app' }, caption: 'Choose the hosting plan, set app settings, then deploy your functions.' },
  [`${MF}event-grid`]: { template: 'router', data: { hub: 'Event Grid topic', targets: ['Function', 'Logic App', 'Webhook'], tags: ['order.created', 'order.paid', 'order.shipped'] }, caption: 'Event Grid pushes each event to the subscribers whose filter matches.' },
  [`${MF}functions-triggers-and-bindings`]: { template: 'flow', data: { steps: ['HTTP trigger', 'Function runs', 'Output binding'], item: 'request' }, caption: 'A trigger starts the function; bindings read and write data for you.' },
  [`${MF}service-bus-queues`]: { template: 'flow', data: { steps: ['Send', 'Queue', 'Receive + complete'], item: 'message' }, caption: 'A receiver locks a message, processes it, then completes it.' },
  [`${MF}service-bus-topics-and-dead-letters`]: { template: 'router', data: { hub: 'Topic: orders', targets: ['Billing', 'Shipping', 'Dead-letter'], tags: ['copy', 'copy', 'failed 10x'] }, caption: 'Every subscription gets its own copy; messages that keep failing go to dead-letter.' },

  /* ----------------------------------------------- secure and monitor */
  [`${SM}app-configuration`]: { template: 'lever', data: { machine: 'Feature flag', from: 'NewCheckout: off', to: 'NewCheckout: on' }, caption: 'Change settings and feature flags centrally, without redeploying.' },
  [`${SM}key-vault-secrets`]: { template: 'store', data: { box: 'Key Vault', item: 'db-password', op: 'both' }, caption: 'Secrets live in Key Vault; your app reads them using its managed identity.' },
  [`${SM}kql-logs-and-metrics`]: { template: 'flow', data: { steps: ['requests', 'where failed', 'summarize count()'], item: 'rows' }, caption: 'KQL filters and summarises logs to answer one question.' },
  [`${SM}opentelemetry-tracing`]: { template: 'flow', data: { steps: ['Web API', 'Queue', 'Worker', 'Database'], item: 'trace id' }, caption: 'One trace id follows a request through every service, timing each step.' },
};
