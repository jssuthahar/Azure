/**
 * AI-500 evaluate area: guided walkthroughs of the Foundry portal (ai.azure.com)
 * and the Azure portal for evaluations, human review data, rate limits, tracing,
 * the Agent Monitoring Dashboard, Application Insights availability tests and
 * alerts, API Management token policies and Cost Management budgets. Names
 * follow Microsoft Learn (checked 9 Dec 2026); screens are simplified.
 * Education only; nothing here talks to Azure or to a model.
 */
import { form, note, code, tbl, sel, txt, ro, pane, resOf, type Tour, type Step, type Screen, type Body, type Menu } from '../../tour-kit';

const FMENU: Menu = ['Overview', ['Build', ['Agents', 'Models + endpoints', 'Evaluations']], ['Operate', ['Traces', 'Monitor', 'Quota']], ['Manage', ['Connected resources']]];
/** A screen inside the Foundry project "support-desk" of the resource "contoso-agents". */
const fp = (active: string, body?: Body[], cmds?: string[]): Screen => ({ s: 'res', title: 'support-desk', type: 'Foundry project · contoso-agents', i: 'foundry', menu: FMENU, active, body, cmds, crumbs: ['contoso-agents'] });
const F = (sc: Screen, t: string, say: string, extra: Partial<Step> = {}): Step => ({ sc, t, say, chrome: 'foundry', ...extra });

const TRACES = tbl(['Trace', 'Agent', 'Duration', 'Tokens', 'Status'], [['conv_7f2', 'orchestrator', '6.4 s', '3,880', 'Success'], ['conv_9c1', 'orchestrator', '3.1 s', '1,210', 'Success'], ['conv_a07', 'orchestrator', '11.8 s', '5,420', 'Error']], 'Traces');

const APPI = resOf({ title: 'appi-agents', type: 'Application Insights', i: 'appi', menu: ['Overview', 'Activity log', ['Investigate', ['Availability', 'Failures', 'Performance', 'Transaction search']], ['Monitoring', ['Alerts', 'Metrics', 'Logs']]], cmds: ['Add Standard test', 'Refresh'], ess: [['Resource group', 'rg-multiagent-prod'], ['Location', 'Central India'], ['Workspace', 'law-agents']] });
const APIM = resOf({ title: 'apim-agents-gateway', type: 'API Management service', i: 'plan', menu: ['Overview', ['APIs', ['APIs', 'Products', 'Subscriptions']], ['Monitoring', ['Metrics', 'Logs']]], cmds: ['Refresh'], ess: [['Resource group', 'rg-multiagent-prod'], ['Gateway URL', 'https://apim-agents-gateway.azure-api.net']] });
const COST = resOf({ title: 'Cost Management', type: 'Subscription · Contoso Production', i: 'cost', menu: ['Overview', ['Cost Management', ['Cost analysis', 'Budgets', 'Cost alerts']], ['Settings', ['Tags']]], cmds: ['+ Add'], crumbs: [] });

export const TOURS: Record<string, Tour> = {
  /* ===== 3.1.1: human review ===== */
  'mas-eval-human-review': {
    title: 'Sample real conversations for human review, then compare people with the judge',
    steps: [
      F(fp('Traces', [TRACES]), 'row:conv_a07', 'Open **Build ➜ Agents ➜ Traces**. Pick the conversations a person should read: every error, a random sample of successes, and anything a user flagged.'),
      F(fp('Traces', [tbl(['Step', 'Span', 'Duration'], [['1', 'invoke_agent orchestrator', '11.8 s'], ['2', 'invoke_agent billing', '4.2 s'], ['3', 'execute_tool issue_refund', '0.9 s'], ['4', 'chat support-chat', '2.4 s']], 'conv_a07 · spans'), note('The reviewer reads the full run, not only the final answer: what the user asked, which agent acted, which tool ran with which arguments.', 'info')]), 'row:3', 'A reviewer needs the **whole run**. Here the refund tool ran with a wrong amount, which the final text alone would not show.'),
      F(fp('Evaluations', [tbl(['query', 'response', 'human_score', 'reviewer', 'note'], [['Refund my kettle', 'Refund of ₹4,000 approved', '2', 'priya', 'Policy cap is ₹2,500'], ['Where is ORD-1042?', 'Arrives Friday', '5', 'ravi', ''], ['Where is ORD-1042?', 'Arrives Friday', '5', 'priya', '']], 'review-labels.jsonl (human scores)')]), 'row:Refund my kettle', 'Reviewers score every row against **one written rubric** and the scores go into a **dataset** with a reviewer column. Two reviewers on the same rows lets you measure **agreement**.'),
      F(fp('Evaluations'), 'btn:Create', 'Run an evaluation on that dataset with a judge model next to the human scores. Where judge and humans disagree, fix the rubric or the judge.', { pane: pane('Create an evaluation', [{ f: [sel('Evaluate', 'Dataset'), ro('Dataset', 'review-labels.jsonl · 60 rows'), sel('Evaluators', 'Task adherence, Relevance, Custom: refund-policy-judge'), sel('Judge model deployment', 'support-chat')] }], ['Create', 'Cancel']) }),
      F(fp('Evaluations', [note('Judge and humans agree on 81% of rows. The 19% gap is almost all “refund caps”: add the cap to the rubric, re-run, and keep the disagreeing rows as permanent test cases.', 'ok')]), 'menu:Monitor', 'Close the loop: update the rubric, add the flagged conversations to the test set, and use the same dataset to check every later release.'),
    ],
  },

  /* ===== 3.1.2: evaluate components ===== */
  'mas-eval-components': {
    title: 'Evaluate knowledge, tools and prompt separately',
    steps: [
      F(fp('Evaluations', [tbl(['Evaluation', 'Target', 'Status'], [], 'Evaluations')], ['+ New evaluation']), 'cmd:+ New evaluation', 'Open **Build ➜ Evaluations** and start a new evaluation of an **agent**.'),
      F(fp('Evaluations'), 'btn:Create', 'Pick **one evaluator per component** so a failure points at one place. Memory has no built-in evaluator, so you add a **custom** one that checks recall of a stored fact.', { pane: pane('Create an evaluation', [{ f: [sel('Evaluate', 'Agent'), ro('Dataset', 'team-runs.jsonl · 40 rows'), sel('Knowledge', 'Groundedness, Retrieval'), sel('Tools', 'Tool call accuracy, Tool selection'), sel('Prompt and goal', 'Task adherence, Intent resolution'), sel('Memory', 'Custom: memory-recall')] }], ['Create', 'Cancel']) }),
      F(fp('Evaluations', [tbl(['Evaluator', 'Component', 'Pass rate'], [['Groundedness', 'Knowledge', '95%'], ['Retrieval', 'Knowledge', '58% ✗'], ['Tool call accuracy', 'Tools', '71% ✗'], ['Tool selection', 'Tools', '97%'], ['Task adherence', 'Prompt', '90%'], ['memory-recall (custom)', 'Memory', '88%']], 'Results by evaluator')]), 'row:Retrieval', 'Read the pattern, not one average. Groundedness is high but **Retrieval** is low: the model is faithful to the wrong chunks. Tool **accuracy** is low while tool **selection** is high: right tool, wrong arguments.'),
      F(fp('Evaluations', [note('Fix retrieval (chunking and index), tighten the tool schema, then re-run the same dataset. Only the two failing evaluators should move.', 'ok')]), 'menu:Traces', 'One component changes, one score moves. That is how you prove a fix.'),
    ],
  },

  /* ===== 3.2.1: duration, parallelism and rate limits ===== */
  'mas-eval-rate-limits': {
    title: 'Check a deployment’s tokens-per-minute limit and raise it',
    steps: [
      F(fp('Models + endpoints', [tbl(['Name', 'Model', 'Deployment type', 'Tokens per minute'], [['support-chat', 'gpt-4.1-mini', 'Global Standard', '50K'], ['planner', 'gpt-4.1', 'Global Standard', '30K']], 'Model deployments')]), 'row:support-chat', 'Every deployment has a **tokens-per-minute (TPM)** limit, and a matching requests-per-minute limit. Parallel agents share it. Open **support-chat**.'),
      F(fp('Models + endpoints', [note('In the last hour: 5 requests were throttled with HTTP 429. The response carries a Retry-After header telling the caller how long to wait.', 'warn')]), 'menu:Quota', 'A burst of parallel agent calls adds up fast. Past the limit the service answers **429 Too Many Requests**.'),
      F(fp('Quota', [tbl(['Model', 'Deployment type', 'Used (TPM)', 'Quota (TPM)'], [['gpt-4.1-mini', 'Global Standard', '80K', '300K'], ['gpt-4.1', 'Global Standard', '30K', '100K']], 'Quota by model')]), 'row:gpt-4.1-mini', '**Quota** is what your subscription may allocate across deployments of a model. You split it between deployments, and unallocated quota is available to raise one.'),
      F(fp('Models + endpoints'), 'btn:Save', 'Raise the deployment’s TPM within quota. That treats the symptom. The agent code still needs **concurrency caps**, **exponential backoff** that honours Retry-After, and smaller prompts.', { pane: pane('Edit deployment · support-chat', [{ f: [ro('Deployment type', 'Global Standard'), txt('Tokens per minute (thousands)', '120', 'Requests per minute scale with it')] }], ['Save', 'Cancel']) }),
    ],
  },

  /* ===== 3.2.2: context window ===== */
  'mas-eval-context': {
    title: 'Read a long trace and find where the early facts disappear',
    steps: [
      F(fp('Traces', [tbl(['Trace', 'Agent', 'Turns', 'Input tokens (last call)'], [['conv_c44', 'orchestrator', '42', '31,800'], ['conv_c45', 'orchestrator', '6', '2,100']], 'Traces')]), 'row:conv_c44', 'Open a long conversation. Watch the **input tokens**: every turn resends the history, so cost and the risk of trimming both grow.'),
      F(fp('Traces', [tbl(['Call', 'Turn', 'Input tokens', 'Memory strategy'], [['chat #5', '5', '1,900', 'Full history'], ['chat #21', '21', '9,800', 'Full history'], ['chat #34', '34', '8,000', 'Window: last 10 turns'], ['chat #42', '42', '8,100', 'Window: last 10 turns']], 'conv_c44 · model calls')]), 'row:chat #34', 'Input tokens stop growing at turn 34. That flat line is the **window cutting old turns**. Anything said before it is invisible to the model.'),
      F(fp('Traces', [note('Turn 3: “Deliver to Flat 4B.” Turn 41: “Where will it be delivered?” The reply says “Flat 4A”: the rolling summary shortened it.', 'bad'), note('Turn 40: “the second plan I rejected”. Vector search returned the first plan: it sounds similar, but it isn’t the one referenced.', 'bad')]), 'menu:Evaluations', 'Open the failing turn and compare what the model was **given** with what it needed. That shows amnesia, summary drift or a retrieval miss.'),
      F(fp('Evaluations', [tbl(['Probe', 'Window', 'Summary', 'Vector', 'Entity + window'], [['Address from turn 3', '✗', '✗ (4A)', '✓', '✓'], ['“The second plan”', '✗', '✗', '✗', '✓'], ['Latest phone number', '✗', '✓', '✗ (old)', '✓']], 'Recall probes by strategy')]), 'row:Address from turn 3', 'Build **recall probes**: questions about early facts, run after a long conversation. Compare strategies and keep the one that passes all three.'),
    ],
  },

  /* ===== 3.2.3: judge and continuous improvement ===== */
  'mas-eval-judge': {
    title: 'Create a prompt-based judge and run it on synthetic data',
    steps: [
      F(fp('Evaluations', [tbl(['Evaluation', 'Target', 'Status'], [], 'Evaluations')], ['+ New evaluation']), 'cmd:+ New evaluation', 'Start a new evaluation. For agent evaluations you can choose **simulated data**, which generates test scenarios before you have real traffic.'),
      F(fp('Evaluations'), 'btn:Next', 'Pick the data source. **Synthetic** conversations cover cases your logs don’t have yet. **Existing conversations** check real quality. Use both.', { pane: pane('Choose data', [{ f: [sel('Evaluate', 'Agent · full conversations'), sel('Data source', 'Simulated data'), txt('Number of scenarios', '50', 'Generated from the agent’s instructions and tools')] }], ['Next', 'Cancel']) }),
      F(fp('Evaluations'), 'btn:Create', 'Add a **custom evaluator** whose prompt is your rubric. Give the judge a scale, the criteria and a request to explain its score, then keep the judge model separate from the one being tested.', { pane: pane('Custom evaluator · refund-policy-judge', [{ f: [sel('Type', 'Prompt-based'), sel('Judge model deployment', 'judge-gpt-4.1'), txt('Prompt', 'Score 1-5. 5 = follows refund policy exactly, no invented amounts. Give one sentence of reasoning, then the score.'), ro('Output', 'score (1-5), reason (text)')] }], ['Create', 'Cancel']) }),
      F(fp('Evaluations', [tbl(['Prompt version', 'Judge score', 'Human agreement'], [['v1', '3.6', '62%'], ['v1 + rubric fix', '3.7', '84%'], ['v2 (shorter answers)', '4.2', '84%']], 'Results')]), 'row:v2 (shorter answers)', 'First check the **judge**: 62% agreement with humans meant the rubric was off. After the fix, compare **prompt versions** on the same data. Feed thumbs-down feedback back in as new rows.'),
    ],
  },

  /* ===== 3.3.1: reliability ===== */
  'mas-eval-monitor': {
    title: 'Read the agent Monitor tab and set an evaluation alert',
    steps: [
      F(fp('Agents', [tbl(['Agent', 'Model', 'Versions'], [['refund-agent', 'gpt-4.1-mini', '7'], ['orchestrator', 'gpt-4.1', '12']], 'Agents')]), 'row:refund-agent', 'Open **Build ➜ Agents** and pick the agent, then select its **Monitor** tab.'),
      F(fp('Monitor', [{ b: 'cards', title: 'Last 7 days · refund-agent', items: [{ t: 'Run success rate', v: '93.4%', s: 'investigate below 95%', c: 'bad' }, { t: 'Latency (p95)', v: '8.1 s', s: 'review above 10 s', c: 'warn' }, { t: 'Token usage', v: '2.4M', c: 'info' }, { t: 'Groundedness (sampled)', v: '3.9', s: 'was 4.6', c: 'warn' }] }]), 'menu:Monitor', 'The cards show token usage, latency, **run success rate** and evaluation scores on sampled traffic. Success is below the 95% line, and groundedness is sliding from 4.6.'),
      F(fp('Monitor', [tbl(['Recurring evaluation', 'Evaluators', 'Schedule', 'State'], [['quality-sample', 'Groundedness, Task adherence', 'Continuous · 10% of runs', 'On'], ['nightly-regression', 'Retrieval, Tool call accuracy', 'Daily 02:00', 'On']], 'Recurring evaluations')]), 'row:quality-sample', '**Recurring evaluations** run on production traffic, either continuously as responses finish or on a schedule. That is how a **quality drift** shows up even when nothing errors.'),
      F(fp('Monitor'), 'btn:Save', 'Add an **evaluation alert** (preview) for latency, token usage, evaluation scores or red-team findings. Decide the owner and the action before it fires.', { pane: pane('Evaluation alerts (preview)', [{ f: [sel('Signal', 'Groundedness (sampled)'), sel('Condition', 'Average below 4.0 over 24 hours'), sel('Notify', 'ag-agent-oncall (action group)')] }], ['Save', 'Cancel']) }),
      F(fp('Monitor', [note('Remediation runbook: 1. Open the failing traces. 2. If a release caused it, roll the agent back to the last good version. 3. If the index is stale, re-index. 4. Add the failing cases to the test set.', 'info')]), 'menu:Traces', 'An alert without a **runbook** only tells you the house is on fire. Write what to do next and automate the safe parts.'),
    ],
  },

  /* ===== 3.3.2: availability and SLA ===== */
  'mas-eval-availability': {
    title: 'Add an availability test and an alert for the agent API',
    steps: [
      { sc: APPI('Availability', [tbl(['Test', 'Type', 'Locations', 'Success (24 h)'], [], 'Availability tests')], ['Add Standard test']), t: 'cmd:Add Standard test', say: 'Open the **Application Insights** resource, then **Investigate ➜ Availability**, and select **Add Standard test**.' },
      { sc: APPI('Availability'), t: 'btn:Create', say: 'A standard test calls a URL on a schedule from several locations. Point it at a **health endpoint** of the agent app that checks its dependencies, not just that the web server answers.', pane: pane('Create Standard test', [{ f: [txt('Test name', 'agent-api-health'), txt('URL', 'https://agents.contoso.example/health'), sel('Test frequency', '5 minutes'), sel('Test locations', '5 locations'), sel('Success criteria', 'HTTP 200 and response contains “model: ok”')] }], ['Create', 'Cancel']) },
      { sc: APPI('Performance', [tbl(['Operation', 'Count', 'Avg (ms)', 'p95 (ms)', 'p99 (ms)'], [['POST /chat', '12,480', '2,100', '5,300', '9,800'], ['GET /health', '8,640', '120', '240', '410']], 'Operations')]), t: 'row:POST /chat', say: 'Read **percentiles**, not the average. The p95 and p99 show what your slowest users feel, and a chat agent with a 10-second p99 feels broken.' },
      { sc: APPI('Alerts', [tbl(['Alert rule', 'Signal', 'Condition', 'Severity'], [['agent-down', 'Availability test results', 'Failed locations ≥ 2 in 5 min', 'Sev 1'], ['agent-slow', 'Server response time (p95)', '> 6 s for 15 min', 'Sev 2']], 'Alert rules')], ['+ Create']), t: 'row:agent-down', say: 'Alert on the test failing from **more than one location**, so one network blip doesn’t page anyone. Compare the month’s result with your SLA target, and remember chained services **multiply** their availability.' },
    ],
  },

  /* ===== 3.3.3: tokens and loop controls ===== */
  'mas-eval-tokens': {
    title: 'Limit and measure tokens at an API Management gateway',
    steps: [
      { sc: APIM('APIs', [tbl(['API', 'Backend', 'Path'], [['foundry-agents', 'contoso-agents.services.ai.azure.com', '/agents']], 'APIs')]), t: 'row:foundry-agents', say: 'Put the agents behind an **Azure API Management** gateway. It sits in front of the model endpoint, so one place can limit and measure every caller.' },
      { sc: APIM('APIs', [code('<inbound>\n  <llm-token-limit\n      counter-key="@(context.Subscription.Id)"\n      tokens-per-minute="20000"\n      estimate-prompt-tokens="true"\n      remaining-tokens-variable-name="remainingTokens" />\n</inbound>', 'Inbound policy')]), t: 'menu:Metrics', say: 'The **llm-token-limit** policy sets a tokens-per-minute cap per key, here per subscription (per team). A caller over the cap is rejected instead of draining the shared deployment.' },
      { sc: APIM('APIs', [code('<llm-emit-token-metric namespace="agents">\n  <dimension name="Subscription ID" />\n  <dimension name="API ID" />\n</llm-emit-token-metric>', 'Inbound policy')]), t: 'menu:Metrics', say: '**llm-emit-token-metric** sends token counts to Azure Monitor with your own dimensions, so you can chart usage by team and alert before the limit is hit.' },
      { sc: APIM('Metrics', [note('Limits at the gateway protect the platform. Inside the agent you still set a **maximum number of iterations**, a **token budget per run**, **max output tokens** and small tool results, because the gateway can’t see a loop that stays under the per-minute limit.', 'info')]), t: 'menu:Logs', say: 'Use both layers: the gateway for **who may spend**, the agent code for **how much one run may spend**.' },
    ],
  },

  /* ===== 3.3.4: cost ===== */
  'mas-eval-cost': {
    title: 'Create a budget with alerts and group costs by tag',
    steps: [
      { sc: COST('Cost analysis', [tbl(['Tag: team', 'Cost (this month)'], [['support', '₹42,000'], ['sales', '₹18,000'], ['(untagged)', '₹9,000']], 'Cost by tag')]), t: 'row:(untagged)', say: 'In **Cost analysis** choose **Group by ➜ Tag ➜ team**. This is the data for a **chargeback**. The untagged ₹9,000 has no owner, which is the problem to fix first.' },
      { sc: COST('Tags', [form([{ h: 'Enforce the tag', f: [ro('Policy', 'Require a tag on resources: team'), ro('Effect', 'Deny'), ro('Scope', 'rg-multiagent-prod')] }])]), t: 'menu:Budgets', say: 'Tags only work if they’re there. An **Azure Policy** that requires a `team` tag stops new resources skipping it. Tags don’t always follow costs automatically, so check each service.' },
      { sc: COST('Budgets', [tbl(['Budget', 'Amount', 'Reset period', 'Current spend'], [], 'Budgets')], ['+ Add']), t: 'cmd:+ Add', say: 'Open **Budgets** and select **+ Add**. A budget tracks spend against an amount and sends alerts at the thresholds you choose.' },
      { sc: COST('Budgets'), t: 'btn:Create', say: 'Scope it to the subscription or resource group, add a **tag filter** for one team, and set alerts at 80% **actual** and 100% **forecast**. A budget alerts. It doesn’t stop spending on its own.', pane: pane('Create budget', [{ f: [sel('Scope', 'rg-multiagent-prod'), sel('Filter', 'Tag: team = support'), txt('Name', 'budget-support-agents'), sel('Reset period', 'Monthly'), txt('Amount', '50000'), sel('Alert 1', '80% of budget · Actual'), sel('Alert 2', '100% of budget · Forecasted'), txt('Alert recipients', 'support-leads@contoso.example')] }], ['Create', 'Cancel']) },
    ],
  },

  /* ===== 3.3.5: tracing ===== */
  'mas-eval-tracing': {
    title: 'Follow one request across every agent and tool',
    steps: [
      F(fp('Connected resources', [tbl(['Name', 'Type', 'Target', 'Authentication'], [['appi-agents', 'Application Insights', 'appi-agents', 'Microsoft Entra ID']], 'Connected resources')]), 'row:appi-agents', 'Tracing needs an **Application Insights** resource connected to the project (**Build ➜ Agents ➜ Traces ➜ Connect**). After that, Foundry logs **server-side traces** for prompt agents, hosted agents and workflows with no code changes.'),
      F(fp('Traces', [TRACES]), 'row:conv_7f2', 'Each row is one **trace** for one request. Server-side traces are kept for 90 days in the portal. Open **conv_7f2**.'),
      F(fp('Traces', [tbl(['Span', 'Parent', 'Duration', 'Tokens'], [['invoke_agent orchestrator', '—', '6.4 s', '—'], ['plan', 'orchestrator', '0.8 s', '620'], ['invoke_agent billing', 'orchestrator', '1.6 s', '1,140'], ['invoke_agent delivery', 'orchestrator', '3.9 s', '1,980'], ['execute_tool get_order_status', 'delivery', '2.1 s', '—'], ['chat support-chat', 'orchestrator', '0.9 s', '140']], 'conv_7f2 · one trace, one ID')]), 'row:execute_tool get_order_status', 'One trace, nested **spans**: **invoke_agent**, **plan**, **execute_tool**. The parent-child links show who called whom, and the slowest span here is the delivery tool, not the model.'),
      F(fp('Traces', [note('For agents you build in code, instrument with OpenTelemetry and pass the W3C trace context on every call between agents. Skip it and each agent starts its own trace, so nothing joins up.', 'warn'), note('Prompts, tool arguments and results can contain personal data. Redact them before they reach telemetry and restrict who can read traces.', 'warn')]), 'menu:Monitor', 'Add a **conversation ID** to your own logs and support tickets, and an **alert** on error spans, so a complaint becomes one query and a failure pages someone with a link.'),
    ],
  },
};
