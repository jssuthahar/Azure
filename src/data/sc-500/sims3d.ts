/**
 * 3D scenes for SC-500 lessons. The scene builders are shared (src/lib/dc3d/),
 * so SC-500 starts on the security-relevant scenes that already exist: admin
 * identity, storage, compute, apps and network (AZ-104), governance and
 * identity (AZ-900), observability (AI-200) and multi-agent security (AI-500).
 * Step order matters: lesson-sims.ts opens a scene at a step index.
 */
import type { Sim3D } from '../az-900/sims3d';
import { SIMS3D as AZ } from '../az-900/sims3d';
import { SIMS3D_ADMIN as ADM } from '../az-104/sims3d';
import { SIMS3D_DEV as DEV } from '../ai-200/sims3d';
import { SIMS3D_MULTI as MAS } from '../ai-500/sims3d';

export const SIMS3D_SEC: Record<string, Sim3D> = {
  adminidentity: ADM.adminidentity,
  adminstorage: ADM.adminstorage,
  admincompute: ADM.admincompute,
  adminapps: ADM.adminapps,
  adminnet: ADM.adminnet,
  adminops: ADM.adminops,
  identity: AZ.identity,
  governance: AZ.governance,
  network: AZ.network,
  observe: DEV.observe,
  massecure: MAS.massecure,
};

/**
 * SC-500's own 3D scenes. Builders live in src/lib/dc3d/sec/; the step order
 * here matches them, and lesson-sims opens a scene at a step index.
 * Scores, counts and prices in the scenes are teaching numbers.
 */
export type SecMode3D = 'secposture' | 'secops';

const secposture: Sim3D = {
  title: 'Defender for Cloud: plans, recommendations, secure score and an attack path',
  steps: [
    { title: 'A small estate and its internet edge', text: 'This estate has two **virtual machines**, a **storage account** with sensitive data, a **SQL database** and a **Key Vault**. One VM has a public IP. Before you fix anything, look at it the way an attacker does: from the **internet edge**.', actions: [{ id: 'easm', label: '🔭 …we scan from the outside?', kind: 'ok' }] },
    { title: 'Turn on the Defender plans', text: '**Defender for Cloud** has a free tier, **foundational CSPM**, that gives recommendations and a secure score. **Defender plans** (Servers, Storage, Databases, Key Vault, AI services and more) add **threat protection** and are billed per resource. Turn them on per subscription.', actions: [{ id: 'plans', label: '🛡️ …we switch on the workload plans?', kind: 'ok' }, { id: 'free', label: '🆓 …we stay on the free tier only?', kind: 'plain' }, { id: 'off', label: '↺ Switch the plans off', kind: 'plain' }] },
    { title: 'Recommendations appear on resources', text: 'Defender for Cloud checks every resource against the **Microsoft cloud security benchmark** and the vulnerability scan. A **recommendation** names the resource, the risk and the fix. The red badges count the open ones. On servers, **agentless scanning** finds OS vulnerabilities and secrets on the disk without installing anything.', actions: [{ id: 'scan', label: '🔎 …Defender scans the estate?', kind: 'ok' }] },
    { title: 'Fix them and the secure score rises', text: 'The **secure score** is points earned out of points available. Each fixed recommendation adds points, and the heavy ones add the most. The score is a ratio, so a new unprotected resource can pull it down again.', actions: [{ id: 'fix-top', label: '🛠️ …I fix the heaviest one?', kind: 'ok' }, { id: 'fix-all', label: '✅ …I fix them all?', kind: 'ok' }, { id: 'reset', label: '↺ Start again', kind: 'plain' }] },
    { title: 'Standards turn findings into controls', text: 'A **regulatory standard** such as the Microsoft cloud security benchmark or **NIST SP 800-53** groups recommendations into **controls**. A control passes when its recommendations are fixed. Add a second standard and the same fixes count against it too.', actions: [{ id: 'nist', label: '➕ …we add NIST SP 800-53?', kind: 'plain' }, { id: 'fix-all', label: '✅ …I fix every recommendation?', kind: 'ok' }, { id: 'reset', label: '↺ Start again', kind: 'plain' }] },
    { title: 'An attack path joins three weak spots', text: '**Defender CSPM** adds **attack path analysis**. It joins findings that look small alone: a VM reachable from the internet, a **managed identity** with a strong role, and a storage account with sensitive data. Together they are a route a real attacker could walk.', actions: [{ id: 'trace', label: '🚨 …the attacker walks the path?', kind: 'danger' }] },
    { title: 'Break the path by fixing one link', text: 'You don\'t need to fix everything to stop the attack. Cut **one link** and the path is gone from the list: close the management ports, or cut the identity down to the role it needs. Fix the links that sit on the path first, and the rest later.', actions: [{ id: 'cut-port', label: '🔒 …we close RDP to the internet?', kind: 'ok' }, { id: 'cut-role', label: '🔑 …we trim the identity role?', kind: 'ok' }, { id: 'cut-sql', label: '📝 …we only turn on SQL auditing?', kind: 'danger' }, { id: 'reset', label: '↺ Reopen the path', kind: 'plain' }] },
    { title: 'Plans raise alerts when an attack is live', text: 'Posture is about what could go wrong. **Threat protection** is about what is happening now. Even a tidy estate gets probed, and each plan watches its own kind of resource: brute force on a VM, SQL injection on a database, odd access to a vault, malware in a blob.', actions: [{ id: 'vm-brute', label: '🔨 …someone brute forces RDP on the VM?', kind: 'danger' }, { id: 'sql-inj', label: '💉 …a query looks like SQL injection?', kind: 'danger' }, { id: 'kv-odd', label: '🕵️ …a TOR address reads the Key Vault?', kind: 'danger' }, { id: 'st-mal', label: '🦠 …a user uploads malware to storage?', kind: 'danger' }] },
  ],
};

const secops: Sim3D = {
  title: 'Microsoft Sentinel: connectors, tiers, rule, incident, automation and playbook',
  steps: [
    { title: 'One workspace, three roles', text: '**Microsoft Sentinel** runs on a **Log Analytics workspace**. Access is Azure RBAC on the workspace\'s resource group. **Reader** can look, **Responder** can work incidents, **Contributor** can build rules and other content. Give people the smallest role that does the job.', actions: [{ id: 'r-assign', label: '👀 …a Reader assigns an incident?', kind: 'danger' }, { id: 'r-resp', label: '🧑‍💻 …a Responder assigns it?', kind: 'ok' }, { id: 'r-rule', label: '✏️ …a Responder edits a rule?', kind: 'danger' }, { id: 'r-contrib', label: '🛠️ …a Contributor builds a rule?', kind: 'ok' }] },
    { title: 'Content hub and data connectors', text: 'The **Content hub** holds **solutions**: a data connector, plus the detection rules, workbooks and playbooks that go with it. A **data connector** is the pipe from a source into a table. Microsoft services connect in a few clicks.', actions: [{ id: 'install', label: '📦 …we install a solution?', kind: 'ok' }, { id: 'stream', label: '🔌 …we connect Entra, Activity and Microsoft 365?', kind: 'ok' }, { id: 'noperm', label: '🚫 …the connector has no rights on the source?', kind: 'danger' }] },
    { title: 'Syslog, CEF and Windows events', text: 'Servers and appliances need the **Azure Monitor Agent** plus a **data collection rule** (DCR). **Windows** Security events land in `SecurityEvent`, Linux **Syslog** in `Syslog`, and **CEF** messages from a firewall, through a Linux forwarder, in `CommonSecurityLog`.', actions: [{ id: 'win', label: '🖥️ …Windows events flow?', kind: 'ok' }, { id: 'syslog', label: '🐧 …Syslog flows?', kind: 'ok' }, { id: 'cef', label: '🧱 …CEF flows from the firewall?', kind: 'ok' }, { id: 'nodcr', label: '🚫 …there is no data collection rule?', kind: 'danger' }] },
    { title: 'Two shelves, custom tables and retention', text: 'The workspace keeps data in **tables** on two shelves. The **analytics tier** is fast and runs rules. The **data lake tier** is cheaper for large, rarely queried data. A **custom table** ends in `_CL`. **Retention** is set per table: how long it stays queryable.', actions: [{ id: 'custom', label: '➕ …we create a custom table?', kind: 'ok' }, { id: 'lake', label: '💧 …we move noisy firewall logs to the lake?', kind: 'plain' }, { id: 'retain', label: '🕰️ …we keep sign-ins for two years?', kind: 'ok' }, { id: 'back', label: '↺ Reset the shelves', kind: 'plain' }] },
    { title: 'An analytics rule watches the data', text: 'An **analytics rule** runs a **KQL** query on a schedule against the analytics tier. When it finds a match it raises an **alert**. The same idea works over Microsoft 365 audit data, such as a user downloading hundreds of files in a minute.', actions: [{ id: 'fire', label: '🔑 …a user fails to sign in ten times?', kind: 'danger' }, { id: 'audit', label: '📥 …a user downloads 500 files in a minute?', kind: 'danger' }, { id: 'noisy', label: '📢 …the query is far too broad?', kind: 'danger' }] },
    { title: 'Alerts group into one incident', text: 'An **incident** is the analyst\'s unit of work. **Alert grouping** puts alerts about the same entities, such as one account or one IP, into the same incident, with the alerts, entities and a timeline together.', actions: [{ id: 'group', label: '🗂️ …alerts are grouped by account?', kind: 'ok' }, { id: 'split', label: '🗃️ …grouping is off?', kind: 'danger' }] },
    { title: 'An automation rule assigns the incident', text: 'An **automation rule** fires when an incident is created or updated. It checks **conditions**, then runs **actions**: set the owner, change the status or severity, add a tag, close known noise or run a playbook. Rules run in the order you set.', actions: [{ id: 'assign', label: '⚙️ …a High incident arrives?', kind: 'ok' }, { id: 'noisy-close', label: '🧹 …a test alert arrives?', kind: 'plain' }] },
    { title: 'A playbook isolates the host', text: 'A **playbook** is a **Logic App** that Sentinel can start from an automation rule or by hand. This one reads the host from the incident and asks **Microsoft Defender for Endpoint** to isolate it. Sentinel needs permission on the playbook, and the playbook needs rights on the machine.', actions: [{ id: 'isolate', label: '🔒 …the playbook runs?', kind: 'ok' }, { id: 'pbperm', label: '🚫 …Sentinel has no permission on the playbook?', kind: 'danger' }, { id: 'release', label: '↺ Release the host', kind: 'plain' }] },
  ],
};

export const SIMS3D_SECSCENES: Record<SecMode3D, Sim3D> = { secposture, secops };
Object.assign(SIMS3D_SEC, SIMS3D_SECSCENES);
