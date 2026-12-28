import type { SceneSpec } from '@msdevbuild/config/scenes';

const M = 'az-305/infrastructure-solutions/';

/** Key = az-305/<module>/<slug>. Only scenes that already exist and truly fit the lesson. */
export const SCENES: Record<string, SceneSpec> = {
  [`${M}evaluate-migration-with-cloud-adoption-framework`]: { template: 'flow', data: { steps: ['Strategy', 'Plan', 'Ready', 'Adopt'], item: 'Workload' }, caption: 'Say why you are moving, plan the waves, get the landing zone ready, then move.' },
  [`${M}assess-workloads-for-migration`]: { template: 'checklist', data: { title: 'Before moving', items: ['What exists', 'Who talks to whom', 'How busy', 'Can it move'] }, caption: 'Count, map, measure, then check readiness. In that order.' },
  [`${M}migrate-workloads-to-iaas-and-paas`]: { template: 'flow', data: { steps: ['Replicate', 'Test', 'Cut over', 'Keep old off'], item: 'Server' }, caption: 'Copy while it runs, prove it in a sandbox, switch, and keep a way back.' },
  [`${M}migrate-databases-to-azure`]: { template: 'compare', data: { a: { title: 'Offline', note: 'down while copying' }, b: { title: 'Online', note: 'down at cutover' }, pick: 'b', verdict: 'When downtime hurts' }, caption: 'The downtime the business accepts picks the method.' },
  [`${M}migrate-unstructured-data`]: { template: 'router', data: { hub: 'Your files', targets: ['AzCopy', 'Data Box', 'File Sync'], tags: ['wire', 'courier', 'cache'] }, caption: 'Size and bandwidth decide whether data goes over the wire, by courier or stays cached on site.' },
  [`${M}design-internet-connectivity`]: { template: 'gate', data: { gate: 'NAT gateway', good: 'Outbound', bad: 'Inbound', target: 'Private VM' }, caption: 'The door only opens outwards: your VM can call out, strangers cannot call in.' },
  [`${M}design-on-premises-connectivity`]: { template: 'compare', data: { a: { title: 'VPN', note: 'over internet' }, b: { title: 'ExpressRoute', note: 'private line' }, pick: 'both', verdict: 'VPN as backup' }, caption: 'A tunnel on the public road, or a private road. Many designs keep both.' },
  [`${M}optimize-network-performance`]: { template: 'lever', data: { machine: 'Latency', from: 'Far apart', to: 'Side by side' }, caption: 'Shorter paths are faster: same place, hardware offload and edge caches.' },
  [`${M}optimize-network-security`]: { template: 'stack', data: { title: 'Defence in depth', layers: ['DDoS', 'Firewall and WAF', 'NSG', 'Private Link'] }, caption: 'No single wall. Each layer catches what the one before it misses.' },
  [`${M}design-load-balancing-and-routing`]: { template: 'router', data: { hub: 'Request', targets: ['Front Door', 'App Gateway', 'Load Balancer'], tags: ['global', 'regional', 'TCP'] }, caption: 'Ask global or regional, HTTP or not, and the right door is obvious.' },
};
