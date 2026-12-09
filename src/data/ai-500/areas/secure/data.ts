/**
 * AI-500 secure area: problem cards, exam-format items, games, comparisons and
 * service cards. Every item is ORIGINAL, written from the official skills
 * outline; none are real or recalled exam questions. Prices ($) are
 * illustrative and shown in the learner's currency.
 */
import type { ProblemSolution } from '../../../az-900/problem-solution';
import type { FormatItem } from '../../../az-900/exam-items';
import type { SortSet, Riddle } from '../../../az-900/games';
import type { Comparison } from '../../../az-900/compare';
import type { Service } from '../../../az-900/services';

const ps = (problem: string, solution: string, tool: string, pairs: [string, string, string][]): ProblemSolution => ({ problem, solution, tool, pairs: pairs.map(([icon, pain, fix]) => ({ icon, pain, fix })) });

export const PROBLEMS: Record<string, ProblemSolution> = {
  'agent-identity-network-and-rbac': ps('All five agents share one key, so a bug in the refunds agent can read everything and the logs can\'t say who did what.', 'Give every agent its own identity, grant each the smallest role at the narrowest scope, and close the public path.', 'Managed identities, Azure RBAC and private endpoints', [['🪪', 'One shared key for every agent', 'One identity per agent'], ['🎚️', 'Everyone can read and write', 'A narrow data role at a narrow scope'], ['🌐', 'Reachable from the internet', 'Public access disabled, private endpoint']]),
  'authentication-flows-obo-and-oauth': ps('The agent shows every employee the same calendar data, because the back end calls with its own permissions.', 'Call the downstream API on behalf of the signed-in user so it enforces that user\'s permissions.', 'On-behalf-of flow with OAuth 2.0', [['🙋', 'The API doesn\'t know who is asking', 'An on-behalf-of token for the user'], ['🔑', 'A static API key in the header', 'Entra ID tokens, or a managed identity'], ['🚫', 'Token exchange fails for new users', 'Consent for the delegated permission']]),
  'key-vault-secrets-for-agents': ps('A database key sits in an app setting, and the last rotation took a weekend of redeploys.', 'Keep the secret in Key Vault, read it with a managed identity and rotate it on a schedule.', 'Azure Key Vault', [['🔐', 'Secrets in code and config', 'Secrets in Key Vault, read at run time'], ['🔄', 'Rotation needs a redeploy', 'Read the latest version, rotate on a schedule'], ['📜', 'A certificate expired at midnight', 'Auto-renewing certificates']]),
  'shift-left-security-and-ai-red-teaming': ps('The first person to try a jailbreak on the new agent was a customer, on launch day.', 'Attack the build yourself before release, fix what works and gate the release on the result.', 'AI Red Teaming Agent in Foundry', [['🕵️', 'Attacks found in production', 'A red team scan on every candidate build'], ['📊', '"It seems safe" with no number', 'An attack success rate per risk category'], ['🚦', 'No stop on a bad build', 'A release gate on the rate']]),
  'multi-intervention-guardrails': ps('A web page the agent read told it to send customer data out, and the input filter never saw it.', 'Put controls at user input, tool call, tool response and output.', 'Foundry guardrails and controls', [['🗡️', 'A user types a jailbreak', 'A control at user input'], ['🧪', 'A tool returns hidden instructions', 'A control at tool response'], ['📤', 'The agent sends a phone number to an outside API', 'A control at tool call']]),
  'custom-guardrails-and-guardrail-testing': ps('The bank\'s assistant started naming shares to buy, and no built-in category covers that.', 'Write a custom guardrail for the domain rule and test it with synthetic prompts, both risky and safe.', 'Custom guardrails and synthetic test sets', [['🧩', 'A rule only your business has', 'A custom domain control'], ['🧪', 'Testing with a few hand-typed prompts', 'A synthetic set of risky and safe prompts'], ['⚠️', 'A rule that blocks harmless questions', 'Read the false alarms and narrow the rule']]),
  'release-strategies-dtap-blue-green-canary': ps('Version 2 of the agent went to everyone at once, and 400 customers saw wrong answers before anyone rolled back.', 'Release gradually, watch real metrics and keep the old version ready.', 'DTAP, blue/green and canary releases', [['🧪', 'Skipping environments', 'Promote Dev, Test, Acceptance, Prod in order'], ['🔵🟢', 'Slow, scary rollbacks', 'Blue/green: swap back in seconds'], ['🐤', 'All users exposed to a bad version', 'A canary share with automatic rollback']]),
  'testing-strategy-for-agent-systems': ps('Every unit test passed, yet the new prompt made answers less accurate and nobody noticed for a week.', 'Test in layers and add an automated evaluation with thresholds.', 'Unit, integration, regression and evaluation tests', [['🧱', 'Logic bugs in tools and routing', 'Unit tests'], ['🔁', 'Old bugs coming back', 'A regression set of saved conversations'], ['📏', 'Quality drops that code tests miss', 'An automated evaluation gate']]),
  'cicd-and-infrastructure-as-code-for-agents': ps('Someone changed the agent\'s network settings in the portal on Friday, and Monday\'s deployment wiped the change.', 'Keep infrastructure in Bicep, preview with what-if and ship it through a pipeline with gates.', 'CI/CD with Bicep and evaluation gates', [['📦', 'Hand-built environments that drift', 'Bicep in Git'], ['👀', 'A surprise deletion', 'what-if before deploy'], ['🔐', 'A client secret in the pipeline', 'Workload identity federation']]),
};

export const ITEMS: FormatItem[] = [
  { kind: 'yesno', id: 'mas-xs-yn-identity', domain: 4, objective: '4.1.1', statements: [
    { text: 'Giving every agent its own managed identity makes it possible to grant each agent different roles and to see which agent made a call.', answer: true },
    { text: 'An identity with a valid token can always reach a resource whose public network access is disabled, from any network.', answer: false },
    { text: 'The Owner role on a storage account lets an identity read blob data without any data role.', answer: false },
  ], explanation: 'Per-agent identities support **least privilege** and clear audit trails. A disabled public endpoint rejects traffic that doesn\'t arrive through a **private endpoint**, whatever the token says. **Owner** is a control-plane role, so reading blob data still needs a data role such as **Storage Blob Data Reader**.' },
  { kind: 'match', id: 'mas-xs-match-auth', domain: 4, objective: '4.1.2', question: 'Match each requirement to the authentication approach.', itemsLabel: 'Approaches', items: ['On-behalf-of flow', 'Managed identity', 'API key', 'Workload identity federation'], targets: [
    { text: 'An agent API must show each employee only the calendar events that employee may read', answer: 0 },
    { text: 'A nightly job summarises all tickets while no user is signed in', answer: 1 },
    { text: 'A legacy partner endpoint accepts only a shared secret in a header', answer: 2 },
    { text: 'A GitHub Actions workflow deploys to Azure with no stored client secret', answer: 3 },
  ], explanation: '**On-behalf-of** keeps the signed-in user\'s identity downstream. A **managed identity** is the app acting as itself. An **API key** is the fallback when nothing else is supported. **Workload identity federation** trusts the pipeline\'s own token instead of a stored secret.' },
  { kind: 'dropdown', id: 'mas-xs-dd-vault', domain: 4, objective: '4.1.3', question: 'Complete the statements about Azure Key Vault for an agent app.', parts: [
    'On a vault that uses Azure RBAC, an app that only reads secret values should be assigned ',
    { options: ['Key Vault Secrets User', 'Key Vault Administrator', 'Contributor', 'Reader'], answer: 0 },
    '. To pick up a rotated secret without a redeploy, the app should request ',
    { options: ['the latest version of the secret', 'a pinned version identifier', 'a copy stored in an app setting', 'the secret only at deployment time'], answer: 0 },
    '.',
  ], explanation: '**Key Vault Secrets User** reads secret values and nothing else. **Contributor** and **Reader** are control-plane roles and don\'t grant secret values. Asking for the **latest version** follows a rotation, while a pinned version keeps returning the old value.' },
  { kind: 'order', id: 'mas-xs-order-redteam', domain: 4, objective: '4.1.4', question: 'A candidate build of a multi-agent solution must be checked before release. Which four actions should you perform in sequence?', actions: ['Run an AI Red Teaming Agent scan against the candidate build', 'Review the attack success rate for each risk category', 'Tighten the guardrail controls or the agent instructions for the weak categories', 'Run the same scan again and compare the rates', 'Delete the scan results to keep the project tidy'], answer: [0, 1, 2, 3], explanation: 'Scan, **read the report by category**, **fix**, then **rescan with the same settings** to prove the change worked. Deleting the results throws away the evidence a release gate needs.' },
  { kind: 'yesno', id: 'mas-xs-yn-guardrail', domain: 4, objective: '4.2.1', statements: [
    { text: 'A control that annotates a detection records it but doesn\'t stop the content.', answer: true },
    { text: 'Instructions hidden in a web page returned by a tool are checked at the user input intervention point.', answer: false },
    { text: 'A control at the tool call intervention point can inspect what the agent is about to send to an external tool.', answer: true },
  ], explanation: '**Annotate** records, **annotate and block** also stops. Content a tool returns is checked at **tool response**, not at user input. **Tool call** controls inspect the outgoing arguments.' },
  { kind: 'dropdown', id: 'mas-xs-dd-custom', domain: 4, objective: '4.2.2', question: 'Complete the statements about guardrails for a bank\'s assistant.', parts: [
    'A rule that forbids personalised investment advice is a ',
    { options: ['custom, domain-specific guardrail', 'built-in harm category threshold', 'model deployment quota', 'network security rule'], answer: 0 },
    '. Before launch, it is tested with a synthetic set that contains ',
    { options: ['both risky prompts and safe prompts', 'only risky prompts', 'only safe prompts', 'production customer chats'], answer: 0 },
    '.',
  ], explanation: 'Built-in categories can\'t know your business rule, so you add a **custom** control. A synthetic test needs **risky** prompts to measure misses and **safe** prompts to measure false alarms.' },
  { kind: 'match', id: 'mas-xs-match-release', domain: 4, objective: '4.3.1', question: 'Match each release goal to the strategy.', itemsLabel: 'Strategies', items: ['DTAP', 'Blue/green', 'Canary', 'Big-bang release'], targets: [
    { text: 'Run one build through Dev, Test, Acceptance and Production with a gate between each', answer: 0 },
    { text: 'Keep two full copies and switch all traffic between them, so a rollback is switching back', answer: 1 },
    { text: 'Send 5% of live traffic to the new version and increase it while error rates stay low', answer: 2 },
    { text: 'Replace the old version for every user at the same moment, with no old copy kept', answer: 3 },
  ], explanation: '**DTAP** is about environments, **blue/green** about two full copies and a switch, and a **canary** about a growing share of traffic. A **big-bang** release has no gradual exposure and no easy way back.' },
  { kind: 'order', id: 'mas-xs-order-rollback', domain: 4, objective: '4.3.2', question: 'A canary revision shows an error rate above its agreed limit. Which four actions should you perform in sequence?', actions: ['Detect that the canary breaches the error limit', 'Shift all traffic back to the previous revision', 'Keep the failed revision for investigation and read its logs and traces', 'Fix the cause, add a test and redeploy with a smaller canary', 'Raise the error limit so the canary passes'], answer: [0, 1, 2, 3], explanation: '**Stop the harm first** by moving traffic back, **then investigate** with the failed revision still available, then fix and try again with a smaller exposure. Raising the limit hides the problem.' },
  { kind: 'yesno', id: 'mas-xs-yn-testing', domain: 4, objective: '4.3.3', statements: [
    { text: 'A unit test of a tool\'s input schema needs no model call.', answer: true },
    { text: 'An automated evaluation of agent answers should usually assert an exact string for every response.', answer: false },
    { text: 'A regression set of saved conversations helps detect that a prompt change altered behaviour that used to work.', answer: true },
  ], explanation: 'Schema and routing logic are **deterministic**, so unit tests are cheap. Model output varies, so evaluations use **score thresholds**, not exact strings. A **regression set** replays known cases to catch changes.' },
  { kind: 'dropdown', id: 'mas-xs-dd-cicd', domain: 4, objective: '4.3.4', question: 'Complete the statements about a pipeline that deploys agent infrastructure.', parts: [
    'Before a Bicep deployment runs, the pipeline should preview changes with ',
    { options: ['az deployment group what-if', 'az group delete', 'az keyvault purge', 'az account clear'], answer: 0 },
    '. The pipeline should sign in to Azure by using ',
    { options: ['workload identity federation (OIDC)', 'a client secret committed to the repository', 'a shared administrator password', 'an API key in the YAML file'], answer: 0 },
    '.',
  ], explanation: '**what-if** shows creates, modifies and deletes before anything changes. **Workload identity federation** lets the pipeline use a short-lived token with no secret to leak.' },
];

export const SORT: SortSet[] = [
  {
    id: 'mas-secure-which-defence', title: 'Which defence stops it?', icon: '🛡️', intro: 'Pick the layer that fixes each security problem in a multi-agent system.', topic: 'agent-identity-network-and-rbac',
    buckets: ['Identity and RBAC', 'Network boundary', 'Secrets', 'Guardrail control'],
    items: [
      { text: 'The billing agent can read refund data it never needs', bucket: 0, why: 'Remove the role, or give the agent its own narrow one.' },
      { text: 'We can\'t tell which agent made a call', bucket: 0, why: 'One managed identity per agent shows up in the logs.' },
      { text: 'The orders store answers calls from the public internet', bucket: 1, why: 'Disable public network access and add a private endpoint.' },
      { text: 'Agents run in a subnet that can reach every other service', bucket: 1, why: 'Network boundaries and private paths limit what can be reached.' },
      { text: 'A database key sits in an app setting', bucket: 2, why: 'Store it in Key Vault and read it with a managed identity.' },
      { text: 'A certificate expires every March and breaks the agent', bucket: 2, why: 'Key Vault certificates can renew automatically.' },
      { text: 'A web page hides instructions for the agent', bucket: 3, why: 'An indirect attack control at tool response.' },
      { text: 'A user pastes a jailbreak prompt', bucket: 3, why: 'A prompt attack control at user input.' },
    ],
  },
  {
    id: 'mas-secure-which-release-test', title: 'Release strategy or test layer?', icon: '🚀', intro: 'Sort each need into the strategy or test that answers it.', topic: 'release-strategies-dtap-blue-green-canary',
    buckets: ['DTAP', 'Blue/green', 'Canary', 'Automated evaluation'],
    items: [
      { text: 'Make sure production only gets builds that passed Test and Acceptance', bucket: 0, why: 'DTAP promotes through environments in order.' },
      { text: 'Rehearse the release with data close to production', bucket: 0, why: 'The Acceptance environment exists for that.' },
      { text: 'Switch everything at once, and switch back in seconds', bucket: 1, why: 'Blue/green swaps two full copies.' },
      { text: 'Keep the old version warm for an instant rollback', bucket: 1, why: 'The idle colour is the rollback target.' },
      { text: 'Show a new version to 5% of real users first', bucket: 2, why: 'A canary limits the blast radius.' },
      { text: 'Roll back by itself when the error rate passes 2%', bucket: 2, why: 'Automatic rollback is built on canary metrics.' },
      { text: 'Block a release because groundedness fell below 4.0', bucket: 3, why: 'An evaluation gate scores quality against thresholds.' },
      { text: 'Check task adherence across 40 saved conversations', bucket: 3, why: 'Agent evaluators score each case in the dataset.' },
    ],
  },
];

export const RIDDLES: Riddle[] = [
  { answer: 'Key Vault Secrets User', topic: 'key-vault-secrets-for-agents', clues: ['I\'m a role, and I can read secret values.', 'I can\'t create or change a single secret.', 'Give me to the agent app\'s managed identity on an RBAC vault.'] },
  { answer: 'AI Red Teaming Agent', topic: 'shift-left-security-and-ai-red-teaming', clues: ['I attack your agent before your customers can.', 'Base64, Flip and Morse are my disguises.', 'I report an attack success rate, and I\'m a preview feature.'] },
  { answer: 'On-behalf-of flow', topic: 'authentication-flows-obo-and-oauth', clues: ['The middle tier swaps one token for another.', 'The downstream API sees the signed-in user, not the app.', 'Without consent for the delegated permission, I fail with AADSTS65001.'] },
  { answer: 'Canary release', topic: 'release-strategies-dtap-blue-green-canary', clues: ['I send only a slice of traffic to the new version.', 'I grow from 5% to 25% to 100% while the numbers stay healthy.', 'If the error rate passes the limit, traffic goes back to the old version.'] },
  { answer: 'Bicep what-if', topic: 'cicd-and-infrastructure-as-code-for-agents', clues: ['I show you the change before you make it.', 'I list creates, modifies and deletes.', 'A line that says delete makes a person look twice.'] },
];

export const COMPARE: Comparison[] = [
  {
    slug: 'obo-vs-managed-identity-vs-api-key',
    title: 'On-Behalf-Of vs Managed Identity vs API Key for Agents',
    seoTitle: 'OBO vs Managed Identity vs API Key | AI-500',
    description: 'Which authentication flow an agent should use: on-behalf-of for user-specific access, a managed identity for the app itself, or an API key as a last resort.',
    answer: 'Use **on-behalf-of (OBO)** when the answer depends on **who is asking**, so the downstream API enforces that user\'s permissions. Use a **managed identity** when the **app acts as itself**, with no stored secret. Use an **API key** only when nothing else is supported, because it identifies nobody and works from anywhere if it leaks.',
    cols: ['On-behalf-of', 'Managed identity', 'API key'],
    rows: [
      ['Who the downstream API sees', 'The signed-in user', 'The app (a service principal)', 'Whoever holds the key'],
      ['Needs a signed-in user', 'Yes, an incoming user token', 'No', 'No'],
      ['Stored secret', 'None for the user; the middle tier proves itself with a certificate or federated credential', 'None', 'A shared key to store and rotate'],
      ['Consent', 'Delegated permission needs user or admin consent', 'Roles assigned by an administrator', 'None'],
      ['Audit trail', 'Names the user', 'Names the app identity', 'Names the key at best'],
      ['Typical use', 'Calendar, files or records per user', 'Background jobs, reading Key Vault, calling Foundry', 'Legacy or third-party APIs that support nothing else'],
    ],
    pick: [['On-behalf-of', 'each user should only see their own data'], ['Managed identity', 'the app runs without a user, or accesses its own resources'], ['API key', 'the service offers no token-based option, and you store the key in Key Vault']],
    examTip: '"Return only what the signed-in user may see" = **on-behalf-of**. "No credentials in code, no user present" = **managed identity**. "AADSTS65001" = **missing consent**. "Shared secret in a header" = **API key**.',
    sim: { mode: 'massecure', start: 1, tour: 'mas-secure-obo-app', intro: 'Try all three, then leak an API key.' },
    lessons: ['authentication-flows-obo-and-oauth', 'agent-identity-network-and-rbac'],
    faq: [['Can one agent use more than one flow?', 'Yes. The same agent can use OBO to read a user\'s mailbox, a managed identity to reach Key Vault, and an API key for a partner API that has nothing else.'], ['Does OBO work without a user?', 'No. It needs an incoming access token for a user. Background jobs with no user need a managed identity or another app-only flow.']],
  },
  {
    slug: 'dtap-vs-blue-green-vs-canary',
    title: 'DTAP vs Blue/Green vs Canary Releases for Agent Services',
    seoTitle: 'DTAP vs Blue/Green vs Canary Releases | AI-500',
    description: 'DTAP environments, blue/green swaps and canary traffic splits compared for agent systems: what each controls, how rollback works and when to combine them.',
    answer: '**DTAP** is about **where** a build is tested: Dev, Test, Acceptance, Production, in order. **Blue/green** is about **switching** all traffic between two full copies, so rollback is a switch back. A **canary** is about **how much** traffic a new version gets, growing it while metrics stay healthy. Real teams combine them: DTAP before production, then blue/green or a canary in production.',
    cols: ['DTAP', 'Blue/green', 'Canary'],
    rows: [
      ['What it controls', 'The environments a build passes through', 'Which of two full copies serves traffic', 'The percentage of traffic on the new version'],
      ['Users exposed to a bad version', 'None until production', 'All, until you swap back', 'Only the canary share'],
      ['Rollback', 'Don\'t promote, or redeploy', 'Swap back, seconds', 'Set the new version to 0%'],
      ['Extra cost', 'Several environments', 'Two full copies during the release', 'Both versions run, only briefly at scale'],
      ['Needs good metrics', 'Test results at each gate', 'Smoke tests before the swap', 'Error and quality metrics per version'],
      ['Azure examples', 'Separate resource groups or subscriptions per stage', 'App Service deployment slots swap', 'Container Apps revisions with traffic weights'],
    ],
    pick: [['DTAP', 'you need a controlled path from development to production'], ['Blue/green', 'you want a fast, whole-service switch and a fast rollback'], ['Canary', 'you want to limit the blast radius of an unproven version']],
    examTip: '"Promote through environments" = **DTAP**. "Swap and swap back" = **blue/green**. "5% of traffic first, rollback on errors" = **canary**.',
    sim: { mode: 'massecure', start: 6, tour: 'mas-secure-canary', intro: 'Send a canary and watch it roll back.' },
    lessons: ['release-strategies-dtap-blue-green-canary', 'cicd-and-infrastructure-as-code-for-agents'],
    faq: [['Can I use all three?', 'Yes. DTAP decides where the build is tested, and in production you can swap blue/green or run a canary.'], ['What should a canary watch?', 'Failed requests and latency for the new version on its own, plus a quality signal such as an evaluation score or user feedback, not just the blended average.']],
  },
  {
    slug: 'guardrail-intervention-points-compared',
    title: 'Guardrail Intervention Points: Input, Tool Call, Tool Response, Output',
    seoTitle: 'Guardrail Intervention Points Compared | AI-500',
    description: 'What a Foundry guardrail checks at user input, tool call, tool response and output, which attacks each point catches and which you can\'t skip for agents.',
    answer: 'A guardrail control runs at one **intervention point**. **User input** catches prompt attacks and harmful requests from the user. **Tool call** checks what the agent is about to send out, such as personal data. **Tool response** checks what tools and documents return, where **indirect attacks** hide. **Output** checks the final answer. An agent can be attacked at all four, so one point isn\'t enough.',
    cols: ['User input', 'Tool call', 'Tool response', 'Output'],
    rows: [
      ['Checks', 'What the user typed', 'The arguments the agent sends to a tool', 'What a tool, web page or document returned', 'What the model answers'],
      ['Typical risks', 'Jailbreaks, harmful requests', 'Personal data leaving, unsafe arguments', 'Indirect attacks, poisoned content', 'Harmful text, copied material, PII'],
      ['Who is the attacker', 'The user', 'A confused or hijacked agent', 'A third party who wrote the content', 'The model itself, by mistake'],
      ['Applies to', 'Models and agents', 'Agents (some in preview)', 'Agents (some in preview)', 'Models and agents'],
      ['If you skip it', 'Easy prompt attacks reach the model', 'Data can leave unnoticed', 'Hidden instructions steer the agent', 'Bad answers reach users'],
    ],
    pick: [['User input', 'you face the public or untrusted users'], ['Tool call', 'the agent can send data to outside systems'], ['Tool response', 'the agent reads web pages, email or documents'], ['Output', 'users see the answer or it feeds another system']],
    examTip: '"Hidden instructions in a web page" = **tool response**. "About to send a phone number to an API" = **tool call**. "User tries to override the rules" = **user input**. "Final answer contains copied lyrics" = **output**.',
    sim: { mode: 'massecure', start: 4, tour: 'mas-secure-guardrails', intro: 'Send an attack to each point.' },
    lessons: ['multi-intervention-guardrails', 'custom-guardrails-and-guardrail-testing'],
    faq: [['Is annotate enough?', 'Annotate records a detection but lets the content through. It is useful when you tune a new control. Use block where the harm is clear.'], ['Does an agent\'s guardrail add to the deployment\'s guardrail?', 'No. An agent\'s own guardrail replaces its model deployment\'s guardrail, so include every control you still need.']],
  },
];

export const SERVICES: Service[] = [
  { slug: 'ai-red-teaming-agent', name: 'AI Red Teaming Agent', cat: 'AI platform', icon: '🕵️', model: 'Automated adversarial testing (preview)', what: 'A Foundry capability, built on the open-source PyRIT toolkit, that attacks a model or agent with adversarial prompts and attack strategies such as Base64 or Flip, then reports an attack success rate per risk category.', use: ['Scanning a candidate build before release', 'Showing the effect of a guardrail change', 'A safety gate in CI/CD'], avoid: ['Replacing human red teamers for high-risk systems', 'A one-time check that is never repeated'], feel: 3, price: 'Preview; the scan uses model and safety evaluation calls billed pay as you go (illustrative)', sim: { mode: 'massecure', start: 3, tour: 'mas-secure-red-team', intro: 'Scan, fix, scan again.' }, similar: ['github-actions-for-azure'], aws: 'No direct equivalent (Bedrock Guardrails and evaluations cover parts)', lesson: 'shift-left-security-and-ai-red-teaming' },
  { slug: 'azure-bicep', name: 'Azure Bicep', cat: 'Management & Governance', icon: '📦', model: 'Infrastructure as code', what: 'A declarative language that compiles to ARM templates. You describe the Foundry resources, Key Vault, networks and role assignments in files, preview with what-if and deploy them from a pipeline.', use: ['Repeatable dev, test and production environments', 'Reviewing infrastructure in pull requests', 'Previewing changes with what-if'], avoid: ['One-off experiments you will delete tomorrow'], feel: 2, price: 'Free tool; you pay for the resources it deploys', sim: { mode: 'massecure', start: 8, tour: 'mas-secure-pipeline', intro: 'See what-if catch a deletion.' }, similar: ['github-actions-for-azure'], aws: 'CloudFormation', lesson: 'cicd-and-infrastructure-as-code-for-agents' },
  { slug: 'github-actions-for-azure', name: 'GitHub Actions for Azure deployments', cat: 'Management & Governance', icon: '🚀', model: 'CI/CD pipeline', what: 'Workflows in your repository that lint, test, deploy Bicep, run evaluations and release to production, signing in to Azure with workload identity federation instead of a stored secret.', use: ['Automating the release of agents and infrastructure', 'Evaluation and red team gates', 'Environments with required approvers'], avoid: ['Manual portal edits that skip review'], feel: 2, price: 'Free minutes for public repositories and a monthly allowance for private ones (illustrative)', sim: { mode: 'massecure', start: 8, tour: 'mas-secure-pipeline', intro: 'Stop a bad change at the gate.' }, similar: ['azure-bicep'], aws: 'CodePipeline', lesson: 'cicd-and-infrastructure-as-code-for-agents' },
  { slug: 'container-apps-traffic-splitting', name: 'Container Apps revisions and traffic splitting', cat: 'Containers', icon: '🐤', model: 'Revisions with traffic weights', what: 'Each change to a container app creates a revision. In multiple revision mode you split traffic between revisions by percentage and label, which gives you canary releases and instant rollback.', use: ['Canary releases of an agent service', 'Blue/green style cutovers', 'Rolling back by changing weights'], avoid: ['Apps that must always have a single version (use single revision mode)'], feel: 2, price: 'No extra charge for revisions; each running revision uses vCPU and memory (illustrative)', sim: { mode: 'massecure', start: 6, tour: 'mas-secure-canary', intro: 'Send 10% to the new revision.' }, similar: ['azure-bicep'], aws: 'App Runner traffic shifting', lesson: 'release-strategies-dtap-blue-green-canary' },
];
