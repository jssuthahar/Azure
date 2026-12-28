import type { SceneSpec } from '@msdevbuild/config/scenes';

/** Key = az-305/<module>/<slug>. Each scene must truly fit its lesson. */
export const SCENES: Record<string, SceneSpec> = {
  'az-305/data-storage-solutions/choose-relational-data-store': { scene: 'az-arch-d/az-db-shelves', caption: 'From your own shelf (SQL on a VM) to one the library runs for you (SQL Database).' },
  'az-305/data-storage-solutions/choose-semi-structured-data-store': { scene: 'ai200-b/ai200-partition-boxes', caption: 'Query with the partition key to open one box instead of searching them all.' },
  'az-305/data-storage-solutions/choose-unstructured-data-store': { scene: 'az-arch-d/az-storage-types', caption: 'Files are a shared cupboard, disks are drives in a VM, and each shape of data has its place.' },
  'az-305/data-storage-solutions/balance-storage-features-performance-cost': { scene: 'az-arch-d/az-blob-tiers', caption: 'As data gets older it moves to cheaper tiers: Hot, Cool, Cold, then Archive.' },
  'az-305/data-storage-solutions/design-data-durability-and-protection': { scene: 'az-arch-c/az-redundancy-copies', caption: 'More copies, further apart: LRS, then ZRS, then GRS survives a whole region going down.' },
  'az-305/data-storage-solutions/design-relational-data-protection': { scene: 'az305-arch/arc-four-covers', caption: 'Lock the files, cover part of a value, show only your rows, or scramble a column even for the admin.' },
  'az-305/data-storage-solutions/design-database-scalability': { scene: 'az305-arch/arc-copies-and-slices', caption: 'Many reads: add copies. Too many writes for one database: cut it into shards.' },
  'az-305/data-storage-solutions/choose-database-service-and-compute-tier': { scene: 'az305-arch/arc-strong-or-sleepy', caption: 'Service tier is how strong it is. Compute tier is whether it stays awake or sleeps until a query comes.' },
  'az-305/data-storage-solutions/design-data-integration': { scene: 'az305-arch/arc-paper-round', caption: 'One nightly round collects from every source; a helper inside the locked one passes its data out.' },
  'az-305/data-storage-solutions/design-data-analysis': { scene: 'az305-arch/arc-bell-or-night-shift', caption: 'Urgent events ring the bell now; the rest wait for the night shift and its report.' },
};
