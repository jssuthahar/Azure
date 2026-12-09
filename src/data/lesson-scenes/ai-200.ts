import type { SceneSpec } from '@msdevbuild/config/scenes';

/** AI-200: one scene per lesson (see az-900.ts for how they are shown). */
const CT = 'ai-200/containers/';
const DA = 'ai-200/data-for-ai/';
const MF = 'ai-200/messaging-and-functions/';
const SM = 'ai-200/secure-and-monitor/';

export const AI200_SCENES: Record<string, SceneSpec> = {
  /* -------------------------------------------------------- containers */
  [`${CT}acr-tasks`]: { scene: 'ai200-a/ai200-acr-tasks', caption: 'Send the source; ACR builds the image in the cloud and stores it in the registry.' },
  [`${CT}aks-manifests`]: { scene: 'ai200-a/ai200-aks-desired', caption: 'The manifest says three replicas; when one dies, Kubernetes starts a new one.' },
  [`${CT}app-service-containers`]: { scene: 'ai200-a/ai200-appsvc-settings', caption: 'The image stays the same; app settings and Key Vault references are added at run time.' },
  [`${CT}azure-container-apps`]: { scene: 'ai200-a/ai200-revisions-cast', caption: 'Split traffic between revisions, then move fully to the new one when it is good.' },
  [`${CT}azure-container-registry`]: { scene: 'ai200-a/ai200-acr-library', caption: 'Repositories hold tagged images; push them in and pull them out to run.' },
  [`${CT}containers-for-ai-apps`]: { scene: 'ai200-a/ai200-host-choice', caption: 'App Service for simple apps, Container Apps for serverless, AKS for full control.' },
  [`${CT}keda-scaling`]: { scene: 'ai200-a/ai200-keda-counters', caption: 'KEDA adds a replica for every N queued messages and scales back to zero.' },
  [`${CT}troubleshoot-containers`]: { scene: 'ai200-a/ai200-pod-detective', caption: 'Read the events and logs: ImagePullBackOff means a bad image, CrashLoopBackOff a crashing app.' },

  /* ------------------------------------------------------- data for AI */
  [`${DA}cosmos-db-change-feed`]: { scene: 'ai200-b/ai200-change-feed', caption: 'Every change is written in order; the processor reads each new one and acts on it.' },
  [`${DA}cosmos-db-rus-indexing-consistency`]: { scene: 'ai200-b/ai200-ru-tokens', caption: 'A point read costs about 1 RU; a cross-partition query costs many.' },
  [`${DA}cosmos-db-sdk-and-queries`]: { scene: 'ai200-b/ai200-partition-boxes', caption: 'Query with the partition key to open one box instead of searching them all.' },
  [`${DA}cosmos-db-vector-search`]: { scene: 'ai200-b/ai200-cosmos-vector', caption: 'Similar items get close codes; VectorDistance finds the nearest ones.' },
  [`${DA}embeddings-and-vector-search`]: { scene: 'ai200-b/ai200-embedding-map', caption: 'Embeddings put sentences on a map where similar meanings sit close together.' },
  [`${DA}pgvector-rag`]: { scene: 'ai200-b/ai200-pgvector-rag', caption: 'Filter by metadata, order by vector distance, pass the closest chunks to the model.' },
  [`${DA}postgresql-connect-and-query`]: { scene: 'ai200-b/ai200-pg-connect', caption: 'Connect with an Entra token over TLS, then run your SQL.' },
  [`${DA}postgresql-performance-for-vectors`]: { scene: 'ai200-b/ai200-pg-hnsw', caption: 'An HNSW index jumps to the right shelf instead of scanning every row.' },
  [`${DA}postgresql-schema-and-indexes`]: { scene: 'ai200-b/ai200-pg-schema', caption: 'Each column has one job; the vector column needs the pgvector extension.' },
  [`${DA}redis-caching`]: { scene: 'ai200-b/ai200-redis-sticky', caption: 'Check the cache first; on a miss read the database and cache it with a TTL.' },
  [`${DA}redis-vector-search`]: { scene: 'ai200-b/ai200-semantic-cache', caption: 'A new question close in meaning to an old one reuses the cached answer.' },

  /* ------------------------------------------- messaging and functions */
  [`${MF}deploy-function-apps`]: { scene: 'ai200-a/ai200-function-plans', caption: 'Flex Consumption adds instances only when work arrives.' },
  [`${MF}event-grid`]: { scene: 'ai200-a/ai200-event-grid', caption: 'Event Grid pushes each event to the subscribers whose filter matches, with retries.' },
  [`${MF}functions-triggers-and-bindings`]: { scene: 'ai200-a/ai200-vending-function', caption: 'The trigger starts the function; bindings read and write data for you.' },
  [`${MF}service-bus-queues`]: { scene: 'ai200-a/ai200-queue-sheets', caption: 'Peek-lock a message, process it, complete it; if processing fails, it goes back on the queue.' },
  [`${MF}service-bus-topics-and-dead-letters`]: { scene: 'ai200-a/ai200-topic-copies', caption: 'Every subscription gets its own copy; messages that keep failing go to dead-letter.' },

  /* ----------------------------------------------- secure and monitor */
  [`${SM}app-configuration`]: { scene: 'ai200-b/ai200-app-config', caption: 'Change settings and feature flags in one place; every app picks them up without redeploying.' },
  [`${SM}key-vault-secrets`]: { scene: 'ai200-b/ai200-keyvault-office', caption: 'The app shows its managed identity and gets the secret from Key Vault.' },
  [`${SM}kql-logs-and-metrics`]: { scene: 'ai200-b/ai200-kql-receipts', caption: 'Filter, summarise and rank in one query instead of reading every row.' },
  [`${SM}opentelemetry-tracing`]: { scene: 'ai200-b/ai200-otel-parcel', caption: 'One trace id follows the request through every service, timing each stop.' },
};
