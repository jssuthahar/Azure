import type { SceneSpec } from '@msdevbuild/config/scenes';

/** AI-300 quality: stick-figure scenes keyed ai-300/genai-quality-and-observability/<lesson slug>. See ../ai-500.ts for the templates in use. */
const Q = 'ai-300/genai-quality-and-observability/';

export const SCENES: Record<string, SceneSpec> = {
  [`${Q}genai-test-datasets-and-quality-metrics`]: { template: 'checklist', data: { title: 'Score each answer', items: ['Grounded?', 'Relevant?', 'Coherent?', 'Fluent?'] }, caption: 'A test set is a quiz for your assistant. Each answer gets the same four questions, so you can compare one version with the next.' },
  [`${Q}genai-risk-and-safety-evaluations`]: { template: 'gate', data: { gate: 'Safety check', good: 'Harmless reply', bad: 'Hidden attack', target: 'Customer' }, caption: 'Before a reply reaches a customer it passes a safety gate. Risky replies get a score, and anything over your line is a defect.' },
  [`${Q}automated-genai-evaluation-workflows`]: { template: 'flow', data: { steps: ['Pull request', 'Run evaluators', 'Check scores', 'Merge or block'], item: 'prompt v2' }, caption: 'Every prompt change rides the same belt. The scores decide whether it merges, so nobody has to remember to test.' },
  [`${Q}genai-continuous-monitoring-and-performance`]: { template: 'checklist', data: { title: 'Live dashboard', items: ['Requests', 'p95 latency', '429 errors', 'Quality sample'] }, caption: 'After launch you watch a few numbers all the time, and you alert on the slow tail, not the average.' },
  [`${Q}genai-token-and-cost-tracking`]: { template: 'router', data: { hub: 'Token bill', targets: ['Support bot', 'Search', 'HR bot'], tags: ['71%', '19%', '10%'] }, caption: 'Tag every call with its team and the bill splits itself. Then you know whose prompts to trim first.' },
  [`${Q}genai-logging-tracing-and-debugging`]: { template: 'flow', data: { steps: ['User', 'Model', 'Search tool', 'Reply'], item: 'trace ID' }, caption: 'One trace ID follows the request through every step, so you can see the step that went quiet and caused the wrong answer.' },
};
