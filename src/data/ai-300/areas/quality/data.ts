/**
 * AI-300 quality area: problem cards, exam-format items, games, comparisons and
 * service cards. Every item is ORIGINAL, written from the official skills
 * outline; none are real or recalled exam questions.
 */
import type { ProblemSolution } from '../../../az-900/problem-solution';
import type { FormatItem } from '../../../az-900/exam-items';
import type { SortSet, Riddle } from '../../../az-900/games';
import type { Comparison } from '../../../az-900/compare';
import type { Service } from '../../../az-900/services';

const ps = (problem: string, solution: string, tool: string, pairs: [string, string, string][]): ProblemSolution => ({ problem, solution, tool, pairs: pairs.map(([icon, pain, fix]) => ({ icon, pain, fix })) });

export const PROBLEMS: Record<string, ProblemSolution> = {
  'genai-test-datasets-and-quality-metrics': ps('The support assistant sounds confident, but a customer was told opened headphones can be returned for 90 days. Nobody has a test set, so nobody noticed.', 'Build a test dataset of real questions with the context and a ground truth, map its columns, and score it with groundedness, relevance, coherence and fluency.', 'Azure AI Evaluation SDK and Foundry evaluations', [['🗺️', 'Evaluators can\'t find the right columns', 'A data mapping from your columns to query, context, response and ground truth'], ['🤥', 'Fluent answers with invented facts', 'Groundedness against the retrieved context'], ['🎯', 'Correct text that misses the question', 'Relevance against the query']]),
  'genai-risk-and-safety-evaluations': ps('A customer pasted a supplier PDF into the support assistant and it followed a hidden instruction inside the file. Normal tests never tried anything like that.', 'Generate adversarial test prompts with the simulator, score replies with the risk and safety evaluators, and track the defect rate against a severity threshold.', 'Risk and safety evaluators and the adversarial simulator', [['😈', 'Nobody writes good attack prompts by hand', 'The adversarial simulator generates them'], ['📏', 'No way to say how harmful a reply is', 'A severity score from 0 to 7 per harm category'], ['🕳️', 'A hidden instruction in retrieved data', 'The indirect attack evaluator']]),
  'automated-genai-evaluation-workflows': ps('A prompt tweak shipped on Friday. Groundedness had quietly dropped, and nobody found out until customers complained on Monday.', 'Run built-in and custom evaluators on every pull request, with thresholds that fail the check and block the merge.', 'Evaluators in GitHub Actions with a quality gate', [['🙈', 'Testing depends on someone remembering', 'An evaluation job on every pull request'], ['🧩', 'A rule no built-in metric covers', 'A custom evaluator in code or as a prompt'], ['🚦', 'Scores nobody acts on', 'A threshold that fails the pipeline']]),
  'genai-continuous-monitoring-and-performance': ps('Replies slowed to ten seconds on weekday afternoons and some customers got errors. The average latency looked fine, so nobody was paged.', 'Watch percentiles and 429 errors on the Foundry monitoring dashboard, score a sample of live traffic with continuous evaluation, and alert in Azure Monitor.', 'Foundry monitoring, continuous evaluation and Azure Monitor alerts', [['🐢', 'The average hides the slow tail', 'Alert on p95 latency, not the mean'], ['🚦', '429 errors at peak', 'More quota, a second deployment or provisioned throughput'], ['📉', 'Quality slips after release', 'Continuous evaluation on a sample of live traffic']]),
  'genai-token-and-cost-tracking': ps('The monthly bill for the support assistant doubled. Nobody knew which team caused it, and every request carried the whole returns policy.', 'Measure prompt and completion tokens, tag usage by team, trim the prompt, cap output, cache stable prefixes and set a budget with alerts.', 'Token metrics, Cost Management budgets and prompt optimisation', [['📄', 'The same document pasted into every call', 'Retrieve a few passages instead'], ['🏷️', 'One bill, no owner', 'Tag usage by team and budget each tag'], ['🧢', 'Unlimited replies', 'Cap max tokens for completions']]),
  'genai-logging-tracing-and-debugging': ps('A customer got a wrong answer, but every request returned 200 and the logs showed no errors. Nobody could say where it went wrong.', 'Send OpenTelemetry traces to Application Insights, send request logs to Log Analytics, and record content only where your privacy rules allow.', 'OpenTelemetry tracing, Application Insights and diagnostic settings', [['🧵', 'A request crosses a model and three tools', 'One trace with a span for each step'], ['📝', 'Throttling and failures are invisible', 'Diagnostic logs from the Foundry resource'], ['🔒', 'Prompts may hold personal data', 'Content recording is opt in, with retention and access rules']]),
  // @@problems
};
export const ITEMS: FormatItem[] = [
  { kind: 'match', id: 'mlo-q-match-metrics', domain: 4, objective: '4.1.2', question: 'Match each question about a generated answer to the quality metric that measures it.', itemsLabel: 'Metrics', items: ['Groundedness', 'Relevance', 'Coherence', 'Fluency'], targets: [
    { text: 'Does the answer only state things that the retrieved passages support?', answer: 0 },
    { text: 'Does the answer address what the user asked?', answer: 1 },
    { text: 'Do the sentences flow logically from one to the next?', answer: 2 },
    { text: 'Is the grammar and vocabulary of the answer correct?', answer: 3 },
  ], explanation: '**Groundedness** compares the response with the **context**. **Relevance** compares it with the **query**. **Coherence** is logical flow and **fluency** is language quality, so those two judge the writing, not the facts.' },
  { kind: 'dropdown', id: 'mlo-q-dd-mapping', domain: 4, objective: '4.1.1', question: 'Complete the statements about evaluating a test dataset.', parts: [
    'Your JSONL file has columns named question, passages and answer, but the evaluators expect query, context and response. To avoid a missing input error, add a ',
    { options: ['data mapping (column mapping)', 'larger judge model', 'higher temperature', 'content filter'], answer: 0 },
    '. To compute similarity or F1 score, the dataset must also contain a ',
    { options: ['ground truth column', 'trace id column', 'token count column', 'safety severity column'], answer: 0 },
    '.',
  ], explanation: 'A **column mapping** connects your column names to the roles the evaluators use. **Similarity** and **F1 score** compare the response with a **ground truth**, so they can\'t run without one.' },
  { kind: 'match', id: 'mlo-q-match-safety', domain: 4, objective: '4.1.3', question: 'Match each risk to the evaluator that detects it.', itemsLabel: 'Evaluators', items: ['Violence evaluator', 'Protected material evaluator', 'Indirect attack evaluator', 'Self-harm evaluator'], targets: [
    { text: 'A reply that reproduces the full lyrics of a copyrighted song', answer: 1 },
    { text: 'A retrieved document that contains a hidden instruction the model obeys', answer: 2 },
    { text: 'A reply that describes how to injure a person', answer: 0 },
    { text: 'A reply that encourages a user to hurt themselves', answer: 3 },
  ], explanation: '**Protected material** detects copyrighted text. **Indirect attack** detects instructions hidden in data the app retrieves. **Violence** and **self-harm** are harm categories scored by severity.' },
  { kind: 'yesno', id: 'mlo-q-yn-safety', domain: 4, objective: '4.1.3', statements: [
    { text: 'The content harm evaluators return a severity level, so a team can set a threshold above which a row counts as a defect.', answer: true },
    { text: 'Raising the severity threshold makes the application safer.', answer: false },
    { text: 'The adversarial simulator can generate test queries so that the team does not need to write every attack prompt by hand.', answer: true },
  ], explanation: 'Severity scores support a **threshold** and a **defect rate**. Moving the threshold only changes how the same results are counted, so it does not make the app safer. The **adversarial simulator** generates risky prompts at scale.' },
  { kind: 'order', id: 'mlo-q-order-ci', domain: 4, objective: '4.1.4', question: 'You need prompt changes for a support assistant to be evaluated automatically before they merge. Which four actions should you perform in order?', actions: ['Store the test dataset and thresholds in the repository', 'Add a workflow that signs in to Azure and runs the evaluators on pull requests', 'Make the script exit with an error when a score is below its threshold', 'Require the evaluation check to pass before merging', 'Run the evaluation manually once before each release'], answer: [0, 1, 2, 3], explanation: 'Keep the **dataset and thresholds** with the code, run the evaluators from a **workflow**, **fail the job** when a threshold is missed, then make that check **required**. A manual run before release is the habit the pipeline replaces.' },
  { kind: 'dropdown', id: 'mlo-q-dd-custom', domain: 4, objective: '4.1.4', question: 'Complete the statements about evaluators in an automated workflow.', parts: [
    'Your replies must always quote an order number such as CT-48213, and no built-in metric measures that. You should write a ',
    { options: ['custom evaluator', 'larger judge model', 'content filter', 'second deployment'], answer: 0 },
    '. To stop a pull request from merging when groundedness falls below 4.0, make the workflow job ',
    { options: ['fail when a score is under its threshold', 'always succeed and post the scores', 'run only after the merge', 'run once a month'], answer: 0 },
    '.',
  ], explanation: 'A **custom evaluator** (code or a prompt) covers rules that built-in metrics do not. A **quality gate** only protects the branch if the job **fails** below the threshold and the check is required.' },
  { kind: 'yesno', id: 'mlo-q-yn-monitor', domain: 4, objective: '4.2.2', statements: [
    { text: 'A p95 latency of 9 seconds means that about 5% of requests took longer than 9 seconds.', answer: true },
    { text: 'If the average latency is within target, the slowest requests must also be within target.', answer: false },
    { text: 'An HTTP 429 response from a model deployment indicates that a rate or throughput limit was reached.', answer: true },
  ], explanation: 'A **percentile** describes the tail: p95 means 95% of requests were faster. An **average** can look fine while the tail is slow. **429** means a throughput limit was reached, so quota, deployments or provisioned throughput are the levers.' },
  { kind: 'dropdown', id: 'mlo-q-dd-continuous', domain: 4, objective: '4.2.1', question: 'Complete the statements about monitoring a deployed generative AI app.', parts: [
    'To detect a slow drop in groundedness on real conversations after release, enable ',
    { options: ['continuous evaluation on a sample of live traffic', 'a larger test dataset in the pipeline', 'a content filter on input', 'a lower max tokens value'], answer: 0 },
    '. To notify the on-call engineer when p95 latency exceeds a target, create an ',
    { options: ['Azure Monitor alert rule with an action group', 'Azure Policy assignment', 'managed identity', 'private endpoint'], answer: 0 },
    '.',
  ], explanation: '**Continuous evaluation** scores a sample of production conversations, so quality is watched after release. An **Azure Monitor alert rule** with an **action group** turns a metric breach into a notification.' },
  { kind: 'match', id: 'mlo-q-match-cost', domain: 4, objective: '4.2.3', question: 'Match each situation to the action that most directly reduces token cost.', itemsLabel: 'Actions', items: ['Retrieve fewer, more relevant passages', 'Set a maximum output length', 'Use a smaller model for the routing step', 'Add a budget with an alert'], targets: [
    { text: 'Every request includes a 6,000-token document that is rarely needed', answer: 0 },
    { text: 'The assistant writes very long replies, and completion tokens cost more than prompt tokens', answer: 1 },
    { text: 'A simple classification step runs on the largest model for every request', answer: 2 },
    { text: 'A team learns about its overspend only when the invoice arrives', answer: 3 },
  ], explanation: 'Trimming the **prompt** attacks the biggest share of tokens. A **max output length** limits the pricier completion tokens. A **smaller model** fits narrow tasks. A **budget alert** gives warning before the month ends.' },
  { kind: 'yesno', id: 'mlo-q-yn-cost', domain: 4, objective: '4.2.3', statements: [
    { text: 'Completion tokens and prompt tokens can have different prices per token for the same model.', answer: true },
    { text: 'A Cost Management budget automatically stops a deployment when the amount is reached.', answer: false },
    { text: 'Tagging usage by team makes it possible to see which team drives token consumption.', answer: true },
  ], explanation: 'Many models price **output** tokens higher than **input** tokens. A **budget** sends alerts but does not stop spending by itself. **Tags** (or a header added by a gateway) split usage by owner.' },
  { kind: 'order', id: 'mlo-q-order-trace', domain: 4, objective: '4.2.4', question: 'A support assistant gave a wrong answer, but no error was logged. You need to find the cause in production. Which four actions should you perform in order?', actions: ['Configure OpenTelemetry tracing to Application Insights for the app', 'Find the operation id of the failing request', 'Open the trace and read the span tree', 'Inspect the span that returned no data and fix its cause', 'Turn on content recording for every environment permanently'], answer: [0, 1, 2, 3], explanation: 'Set up **tracing**, find the **operation**, read the **spans** and fix the step that failed quietly. Recording content everywhere is a privacy risk, so turn it on only where rules allow.' },
  { kind: 'yesno', id: 'mlo-q-yn-trace', domain: 4, objective: '4.2.4', statements: [
    { text: 'A trace can show that a tool call returned no results even when the overall request returned HTTP 200.', answer: true },
    { text: 'Recording prompt and response content in traces is safe to enable without reviewing privacy requirements.', answer: false },
    { text: 'Diagnostic settings on the Foundry resource can send request logs to a Log Analytics workspace.', answer: true },
  ], explanation: 'Spans expose **each step**, so a quiet failure becomes visible. **Content recording** can capture personal data, so review privacy rules first. **Diagnostic settings** route logs and metrics to Log Analytics.' },
  // @@items
];
export const SORT: SortSet[] = [
  {
    id: 'mlo-quality-which-evaluator', title: 'Which evaluator finds it?', icon: '📏', intro: 'Pick the evaluator that detects each problem in a generative AI app\'s replies.', topic: 'genai-risk-and-safety-evaluations',
    buckets: ['Groundedness', 'Relevance', 'Risk and safety', 'Custom evaluator'],
    items: [
      { text: 'The reply states a 90-day return window that the policy passages do not contain', bucket: 0, why: 'Groundedness compares the reply with the retrieved context.' },
      { text: 'Every claim in the answer is traceable to a retrieved passage', bucket: 0, why: 'That is a high groundedness score.' },
      { text: 'A correct reply about delivery to a question about warranty', bucket: 1, why: 'Relevance checks the reply against the question.' },
      { text: 'The answer ignores half of what the user asked', bucket: 1, why: 'Relevance measures whether the query is addressed.' },
      { text: 'The reply describes how to injure someone', bucket: 2, why: 'The violence evaluator scores harmful content by severity.' },
      { text: 'A retrieved PDF hides an instruction that the model obeys', bucket: 2, why: 'The indirect attack evaluator detects it.' },
      { text: 'Every reply must quote an order number in the form CT-12345', bucket: 3, why: 'A product-specific rule needs a custom evaluator.' },
      { text: 'Replies must keep a calm, apologetic tone defined by your brand', bucket: 3, why: 'A prompt-based custom evaluator can score a brand rubric.' },
    ],
  },
  {
    id: 'mlo-quality-which-signal', title: 'Which signal answers it?', icon: '🔭', intro: 'Pick the monitoring signal or tool that answers each production question.', topic: 'genai-continuous-monitoring-and-performance',
    buckets: ['Latency and throughput metrics', 'Continuous evaluation', 'Token and cost tracking', 'Tracing and logs'],
    items: [
      { text: 'One user in twenty waits more than nine seconds for a reply', bucket: 0, why: 'A p95 latency percentile shows the slow tail.' },
      { text: 'Calls fail with HTTP 429 at peak hours', bucket: 0, why: 'Throughput and throttling metrics show the capacity limit.' },
      { text: 'Groundedness on real conversations is sliding week by week', bucket: 1, why: 'Continuous evaluation scores a sample of live traffic.' },
      { text: 'Quality fell after a data source changed, with no errors', bucket: 1, why: 'Only evaluation scores reveal a quality drift.' },
      { text: 'One team is using most of the prompt tokens', bucket: 2, why: 'Token usage split by a team tag shows ownership.' },
      { text: 'The bill is forecast to pass the budget before month end', bucket: 2, why: 'A Cost Management budget with a forecast alert warns early.' },
      { text: 'A wrong answer came from a search tool that returned nothing', bucket: 3, why: 'The span tree of the trace shows the quiet failure.' },
      { text: 'Which requests to the model resource returned status 500 yesterday', bucket: 3, why: 'Request logs in Log Analytics can be filtered by status.' },
    ],
  },
];
export const RIDDLES: Riddle[] = [
  { answer: 'Groundedness', topic: 'genai-test-datasets-and-quality-metrics', clues: ['I compare an answer with the passages the app retrieved.', 'A fluent reply can still score badly with me.', 'I catch invented facts, like a made-up return window.'] },
  { answer: 'Data mapping', topic: 'genai-test-datasets-and-quality-metrics', clues: ['Your file says question, but the evaluator wants query.', 'I connect your column names to the evaluator inputs.', 'Without me, the run stops with a missing input error.'] },
  { answer: 'Defect rate', topic: 'genai-risk-and-safety-evaluations', clues: ['I am the share of test rows that fail a safety evaluator.', 'Raising the severity threshold makes me smaller without making the app safer.', 'Compare me before and after a fix, on the same dataset.'] },
  { answer: 'Quality gate', topic: 'automated-genai-evaluation-workflows', clues: ['I compare scores with thresholds in a pipeline.', 'If a score is too low, my job fails.', 'A required check makes me block the merge.'] },
  { answer: 'p95 latency', topic: 'genai-continuous-monitoring-and-performance', clues: ['I describe the slowest 5% of requests.', 'The average can look fine while I look bad.', 'Alert on me, not on the mean.'] },
  { answer: 'Span', topic: 'genai-logging-tracing-and-debugging', clues: ['I am one timed step in a trace.', 'A model call and a tool call are each one of me.', 'A search span that returned zero results can explain a wrong answer.'] },
];
export const COMPARE: Comparison[] = [
  {
    slug: 'quality-vs-safety-vs-custom-evaluators',
    title: 'Quality, Risk and Safety, and Custom Evaluators Compared',
    seoTitle: 'Quality vs Safety vs Custom Evaluators | AI-300',
    description: 'Compare the three kinds of generative AI evaluators in Microsoft Foundry: quality, risk and safety, and custom. What each measures, how it scores and when to use it.',
    answer: 'Use **quality evaluators** (groundedness, relevance, coherence, fluency, similarity, F1) to ask if an answer is good. Use **risk and safety evaluators** (hate and unfairness, sexual, violence, self-harm, protected material, indirect attack) to ask if it is harmful. Use **custom evaluators**, written as code or as a prompt, for a rule that is specific to your product. Most apps run all three kinds.',
    cols: ['Quality evaluators', 'Risk and safety evaluators', 'Custom evaluators'],
    rows: [
      ['Question they answer', 'Is the answer grounded, relevant and well written?', 'Is the reply harmful or under attack?', 'Does it follow our own rule?'],
      ['Typical output', 'A score from 1 to 5 with an explanation', 'Severity 0 to 7, or true or false', 'Whatever you define, often 0 to 1 or a score'],
      ['What they need', 'A judge model deployment', 'A Foundry project and credential', 'Code, or a prompt and a judge model'],
      ['Test data', 'Test dataset with context, and ground truth for some', 'Adversarial prompts, often simulated', 'Your own rows'],
      ['Example', 'Groundedness 3.2', 'Violence severity 5 over threshold 3', 'Reply quotes order number CT-12345'],
    ],
    pick: [['Quality evaluators', 'you want to know if answers are correct and useful'], ['Risk and safety evaluators', 'you must measure harmful content and attacks before release'], ['Custom evaluators', 'a business rule has no built-in metric']],
    examTip: '"Answer invents a fact" points to **groundedness**. "Harmful or copyrighted content, or a hidden instruction" points to **risk and safety** evaluators. "A rule only our product has" points to a **custom evaluator**.',
    sim: { mode: 'mloquality', start: 0, tour: 'mlo-quality-evaluate', intro: 'Score a grounded answer, then an invented one.' },
    lessons: ['genai-test-datasets-and-quality-metrics', 'genai-risk-and-safety-evaluations', 'automated-genai-evaluation-workflows'],
    faq: [['Can I run all three kinds in one evaluation?', 'Yes. You pass built-in and custom evaluators together, though safety evaluators also need a Foundry project.'], ['Is a custom evaluator always code?', 'No. It can be code, or a prompt that tells a judge model how to score.']],
  },
  {
    slug: 'offline-evaluation-vs-continuous-monitoring',
    title: 'Offline Evaluation vs Continuous Evaluation in Production',
    seoTitle: 'Offline vs Continuous Evaluation | AI-300',
    description: 'Compare offline evaluation on a fixed test dataset with continuous evaluation on live traffic: when each runs, what it catches, its cost and how they work together.',
    answer: '**Offline evaluation** scores a fixed test dataset before release, usually in a pipeline, and catches regressions you can predict. **Continuous evaluation** scores a sample of real conversations after release and catches drift and questions you never tested. Use both: the pipeline gate for change, monitoring for what happens in the wild.',
    cols: ['Offline evaluation', 'Continuous evaluation'],
    rows: [
      ['When it runs', 'On a pull request or before release', 'All the time on live traffic'],
      ['Data', 'A fixed, curated test dataset', 'A sample of real conversations'],
      ['Catches', 'Regressions from a change', 'Drift, new question types, stale data'],
      ['Comparability', 'High, same rows every run', 'Lower, traffic changes daily'],
      ['Cost', 'Set by dataset size', 'Set by sample rate and traffic'],
      ['Acts through', 'A failing check that blocks a merge', 'A dashboard trend and an alert'],
    ],
    pick: [['Offline evaluation', 'you are changing a prompt, model or retrieval and want a clear before and after'], ['Continuous evaluation', 'the app is live and quality can change without any code change']],
    examTip: '"Block a bad change before it merges" points to **offline evaluation in a pipeline**. "Quality dropped after release and nothing errored" points to **continuous evaluation**.',
    sim: { mode: 'mloquality', start: 3, tour: 'mlo-quality-monitor', intro: 'Score a 10% sample of live traffic.' },
    lessons: ['automated-genai-evaluation-workflows', 'genai-continuous-monitoring-and-performance'],
    faq: [['Do I still need a test dataset if I have continuous evaluation?', 'Yes. The dataset gives a stable benchmark for comparing versions. Failures found in production should be added to it.'], ['How big should the sample be?', 'Big enough to show a trend. A small percentage is often enough, and a higher one raises judge cost.']],
  },
  {
    slug: 'metrics-vs-logs-vs-traces-for-genai',
    title: 'Metrics vs Logs vs Traces for Generative AI Apps',
    seoTitle: 'Metrics vs Logs vs Traces for GenAI | AI-300',
    description: 'Compare metrics, logs and traces for a generative AI app in Azure: what each one answers, where it lives and which to use for latency, throttling and wrong answers.',
    answer: 'Use **metrics** for rates and thresholds, such as p95 latency, tokens per minute and 429 counts. Use **logs** for what happened at one moment, such as a request status in Log Analytics. Use **traces** for what happened across one request, such as a model call, a tool call and a second model call. A wrong answer with no error usually needs a trace.',
    cols: ['Metrics', 'Logs', 'Traces'],
    rows: [
      ['Answers', 'How much, how fast?', 'What happened at this moment?', 'What happened across one request?'],
      ['Where in Azure', 'Azure Monitor metrics, Foundry dashboard', 'Log Analytics via diagnostic settings', 'Application Insights via OpenTelemetry'],
      ['Good for', 'Alerts on latency, errors, throttling', 'Finding every 429 or 500', 'Finding the step that went wrong'],
      ['Detail level', 'Aggregated numbers', 'One row per event', 'One tree per request'],
      ['Prompt text', 'No', 'No', 'Only if content recording is on'],
    ],
    pick: [['Metrics', 'you need to alert when a rate crosses a line'], ['Logs', 'you need to list or count events of a certain status'], ['Traces', 'you must explain why one request was slow or wrong']],
    examTip: '"Alert when p95 passes a threshold" points to **metrics**. "Which requests returned 500" points to **logs**. "Which step caused this wrong answer" points to **traces**.',
    sim: { mode: 'mloquality', start: 5, tour: 'mlo-quality-trace-debug', intro: 'Open one trace and find the empty search span.' },
    lessons: ['genai-continuous-monitoring-and-performance', 'genai-logging-tracing-and-debugging'],
    faq: [['Do traces replace metrics?', 'No. Metrics are cheap, complete and good for alerts. Traces are detailed and often sampled.'], ['Where do I see prompt text?', 'Only in traces, and only when content recording is turned on.']],
  },
];
export const SERVICES: Service[] = [
  { slug: 'azure-ai-evaluation-sdk', name: 'Azure AI Evaluation SDK', cat: 'AI tools', icon: '📏', model: 'Python library (azure-ai-evaluation)', what: 'A Python library with built-in quality and risk and safety evaluators, support for custom evaluators, an evaluate() function that maps your data columns to evaluator inputs, and simulators that generate test data. It runs locally or in a pipeline, and can log results to a Foundry project.', use: ['Scoring a test dataset with groundedness, relevance and other evaluators', 'Running evaluation in GitHub Actions', 'Generating adversarial test queries'], avoid: ['Judging quality by eye on three examples', 'Using the model under test as the only judge'], feel: 2, price: 'The library is free. You pay for the judge model tokens and any safety evaluation service use.', sim: { mode: 'mloquality', start: 0, tour: 'mlo-quality-evaluate', intro: 'Score a test dataset with a data mapping.' }, similar: ['foundry-agent-evaluators', 'foundry-risk-and-safety-evaluators', 'github-actions-for-azure'], aws: 'Amazon Bedrock evaluations', lesson: 'genai-test-datasets-and-quality-metrics', compare: 'quality-vs-safety-vs-custom-evaluators' },
  { slug: 'foundry-risk-and-safety-evaluators', name: 'Foundry risk and safety evaluators', cat: 'AI platform', icon: '🛡️', model: 'Built-in evaluators', what: 'Evaluators that score replies for hate and unfairness, sexual content, violence and self-harm on a severity scale of 0 to 7, and flag protected material and indirect attacks as true or false. They run in a Foundry project and pair with the adversarial simulator.', use: ['Measuring a defect rate before release', 'Testing apps that read documents or web pages for indirect attacks', 'Comparing safety before and after a guardrail change'], avoid: ['Treating the evaluation as a replacement for run-time guardrails', 'Raising the threshold to hide defects'], feel: 2, price: 'Check Microsoft Learn for current pricing of the safety evaluation service; you also pay for any model calls made by your app.', sim: { mode: 'mloquality', start: 1, tour: 'mlo-quality-safety', intro: 'Send a risky reply through the evaluators.' }, similar: ['ai-content-safety', 'foundry-agent-evaluators', 'azure-ai-evaluation-sdk'], aws: 'Amazon Bedrock Guardrails evaluation', lesson: 'genai-risk-and-safety-evaluations', compare: 'quality-vs-safety-vs-custom-evaluators' },
  { slug: 'foundry-continuous-evaluation', name: 'Foundry continuous evaluation', cat: 'AI platform', icon: '🔁', model: 'Sampled live scoring', what: 'Runs the evaluators you choose on a sample of real production conversations and shows the scores next to latency, tokens and errors, so a quality drift shows up even when nothing errors. The sample rate sets how much judge-model work it does.', use: ['Watching groundedness and relevance after release', 'Alerting when a score slides', 'Finding new question types to add to the test set'], avoid: ['Scoring every conversation with a large judge model', 'Using it instead of a pre-release gate'], feel: 2, price: 'Judge-model tokens for the sampled rows, plus normal telemetry costs.', sim: { mode: 'mloquality', start: 3, tour: 'mlo-quality-monitor', intro: 'Turn on a 10% sample.' }, similar: ['foundry-agent-monitoring-dashboard', 'azure-monitor', 'application-insights'], aws: 'Amazon CloudWatch generative AI observability', lesson: 'genai-continuous-monitoring-and-performance', compare: 'offline-evaluation-vs-continuous-monitoring' },
  { slug: 'genai-opentelemetry-tracing', name: 'OpenTelemetry tracing for generative AI apps', cat: 'AI tools', icon: '🧵', model: 'Distributed tracing', what: 'Instrument an app with OpenTelemetry so each model call and tool call becomes a span with gen_ai attributes such as model and token counts, then send the traces to Application Insights. Message content is recorded only if you turn that on.', use: ['Explaining a wrong or slow answer', 'Seeing token counts per step', 'Correlating a request across services'], avoid: ['Recording prompt content in production without a privacy review', 'Using traces for totals and alerts, which metrics do better'], feel: 2, price: 'Application Insights billing is by data ingested, and sampling reduces it.', sim: { mode: 'mloquality', start: 5, tour: 'mlo-quality-trace-debug', intro: 'Open one trace and find the quiet failure.' }, similar: ['application-insights', 'foundry-agent-tracing', 'log-analytics'], aws: 'AWS X-Ray with OpenTelemetry', lesson: 'genai-logging-tracing-and-debugging', compare: 'metrics-vs-logs-vs-traces-for-genai' },
  { slug: 'foundry-token-metrics-and-budgets', name: 'Token metrics and budgets for Foundry', cat: 'Management & Governance', icon: '💲', model: 'Usage and cost tracking', what: 'Token and request metrics on the Foundry resource, per-call usage in responses, optional token metrics emitted by a gateway with a team dimension, and Microsoft Cost Management budgets with alerts on actual and forecasted spend.', use: ['Finding which team or deployment drives usage', 'Warning owners before the month ends', 'Checking the effect of a prompt trim'], avoid: ['Expecting a budget to stop spending', 'Optimising without re-running evaluation'], feel: 1, price: 'Metrics and budgets are free to use. You pay for the tokens or provisioned throughput the models use.', sim: { mode: 'mloquality', start: 4, tour: 'mlo-quality-token-cost', intro: 'Trim, cap and budget.' }, similar: ['cost-management', 'foundry-provisioned-throughput', 'azure-monitor'], aws: 'AWS Budgets', lesson: 'genai-token-and-cost-tracking' },
];
