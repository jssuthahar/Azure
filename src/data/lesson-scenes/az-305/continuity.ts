import type { SceneSpec } from '@msdevbuild/config/scenes';

const BC = 'az-305/business-continuity-solutions/';

/** Key = az-305/<module>/<slug>. Only scenes that already exist and truly fit the lesson. */
export const SCENES: Record<string, SceneSpec> = {
  [`${BC}design-recovery-objectives-and-site-recovery`]: { scene: 'az104-mb/az104-site-recovery', caption: 'A copy is kept in another region; when the primary fails, you fail over and carry on there.' },
  [`${BC}design-compute-backup-and-recovery`]: { scene: 'az104-mb/az104-backup-policy', caption: 'A nightly backup into the vault; the policy keeps the last N and deletes older ones.' },
  [`${BC}design-database-backup-and-recovery`]: { scene: 'az104-mb/az104-restore-tower', caption: 'Restore just the one thing that broke, from an earlier recovery point.' },
  [`${BC}design-unstructured-data-backup`]: { scene: 'az104-st/az104-share-snapshot', caption: 'A snapshot is a photo of the data at 2 pm; restore a deleted file from it.' },
  [`${BC}design-compute-high-availability`]: { scene: 'az104-co/az104-fault-domains', caption: 'VMs on different fault domains: one rack fails, the other VM keeps running.' },
  [`${BC}design-relational-data-high-availability`]: { scene: 'az-cc-batch4/az-ha-bulbs', caption: 'Many bulbs: one breaks and the room stays bright. Copies keep your app up.' },
  [`${BC}design-nonrelational-data-high-availability`]: { scene: 'az-arch-c/az-redundancy-copies', caption: 'More copies, further apart: LRS, then ZRS, then GRS survives a whole region going down.' },
};
