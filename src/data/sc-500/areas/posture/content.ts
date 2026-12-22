/**
 * SC-500 posture area: the 3D scene step and portal walkthrough for each
 * lesson. 3D scenes are the shared ones in ../../sims3d.ts (step order matters):
 * governance (3 Azure Policy, 8 Monitor and Advisor), identity (4 external
 * identities), adminidentity (4 role assignment), adminops (0 retention,
 * 1 diagnostic settings and the activity log, 3 alert into an action group),
 * observe (5 tables, 6 KQL) and massecure (0 identity, role and network path).
 */
import type { LessonSims } from '../../../az-900/lesson-sims';

export const SIMS: Record<string, LessonSims> = {
  'defender-cspm-and-attack-paths': { d3: { mode: 'secposture', start: 5, intro: 'Walk the attacker\'s route from the internet to the storage account, then cut one link.' }, tour: { id: 'sec-defender-cspm', intro: 'Turn on Defender CSPM, read an attack path, then add a compliance standard.' } },
  'workload-protection-plans-and-multicloud': { d3: { mode: 'secposture', start: 1, intro: 'Switch on the workload plans and watch a shield land on each kind of resource.' }, tour: { id: 'sec-defender-plans-aws', intro: 'Switch on workload plans, then connect an AWS account with CloudFormation.' } },
  'vulnerability-management-and-easm': { d3: { mode: 'secposture', start: 2, intro: 'Run the scan and read the badge on each resource.' }, tour: { id: 'sec-vuln-easm', intro: 'Set VM scanning, then create a Defender EASM resource and a discovery group.' } },
  'sentinel-workspaces-and-roles': { d3: { mode: 'secops', start: 0, intro: 'Try each Sentinel role and see what it can and can\'t do.' }, tour: { id: 'sec-sentinel-workspace-roles', intro: 'Create a workspace, assign roles on its resource group and connect it to the Defender portal.' } },
  'sentinel-content-hub-and-connectors': { d3: { mode: 'secops', start: 1, intro: 'Install a solution, connect the Microsoft sources, then connect with no rights.' }, tour: { id: 'sec-sentinel-content-hub', intro: 'Install a solution, connect Azure Activity and see the diagnostic-setting route.' } },
  'sentinel-syslog-cef-windows-events': { d3: { mode: 'secops', start: 2, intro: 'Send Windows, Syslog and CEF logs into their tables, then try with no collection rule.' }, tour: { id: 'sec-sentinel-syslog-cef-windows', intro: 'Build the data collection rules for CEF and for Windows Security events.' } },
  'sentinel-custom-tables-and-retention': { d3: { mode: 'secops', start: 3, intro: 'Add a custom table, move noisy logs to the data lake and extend retention.' }, tour: { id: 'sec-sentinel-tables-retention', intro: 'Create a custom table, then set retention and tier.' } },
  'sentinel-automation-and-playbooks': { d3: { mode: 'secops', start: 6, intro: 'Let an automation rule assign the incident, then run the playbook that isolates the host.' }, tour: { id: 'sec-sentinel-automation', intro: 'Create an automation rule, grant playbook permission and read a playbook trigger.' } },
  'purview-audit-in-defender-xdr': { d3: { mode: 'secops', start: 4, intro: 'Download 500 files in a minute and watch the rule over the audit table fire.' }, tour: { id: 'sec-purview-audit', intro: 'Search the audit log, then query the same activity in advanced hunting.' } },
  'security-copilot-setup': { d3: { mode: 'massecure', start: 0, intro: 'Each agent gets its own identity, role and network path. Compare that with using a person\'s account.' }, tour: { id: 'sec-security-copilot', intro: 'Create SCU capacity, set roles and plugin rules, then set up an agent.' } },
};
