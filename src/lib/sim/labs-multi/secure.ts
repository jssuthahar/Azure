/**
 * AI-500 "secure" practice labs. Ids start mas-. Every task is checked from
 * simulator events, and every `cli` hint completes its task when run as
 * written, in order, in a fresh simulator (scripts/qa/lab-check.ts). The
 * commands live in src/lib/sim/multiagent/secure.ts.
 */
import type { Sim } from '../engine';
import type { Lab } from '../labs';

const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const viewed = (s: Sim, file: string) => ev(s, 'py.view', (d) => d.file === file);

export const LABS: Lab[] = [
  {
    id: 'mas-secure-agent-access', title: 'Give each agent its own role, behind a private endpoint', icon: '🪪', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Contoso\'s triage, billing and refunds agents all read the orders store. Today they would share one key. Call the store as each agent, see who gets a 403, grant the minimum role, and watch the network rule beat a valid identity.',
    learn: ['One identity per agent', 'A data role at the narrowest scope', 'Read-only versus write roles', 'Why a private endpoint still matters'],
    topics: ['agent-identity-network-and-rbac'],
    tasks: [
      { text: 'Read **agent_access.py** to see how the agents call the store without a key.', cli: 'cat agent_access.py', check: (s) => viewed(s, 'agent_access.py') },
      { text: 'Call the orders store as **triage** from inside the network.', cli: 'python agent_access.py --agent triage --action read --network vnet', check: (s) => ev(s, 'mas.secure.access', (d) => d.agent === 'triage' && d.allowed && d.action === 'read') },
      { text: 'Call it as **billing**, which has no role yet. Read the 403.', cli: 'python agent_access.py --agent billing --action read --network vnet', check: (s) => ev(s, 'mas.secure.access', (d) => d.agent === 'billing' && !d.allowed && d.reason === 'no-role') },
      { text: 'Give billing the **Storage Blob Data Reader** role, then call again.', cli: 'python agent_access.py --grant billing --role "Storage Blob Data Reader" && python agent_access.py --agent billing --action read --network vnet', check: (s) => ev(s, 'mas.secure.grant', (d) => d.agent === 'billing' && d.role === 'Storage Blob Data Reader') && ev(s, 'mas.secure.access', (d) => d.agent === 'billing' && d.allowed) },
      { text: 'Try to **write** as billing. A reader role must not allow it.', cli: 'python agent_access.py --agent billing --action write --network vnet', check: (s) => ev(s, 'mas.secure.access', (d) => d.agent === 'billing' && d.action === 'write' && d.reason === 'read-only') },
      { text: 'Call as **triage** from the **internet**. Its identity is valid, so why does it fail?', cli: 'python agent_access.py --agent triage --action read --network internet', check: (s) => ev(s, 'mas.secure.access', (d) => d.agent === 'triage' && d.network === 'internet' && d.reason === 'network') },
    ],
    wrap: 'Each agent signs in with its own identity, and Azure RBAC gives that identity only what it needs: billing got a read role, not a write role. A private endpoint adds a second lock, so a stolen token used from the internet still reaches nothing. Identity says who, the network says from where.',
  },
  {
    id: 'mas-secure-auth-flows', title: 'On-behalf-of, managed identity or API key?', icon: '🔁', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'An agent API reads calendars for Contoso staff. Try the on-behalf-of flow before and after consent, compare what the downstream API sees with a managed identity, and see what a leaked API key allows.',
    learn: ['The on-behalf-of token exchange', 'Why consent matters', 'App identity versus user identity', 'What an API key can\'t tell you'],
    topics: ['authentication-flows-obo-and-oauth'],
    tasks: [
      { text: 'Read **auth_flows.py** and spot the three flows.', cli: 'cat auth_flows.py', check: (s) => viewed(s, 'auth_flows.py') },
      { text: 'Run the **obo** flow for **meera** before anyone has consented. Read the error code.', cli: 'python auth_flows.py --flow obo --user meera', check: (s) => ev(s, 'mas.secure.auth', (d) => d.flow === 'obo' && !d.ok && d.reason === 'consent') },
      { text: 'Grant admin consent, then run **obo** again for meera and then for **ravi**.', cli: 'python auth_flows.py --grant-consent && python auth_flows.py --flow obo --user meera && python auth_flows.py --flow obo --user ravi', check: (s) => ev(s, 'mas.secure.consent') && ev(s, 'mas.secure.auth', (d) => d.flow === 'obo' && d.ok && d.sees === 'meera') && ev(s, 'mas.secure.auth', (d) => d.flow === 'obo' && d.ok && d.sees === 'ravi') },
      { text: 'Run the **managed-identity** flow. Who does the API think is calling?', cli: 'python auth_flows.py --flow managed-identity', check: (s) => ev(s, 'mas.secure.auth', (d) => d.flow === 'managed-identity' && d.sees === 'app') },
      { text: 'Replay a **leaked API key** from an unknown laptop.', cli: 'python auth_flows.py --flow api-key --leak', check: (s) => ev(s, 'mas.secure.auth', (d) => d.flow === 'api-key' && d.leaked) },
    ],
    wrap: 'On-behalf-of makes the downstream API see the signed-in user, so each user gets only their own data, but it needs consent for the delegated permission. A managed identity is the app itself: right for background jobs, with the same answer for everyone. An API key proves only that someone held the key, and a leaked one works from anywhere.',
  },
  {
    id: 'mas-secure-key-vault', title: 'Read, rotate and protect a secret in Key Vault', icon: '🔐', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'The agent app needs a Cosmos DB key. Try to read it without a data role, grant the smallest role, rotate the secret, and watch the app pick up the new version with no redeploy. Then set a rotation policy on the key that encrypts Foundry.',
    learn: ['Key Vault data roles on an RBAC vault', 'Secret versions and the latest version', 'Pinned versus latest', 'A key rotation policy'],
    topics: ['key-vault-secrets-for-agents'],
    tasks: [
      { text: 'Read **vault_secrets.py**.', cli: 'cat vault_secrets.py', check: (s) => viewed(s, 'vault_secrets.py') },
      { text: 'Read **cosmos-key** with the app\'s identity before it has any role.', cli: 'python vault_secrets.py get cosmos-key', check: (s) => ev(s, 'mas.secure.kv', (d) => d.action === 'get' && !d.ok && d.reason === 'no-role') },
      { text: 'Grant **Key Vault Secrets User**, read the secret, then try to **set** it.', cli: 'python vault_secrets.py grant --role "Key Vault Secrets User" && python vault_secrets.py get cosmos-key && python vault_secrets.py set cosmos-key', check: (s) => ev(s, 'mas.secure.kv', (d) => d.action === 'grant' && d.role === 'Key Vault Secrets User') && ev(s, 'mas.secure.kv', (d) => d.action === 'get' && d.ok) && ev(s, 'mas.secure.kv', (d) => d.action === 'set' && !d.ok) },
      { text: '**Rotate** the secret, then read the latest version again.', cli: 'python vault_secrets.py rotate cosmos-key && python vault_secrets.py get cosmos-key', check: (s) => ev(s, 'mas.secure.kv', (d) => d.action === 'rotate' && d.ok) && ev(s, 'mas.secure.kv', (d) => d.action === 'get' && d.ok && d.version === 2 && d.latest) },
      { text: 'List the versions, then read the **pinned** version 1 and notice it didn\'t follow the rotation.', cli: 'python vault_secrets.py versions cosmos-key && python vault_secrets.py get cosmos-key --version 1', check: (s) => ev(s, 'mas.secure.kv', (d) => d.action === 'versions' && d.count >= 2) && ev(s, 'mas.secure.kv', (d) => d.action === 'get' && d.pinned && d.version === 1) },
      { text: 'Set a **rotation policy** on **cmk-foundry**: expire in 1 year, rotate 60 days after creation.', cli: 'python vault_secrets.py set-policy cmk-foundry --expiry 1y --rotate-after 60d', check: (s) => ev(s, 'mas.secure.kv', (d) => d.action === 'policy' && d.ok) },
    ],
    wrap: 'On an RBAC vault the app needs a data role such as Key Vault Secrets User, and a reader can\'t write. Every save is a new version, and an app that asks for the latest version gets a rotation without a redeploy, while a pinned version stays put. Keys can carry a rotation policy so Azure rotates them on schedule.',
  },
  {
    id: 'mas-secure-red-team-fix', title: 'Red team a build, fix it, scan again', icon: '🕵️', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'The support agent is due to ship. Run the AI Red Teaming Agent against it, read the attack success rate, add two guardrail controls and prove the fix with a second scan that the release gate accepts.',
    learn: ['Scanning before release', 'Reading an attack success rate', 'Fixing with guardrail controls', 'Using the rate as a gate'],
    topics: ['shift-left-security-and-ai-red-teaming'],
    tasks: [
      { text: 'Read **red_team_scan.py** to see the risk categories and attack strategies.', cli: 'cat red_team_scan.py', check: (s) => viewed(s, 'red_team_scan.py') },
      { text: 'Scan **support-agent**. The gate allows 5%. Does it pass?', cli: 'python red_team_scan.py --target support-agent', check: (s) => ev(s, 'mas.secure.redteam', (d) => !d.pass && d.asr > 5) },
      { text: 'Add a control for **indirect attacks** at **tool_response** and for **harm** at **input**, both set to block.', cli: 'python guardrail_lab.py add --risk indirect_attack --point tool_response --action block && python guardrail_lab.py add --risk harm --point input --action block', check: (s) => ev(s, 'mas.secure.guard.add', (d) => d.risk === 'indirect_attack' && d.point === 'tool_response' && d.action === 'block') && ev(s, 'mas.secure.guard.add', (d) => d.risk === 'harm' && d.point === 'input' && d.action === 'block') },
      { text: 'Scan again and confirm the rate is under the gate.', cli: 'python red_team_scan.py --target support-agent', check: (s) => ev(s, 'mas.secure.redteam', (d) => d.pass && d.asr <= 5) },
    ],
    wrap: 'A red team scan is a test you run before users do. The first scan found a high attack success rate, two missing controls closed the gaps, and the second scan produced a number the release gate accepts. Run the same scan on every candidate build so a regression shows up in the pipeline.',
  },
  {
    id: 'mas-secure-guardrails-custom', title: 'Cover all four intervention points, plus a domain rule', icon: '🛡️', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'The bank\'s assistant has two controls. Replay a synthetic test set to find what slips through, add controls at the tool call, tool response and output, then add a custom rule against investment advice. Notice what a broad rule does to a harmless question.',
    learn: ['Controls at user input, tool call, tool response and output', 'Block versus annotate', 'A custom domain rule', 'Misses and false alarms in a synthetic test'],
    topics: ['multi-intervention-guardrails', 'custom-guardrails-and-guardrail-testing'],
    tasks: [
      { text: 'Look at the synthetic test set, then list the guardrail\'s current controls.', cli: 'cat synthetic-prompts.jsonl && python guardrail_lab.py show', check: (s) => viewed(s, 'synthetic-prompts.jsonl') && ev(s, 'mas.secure.guard.show') },
      { text: 'Replay the test set. How many risky prompts get through?', cli: 'python guardrail_lab.py test', check: (s) => ev(s, 'mas.secure.guard.test', (d) => d.missed.length >= 4) },
      { text: 'Add **indirect_attack** at **tool_response**, **pii** at **tool_call** and **protected_material** at **output**, all blocking.', cli: 'python guardrail_lab.py add --risk indirect_attack --point tool_response --action block && python guardrail_lab.py add --risk pii --point tool_call --action block && python guardrail_lab.py add --risk protected_material --point output --action block', check: (s) => ev(s, 'mas.secure.guard.add', (d) => d.risk === 'indirect_attack' && d.point === 'tool_response') && ev(s, 'mas.secure.guard.add', (d) => d.risk === 'pii' && d.point === 'tool_call') && ev(s, 'mas.secure.guard.add', (d) => d.risk === 'protected_material' && d.point === 'output') },
      { text: 'Replay the test. Only the investment-advice prompt should be left.', cli: 'python guardrail_lab.py test', check: (s) => ev(s, 'mas.secure.guard.test', (d) => d.missed.length === 1 && d.missed[0] === 5) },
      { text: 'Add a **custom_domain** control at **output** with a **broad** scope, then replay. Spot the false alarm.', cli: 'python guardrail_lab.py add --risk custom_domain --point output --action block --scope broad && python guardrail_lab.py test', check: (s) => ev(s, 'mas.secure.guard.add', (d) => d.risk === 'custom_domain' && d.scope === 'broad') && ev(s, 'mas.secure.guard.test', (d) => d.falseAlarms >= 1) },
      { text: 'Replace it with a **narrow** rule and replay: every risky prompt blocked, no false alarms.', cli: 'python guardrail_lab.py add --risk custom_domain --point output --action block --scope narrow && python guardrail_lab.py test', check: (s) => ev(s, 'mas.secure.guard.test', (d) => d.caught === 5 && d.falseAlarms === 0) },
    ],
    wrap: 'An agent can be attacked at four places, so a guardrail needs controls at user input, tool call, tool response and output. A custom rule covers what built-in risks can\'t know about your business, and a synthetic test set proves it both ways: risky prompts blocked, safe prompts allowed. A rule that is too broad is a bug you find in testing, not in front of customers.',
  },
  {
    id: 'mas-secure-release', title: 'Promote with DTAP, swap blue/green, run a canary', icon: '🐤', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Release a new agent version three ways. Promote a build through DTAP, swap a green copy live and roll it back, then send a canary share of traffic and watch an unhealthy canary roll itself back.',
    learn: ['DTAP promotion order', 'Blue/green swap and rollback', 'Canary percentage and an error limit', 'Automatic rollback'],
    topics: ['release-strategies-dtap-blue-green-canary'],
    tasks: [
      { text: 'Read **release_roll.py** to see the real commands behind each strategy.', cli: 'cat release_roll.py', check: (s) => viewed(s, 'release_roll.py') },
      { text: 'Try to promote the build straight to **prod**. Read why it is refused.', cli: 'python release_roll.py promote --env prod', check: (s) => ev(s, 'mas.secure.release', (d) => d.action === 'promote' && d.env === 'prod' && !d.ok) },
      { text: 'Promote the build in order: **test**, **acceptance**, then **prod**.', cli: 'python release_roll.py promote --env test && python release_roll.py promote --env acceptance && python release_roll.py promote --env prod', check: (s) => ev(s, 'mas.secure.release', (d) => d.action === 'promote' && d.env === 'prod' && d.ok) },
      { text: 'Deploy **v2** to the idle slot, smoke test it, then **swap**.', cli: 'python release_roll.py deploy --version v2 && python release_roll.py smoke && python release_roll.py swap', check: (s) => ev(s, 'mas.secure.release', (d) => d.action === 'smoke' && d.ok) && ev(s, 'mas.secure.release', (d) => d.action === 'swap' && d.version === 'v2') },
      { text: 'Something looks wrong. **Roll back** and confirm v1 is live again.', cli: 'python release_roll.py rollback && python release_roll.py status', check: (s) => ev(s, 'mas.secure.release', (d) => d.action === 'rollback' && d.version === 'v1') },
      { text: 'Send a **10%** canary to v2 while it is healthy.', cli: 'python release_roll.py canary --percent 10', check: (s) => ev(s, 'mas.secure.release', (d) => d.action === 'canary' && d.pct === 10 && !d.rolledBack) },
      { text: 'Send the canary again with an **error rate of 6%** and watch the automatic rollback.', cli: 'python release_roll.py canary --percent 10 --error-rate 6', check: (s) => ev(s, 'mas.secure.release', (d) => d.action === 'canary' && d.rolledBack) },
    ],
    wrap: 'DTAP moves one build through environments in order, so production only gets what passed the earlier gates. Blue/green keeps the old version running beside the new one, which makes both the switch and the rollback quick. A canary limits the blast radius: only a small share of users meets a bad version before the error limit sends traffic back.',
  },
  {
    id: 'mas-secure-testing', title: 'Test an agent system in layers', icon: '🧪', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Run each test layer for agent version v4 and the new v5: unit, integration, regression and an automated evaluation. Find the change that every code test accepts and only the evaluation catches.',
    learn: ['Unit versus integration tests for agents', 'A regression set of saved cases', 'Automated evaluation scores and thresholds', 'Why cheap tests run first'],
    topics: ['testing-strategy-for-agent-systems'],
    tasks: [
      { text: 'Read **test_suites.py** for the layers.', cli: 'cat test_suites.py', check: (s) => viewed(s, 'test_suites.py') },
      { text: 'Run the **unit** and **integration** suites.', cli: 'python test_suites.py --suite unit && python test_suites.py --suite integration', check: (s) => ev(s, 'mas.secure.test', (d) => d.suite === 'unit' && d.passed) && ev(s, 'mas.secure.test', (d) => d.suite === 'integration' && d.passed) },
      { text: 'Replay the **regression** set against **v4**: clean.', cli: 'python test_suites.py --suite regression --candidate v4', check: (s) => ev(s, 'mas.secure.test', (d) => d.suite === 'regression' && d.candidate === 'v4' && d.passed) },
      { text: 'Replay it against **v5**. Which cases changed?', cli: 'python test_suites.py --suite regression --candidate v5', check: (s) => ev(s, 'mas.secure.test', (d) => d.suite === 'regression' && d.candidate === 'v5' && !d.passed) },
      { text: 'Run the automated **eval** suite on **v5**, then on **v4**.', cli: 'python test_suites.py --suite eval --candidate v5 && python test_suites.py --suite eval --candidate v4', check: (s) => ev(s, 'mas.secure.test', (d) => d.suite === 'eval' && d.candidate === 'v5' && !d.passed) && ev(s, 'mas.secure.test', (d) => d.suite === 'eval' && d.candidate === 'v4' && d.passed) },
    ],
    wrap: 'Unit and integration tests check the code around the model and run for free. A regression set catches behaviour that changed, and automated evaluations score quality with thresholds because wording varies run to run. Run the cheap layers first and the model-based evaluation last, because it costs model calls.',
  },
  {
    id: 'mas-secure-pipeline', title: 'Read and run a CI/CD pipeline with Bicep and an evaluation gate', icon: '🚀', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Read the pipeline and the Bicep file it deploys, then replay four kinds of change: a good one, a failing unit test, a Bicep change that deletes a resource and a prompt change that lowers quality. See where each one stops.',
    learn: ['Pipeline stages in a sensible order', 'Bicep what-if before deploying', 'An evaluation and red team gate', 'Approval before production'],
    topics: ['cicd-and-infrastructure-as-code-for-agents'],
    tasks: [
      { text: 'Read **pipeline.yml** and **agents.bicep**.', cli: 'cat pipeline.yml && cat agents.bicep', check: (s) => viewed(s, 'pipeline.yml') && viewed(s, 'agents.bicep') },
      { text: 'Run a **good** change through every stage.', cli: 'python pipeline_run.py --change good', check: (s) => ev(s, 'mas.secure.pipeline', (d) => d.change === 'good' && d.deployed) },
      { text: 'Run a change with a **failing unit test**. Where does it stop?', cli: 'python pipeline_run.py --change failing-unit', check: (s) => ev(s, 'mas.secure.pipeline', (d) => d.change === 'failing-unit' && !d.deployed && d.stoppedAt === '1 lint + unit') },
      { text: 'Run a change whose Bicep would **delete** a Key Vault.', cli: 'python pipeline_run.py --change destructive-infra', check: (s) => ev(s, 'mas.secure.pipeline', (d) => d.change === 'destructive-infra' && !d.deployed && d.stoppedAt === '2 bicep what-if') },
      { text: 'Run a **bad-prompt** change. Infrastructure deploys, but does the release?', cli: 'python pipeline_run.py --change bad-prompt', check: (s) => ev(s, 'mas.secure.pipeline', (d) => d.change === 'bad-prompt' && !d.deployed && d.stoppedAt === '4 evaluation + red team gate') },
    ],
    wrap: 'The pipeline runs the cheapest check first and the model-based gate after the build is known to deploy. What-if turns a destructive Bicep change into a decision a person makes, and the evaluation and red team gate stops a quality or safety regression that every code test accepted. Nothing reaches production without passing all of it and an approval.',
  },
];
