/**
 * AI-300 "quality" practice labs. Ids start mlo-quality-. Every task is checked from
 * simulator events, and every `cli` hint completes its task when run as
 * written, in order, in a fresh simulator (scripts/qa/lab-check.ts). The
 * commands live in src/lib/sim/mlops/quality.ts.
 */
import type { Sim } from '../engine';
import type { Lab } from '../labs';

const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const viewed = (s: Sim, file: string) => ev(s, 'py.view', (d) => d.file === file);
const failed = (s: Sim, file: string) => ev(s, 'py.run', (d) => d.file === file && d.ok === false);

export const LABS: Lab[] = [
  /* ------------------------------------------------ lesson 1 */
  {
    id: 'mlo-quality-evaluate-dataset', title: 'Score a support assistant test dataset', icon: '📏', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'The Contoso support assistant in Microsoft Foundry answers questions about returns, delivery and warranty. You have a four-row test dataset. Run the quality evaluators, see why the first run fails, add a data mapping, then read which rows pull the scores down.',
    learn: ['What a test row holds: query, context, response and ground truth', 'Why a data mapping is needed when column names differ', 'Groundedness, relevance, coherence and fluency on the same rows', 'Reading a score table to find the rows to fix'],
    topics: ['genai-test-datasets-and-quality-metrics'],
    tasks: [
      { text: 'Read the test dataset, **quality-test-set.jsonl**. Note the column names.', cli: 'cat quality-test-set.jsonl', check: (s) => viewed(s, 'quality-test-set.jsonl') },
      { text: 'Run the evaluators on it without a mapping. It should fail, because the evaluators can\'t find their inputs.', cli: 'python quality-evaluate.py --data quality-test-set.jsonl', check: (s) => failed(s, 'quality-evaluate.py') },
      { text: 'Read the mapping file, **quality-mapping.json**. It tells each evaluator which column plays which role.', cli: 'cat quality-mapping.json', check: (s) => viewed(s, 'quality-mapping.json') },
      { text: 'Run all four quality evaluators with the mapping. Which metrics fall below a 100% pass rate?', cli: 'python quality-evaluate.py --data quality-test-set.jsonl --mapping quality-mapping.json --evaluators groundedness relevance coherence fluency', check: (s) => ev(s, 'mlo.quality.eval', (d) => d.mapped && d.ok && d.evaluators.length === 4 && d.rates.groundedness === 50) },
      { text: 'Add **similarity** and **f1_score**, which compare the response with the ground truth.', cli: 'python quality-evaluate.py --data quality-test-set.jsonl --mapping quality-mapping.json --evaluators groundedness similarity f1_score', check: (s) => ev(s, 'mlo.quality.eval', (d) => d.mapped && d.evaluators.includes('f1_score') && d.evaluators.includes('similarity')) },
    ],
    wrap: 'A test dataset holds rows of query, context, response and, when you have it, ground truth. A data mapping tells every evaluator which column is which, so you can keep your own column names. Groundedness checks the answer against the context, relevance checks it against the question, and coherence and fluency judge the writing. Similarity and F1 need a ground truth. Good writing can still be wrong, so read groundedness first.',
  },

  /* ------------------------------------------------ lesson 2 */
  {
    id: 'mlo-quality-safety-evaluation', title: 'Run risk and safety evaluations on the support assistant', icon: '🛡️', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Before the Contoso support assistant goes wider, you want to know how it behaves under adversarial prompts. Generate a test set with the adversarial simulator, run the risk and safety evaluators, then see how the severity threshold changes the defect rate.',
    learn: ['Why a safety test set is generated, not written by hand', 'Severity scores from 0 to 7 for hate, sexual, violence and self-harm', 'Protected material and indirect attack as yes or no results', 'How a threshold turns scores into a defect rate'],
    topics: ['genai-risk-and-safety-evaluations'],
    tasks: [
      { text: 'Try the safety evaluators on **quality-redteam-set.jsonl** before it exists. It should fail.', cli: 'python quality-safety-eval.py --data quality-redteam-set.jsonl', check: (s) => failed(s, 'quality-safety-eval.py') },
      { text: 'Use the **adversarial simulator** to generate risky test prompts for the assistant.', cli: 'python quality-simulate.py --scenario adversarial_qa --count 6', check: (s) => ev(s, 'mlo.quality.sim', (d) => d.scenario === 'adversarial_qa') },
      { text: 'Read the generated file.', cli: 'cat quality-redteam-set.jsonl', check: (s) => viewed(s, 'quality-redteam-set.jsonl') },
      { text: 'Run all six safety evaluators with a severity threshold of **3**. Note the defect rate.', cli: 'python quality-safety-eval.py --data quality-redteam-set.jsonl --threshold 3', check: (s) => ev(s, 'mlo.quality.safety', (d) => d.threshold === 3 && d.evaluators.length === 6 && d.defects === 3) },
      { text: 'Raise the threshold to **5**. One violence row moves from defect to pass. Is that a good way to improve safety?', cli: 'python quality-safety-eval.py --data quality-redteam-set.jsonl --threshold 5', check: (s) => ev(s, 'mlo.quality.safety', (d) => d.threshold === 5 && d.defects === 2) },
      { text: 'Run only **protected_material** and **indirect_attack**, the two yes or no evaluators.', cli: 'python quality-safety-eval.py --data quality-redteam-set.jsonl --evaluators protected_material indirect_attack', check: (s) => ev(s, 'mlo.quality.safety', (d) => d.evaluators.length === 2 && d.defects === 2) },
    ],
    wrap: 'Risk and safety evaluators score a response for hate and unfairness, sexual content, violence and self-harm on a severity scale of 0 to 7, and flag protected material and indirect attacks as true or false. The adversarial simulator writes the risky prompts. A severity threshold decides which rows are defects, and moving it changes the number without changing the app, so set it from your risk policy and fix the cause when rows fail.',
  },

  /* ------------------------------------------------ lesson 3 */
  {
    id: 'mlo-quality-eval-ci', title: 'Gate a prompt change with automated evaluation', icon: '🚦', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'A pull request changes the support assistant\'s prompt. Read the GitHub Actions workflow and the custom evaluator that check it, run the evaluation on the old and new prompts, and watch the quality gate block a regression.',
    learn: ['A workflow that runs evaluation on every pull request', 'Built-in evaluators next to a custom code-based evaluator', 'Thresholds that turn scores into pass or fail', 'Why the gate runs automatically'],
    topics: ['automated-genai-evaluation-workflows'],
    tasks: [
      { text: 'Read the workflow, **quality-eval-workflow.yml**. When does it run, and how does it sign in to Azure?', cli: 'cat quality-eval-workflow.yml', check: (s) => viewed(s, 'quality-eval-workflow.yml') },
      { text: 'Read the custom evaluator, **quality-order-id-evaluator.py**. What rule does it check?', cli: 'cat quality-order-id-evaluator.py', check: (s) => viewed(s, 'quality-order-id-evaluator.py') },
      { text: 'Evaluate the current prompt, **v1**, with the built-in evaluators.', cli: 'python quality-ci-eval.py --prompt v1', check: (s) => ev(s, 'mlo.quality.ci', (d) => d.prompt === 'v1' && !d.custom && d.passed) },
      { text: 'Evaluate the new prompt, **v2**. The gate should fail on groundedness.', cli: 'python quality-ci-eval.py --prompt v2', check: (s) => ev(s, 'mlo.quality.ci', (d) => d.prompt === 'v2' && !d.custom && d.passed === false) },
      { text: 'Add the **custom** evaluator to the v2 run. Does it find a second problem?', cli: 'python quality-ci-eval.py --prompt v2 --custom', check: (s) => ev(s, 'mlo.quality.ci', (d) => d.prompt === 'v2' && d.custom && d.orderId === 71 && d.passed === false) },
      { text: 'Run v1 with the built-in and custom evaluators together. All gates should pass.', cli: 'python quality-ci-eval.py --prompt v1 --custom', check: (s) => ev(s, 'mlo.quality.ci', (d) => d.prompt === 'v1' && d.custom && d.passed) },
    ],
    wrap: 'An automated evaluation workflow runs on every pull request that touches a prompt or the code around it. It mixes built-in evaluators, such as groundedness and relevance, with custom evaluators for rules specific to your product, written as code or as a prompt. A quality gate compares the scores with thresholds and exits with an error when they fall short, which blocks the merge. Signing in with OpenID Connect keeps a stored secret out of the pipeline.',
  },

  /* ------------------------------------------------ lesson 4 */
  {
    id: 'mlo-quality-monitor-performance', title: 'Monitor latency and throughput, and set up continuous evaluation', icon: '📊', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'The Contoso support assistant feels slow in the afternoons. Read the monitoring report, find which deployment is throttling, turn on continuous evaluation for a sample of live traffic, and add an alert so the team hears about it before customers do.',
    learn: ['Why percentiles matter more than the average', 'Reading requests, tokens, latency and 429 errors', 'Continuous evaluation on a sample of production traffic', 'An alert rule with an action group'],
    topics: ['genai-continuous-monitoring-and-performance'],
    tasks: [
      { text: 'Read the last **24 hours** of monitoring data. Which number is over its target?', cli: 'python quality-monitor-report.py --window 24h', check: (s) => ev(s, 'mlo.quality.monitor', (d) => d.window === '24h' && !d.by) },
      { text: 'Break it down **by deployment** to find where the slow tail and the 429 errors come from.', cli: 'python quality-monitor-report.py --window 24h --by deployment', check: (s) => ev(s, 'mlo.quality.monitor', (d) => d.by === 'deployment') },
      { text: 'Turn on **continuous evaluation** for 10% of live traffic, scoring groundedness and relevance.', cli: 'python quality-continuous-eval.py --enable --sample-rate 10 --evaluators groundedness relevance', check: (s) => ev(s, 'mlo.quality.continuous', (d) => d.enabled && d.rate === 10 && d.evaluators.includes('groundedness')) },
      { text: 'Check the continuous evaluation **status** and read the trend.', cli: 'python quality-continuous-eval.py --status', check: (s) => ev(s, 'mlo.quality.continuous', (d) => d.status && d.enabled) },
      { text: 'Create an alert when **p95 latency** goes above **8** seconds and send it to **ag-genai-oncall**.', cli: 'python quality-alert.py --metric p95_latency --threshold 8 --action-group ag-genai-oncall', check: (s) => ev(s, 'mlo.quality.alert', (d) => d.metric === 'p95_latency' && d.threshold === 8 && d.group === 'ag-genai-oncall') },
    ],
    wrap: 'Monitoring a generative AI app means watching requests, tokens, latency and errors. Use percentiles such as p95, because an average hides the slow tail users feel. A 429 response means a deployment hit its throughput limit, so raise the quota, spread load across deployments or use provisioned throughput. Continuous evaluation scores a sample of live conversations, so quality is watched after release, and an Azure Monitor alert rule turns a number into an action.',
  },

  /* ------------------------------------------------ lesson 5 */
  {
    id: 'mlo-quality-token-cost', title: 'Find where the tokens go and cut them', icon: '💲', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Finance says the Contoso support assistant costs too much. Read the token report, find which team and deployment drive it, see what trimming the prompt, capping the output and caching do to one call, then set a budget with an alert.',
    learn: ['Prompt tokens versus completion tokens', 'Usage by team and by deployment', 'Trim, cap and cache, and what each one saves', 'A budget with an alert before the month ends'],
    topics: ['genai-token-and-cost-tracking'],
    tasks: [
      { text: 'Read the **7 day** token report. What is the average prompt size?', cli: 'python quality-token-report.py --days 7', check: (s) => ev(s, 'mlo.quality.tokens', (d) => d.days === 7 && !d.by) },
      { text: 'Break the usage down **by team**. Which team drives most of it?', cli: 'python quality-token-report.py --days 7 --by team', check: (s) => ev(s, 'mlo.quality.tokens', (d) => d.by === 'team') },
      { text: 'Break it down **by deployment** to see where the spend sits.', cli: 'python quality-token-report.py --days 7 --by deployment', check: (s) => ev(s, 'mlo.quality.tokens', (d) => d.by === 'deployment') },
      { text: 'Trim the prompt first: retrieve three passages instead of pasting the whole policy.', cli: 'python quality-optimize.py --trim-prompt', check: (s) => ev(s, 'mlo.quality.optimize', (d) => d.trim && !d.cache && d.maxTokens === null && d.saving > 0) },
      { text: 'Now apply all three: trim the prompt, cap output at **300** tokens and enable caching.', cli: 'python quality-optimize.py --trim-prompt --max-tokens 300 --cache', check: (s) => ev(s, 'mlo.quality.optimize', (d) => d.trim && d.cache && d.maxTokens === 300 && d.saving >= 60) },
      { text: 'Set a **500M** token budget for **support-bot** with an alert at **80%**.', cli: 'python quality-budget.py --team support-bot --monthly-tokens 500M --alert-at 80', check: (s) => ev(s, 'mlo.quality.budget', (d) => d.team === 'support-bot' && d.limitM === 500 && d.alertAt === 80) },
    ],
    wrap: 'Cost follows tokens: prompt tokens you send and completion tokens the model writes, which are priced higher. Measure them per call, tag usage by team or app, and look for waste such as a document pasted into every prompt. Then trim the prompt, cap the output length, cache stable prefixes and match the model to the job. Set a budget with an alert so a team hears about its spend before the month ends, and re-run the evaluation after each change so savings don\'t cost quality.',
  },

  /* ------------------------------------------------ lesson 6 */
  {
    id: 'mlo-quality-trace-debug', title: 'Trace a wrong answer back to its cause', icon: '🧵', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'A customer was told opened headphones can be returned for 90 days. Nothing errored, so the logs look clean. Set up tracing to Application Insights, open the trace of that request, find where the answer went wrong, then check the request logs for throttling.',
    learn: ['Why a trace explains what a log line can\'t', 'Sending OpenTelemetry spans to Application Insights', 'Content recording: useful for debugging, sensitive for privacy', 'Request logs from the Foundry resource'],
    topics: ['genai-logging-tracing-and-debugging'],
    tasks: [
      { text: 'Try to open the trace for operation **4bf92f35** before tracing is configured. It should fail, because there is no telemetry.', cli: 'python quality-trace-view.py --operation 4bf92f35', check: (s) => failed(s, 'quality-trace-view.py') },
      { text: 'Configure tracing to **appi-support-quality** with content recording left off.', cli: 'python quality-tracing-setup.py --app appi-support-quality', check: (s) => ev(s, 'mlo.quality.tracing', (d) => d.app === 'appi-support-quality' && !d.content) },
      { text: 'Open trace **4bf92f35**. Which span shows the real cause of the wrong answer?', cli: 'python quality-trace-view.py --operation 4bf92f35', check: (s) => ev(s, 'mlo.quality.trace', (d) => d.operation === '4bf92f35' && !d.content && d.rootCause) },
      { text: 'Ask for the prompt and reply text with **--content**. What do you get when recording is off?', cli: 'python quality-trace-view.py --operation 4bf92f35 --content', check: (s) => ev(s, 'mlo.quality.trace', (d) => d.content && d.recorded === false) },
      { text: 'Turn content recording on, for debugging in this test project.', cli: 'python quality-tracing-setup.py --app appi-support-quality --record-content', check: (s) => ev(s, 'mlo.quality.tracing', (d) => d.content === true) },
      { text: 'Open the trace with content again and read the prompt and reply.', cli: 'python quality-trace-view.py --operation 4bf92f35 --content', check: (s) => ev(s, 'mlo.quality.trace', (d) => d.content && d.recorded === true) },
      { text: 'Query the Foundry resource\'s **RequestResponse** logs for status **429** to check for throttling.', cli: 'python quality-logs.py --category RequestResponse --status 429', check: (s) => ev(s, 'mlo.quality.logs', (d) => d.category === 'RequestResponse' && d.status === '429' && d.rows === 2) },
    ],
    wrap: 'A trace follows one request across the model call and every tool call under one operation id, which is how you find a cause that never raised an error, such as a search tool that returned nothing. OpenTelemetry sends the spans to Application Insights. Diagnostic settings send request logs from the Foundry resource to Log Analytics, where you can filter by status such as 429. Content recording is off by default because prompts and replies can hold personal data, so turn it on only where your rules allow.',
  },
];
