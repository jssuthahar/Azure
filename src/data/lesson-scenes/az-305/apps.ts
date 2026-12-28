import type { SceneSpec } from '@msdevbuild/config/scenes';

/** Key = az-305/<module>/<slug>. Each scene must truly fit its lesson. */
const M = 'az-305/infrastructure-solutions/';
export const SCENES: Record<string, SceneSpec> = {
  [`${M}choose-compute-components`]: { scene: 'az-arch-b/az-compute-homes', caption: 'A VM is a whole house, a container a caravan, a function a pop-up tent: pick by what you need.' },
  [`${M}design-virtual-machine-solution`]: { scene: 'az-arch-a/az-scaleset-bakery', caption: 'More bakers when the queue is long, fewer when it is quiet: that is what a scale set does.' },
  [`${M}design-container-solution`]: { scene: 'ai200-a/ai200-host-choice', caption: 'App Service for simple apps, Container Apps for serverless, AKS for full control.' },
  [`${M}design-serverless-solution`]: { scene: 'az-cc-batch4/az-serverless-lights', caption: 'Lights that switch on only when someone passes: you pay only while it runs.' },
  [`${M}design-messaging-architecture`]: { scene: 'ai200-a/ai200-topic-copies', caption: 'Every subscription gets its own copy; messages that keep failing go to dead-letter.' },
  [`${M}design-event-driven-architecture`]: { scene: 'ai200-a/ai200-event-grid', caption: 'Event Grid pushes each event to the subscribers whose filter matches, with retries.' },
  [`${M}design-api-integration`]: { scene: 'sc500-cp/sc500-icecream-queue', caption: 'A limit at the gateway stops one hungry caller from taking everything.' },
  [`${M}design-caching-solution`]: { scene: 'ai200-b/ai200-redis-sticky', caption: 'Check the cache first; on a miss read the database and cache it with a TTL.' },
  [`${M}design-application-configuration`]: { scene: 'ai200-b/ai200-app-config', caption: 'Change settings and feature flags in one place; every app picks them up without redeploying.' },
  [`${M}design-automated-deployment`]: { scene: 'az104-co/az104-slot-swap', caption: 'Set up v2 in staging, then swap it into production in one move with no downtime.' },
  'az-305/infrastructure-solutions/design-batch-processing-solution': { scene: 'az305-arch/arc-plate-washers', caption: 'The pool washes the pile. If a Spot node leaves, its plate is washed again by someone else.' },
};
