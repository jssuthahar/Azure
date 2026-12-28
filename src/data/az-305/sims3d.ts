/**
 * 3D scenes for AZ-305 lessons. The scene builders are shared (src/lib/dc3d/),
 * so most lessons open a scene another exam already has, at the step that shows
 * the design decision. AZ-305's own scenes live in src/lib/dc3d/arch/ and their
 * step text sits next to the area that owns them.
 */
import type { Sim3D } from '../az-900/sims3d';
import { SIMS3D as AZ } from '../az-900/sims3d';
import { SIMS3D_ADMIN as ADM } from '../az-104/sims3d';
import { SIMS3D_DEV as DEV } from '../ai-200/sims3d';
import { SCENE as arcrecover } from './areas/continuity/scene';
import { SCENE as arcmigrate } from './areas/platform/scene';

/** Scenes built for AZ-305. */
export const SIMS3D_ARCHSCENES: Record<'arcrecover' | 'arcmigrate', Sim3D> = { arcrecover, arcmigrate };

export const SIMS3D_ARCH: Record<string, Sim3D> = {
  zones: AZ.zones, regions: AZ.regions, redundancy: AZ.redundancy, scale: AZ.scale, network: AZ.network, governance: AZ.governance, identity: AZ.identity,
  adminidentity: ADM.adminidentity, adminstorage: ADM.adminstorage, admincompute: ADM.admincompute, adminapps: ADM.adminapps, adminnet: ADM.adminnet, adminops: ADM.adminops,
  containers: DEV.containers, vectordata: DEV.vectordata, messaging: DEV.messaging, observe: DEV.observe,
  ...SIMS3D_ARCHSCENES,
};
