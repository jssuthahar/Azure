import type { SceneSpec } from '@msdevbuild/config/scenes';

/** AI-300 optimize: stick-figure scenes keyed ai-300/optimize-genai-systems/<lesson slug>. See ../ai-500.ts for the templates in use. */
const OP = 'ai-300/optimize-genai-systems/';

export const SCENES: Record<string, SceneSpec> = {
  [`${OP}rag-chunking-thresholds-and-retrieval-tuning`]: { template: 'gate', data: { gate: 'Score 0.5', good: 'Strong match', bad: 'Weak match', target: 'Prompt' }, caption: 'Cut the library into sensible pages, then keep only the pages that really match before they reach the model.' },
  [`${OP}embedding-model-selection-and-tuning`]: { template: 'compare', data: { a: { title: 'General model', note: 'misses jargon' }, b: { title: 'Domain-tuned', note: 'knows your words' }, pick: 'b', verdict: 'Test on your questions' }, caption: 'A dictionary for everyone works, but one written for your company finds your words faster.' },
  [`${OP}hybrid-search-for-rag-accuracy`]: { template: 'router', data: { hub: 'Hybrid query', targets: ['Keyword list', 'Vector list', 'Merged list'], tags: ['exact ids', 'meaning', 'RRF'] }, caption: 'Two searchers look in their own way, then their lists are merged so a good answer from either one rises.' },
  [`${OP}rag-relevance-metrics-and-ab-testing`]: { template: 'checklist', data: { title: 'Prove it is better', items: ['Fixed test questions', 'Precision and recall', 'MRR and NDCG', 'Long enough A/B test'] }, caption: 'Say "better" with numbers: score on fixed questions first, then let real users vote for long enough.' },
  [`${OP}advanced-fine-tuning-methods`]: { template: 'router', data: { hub: 'Base model', targets: ['SFT', 'DPO', 'RFT'], tags: ['copy answers', 'prefer better', 'graded reasoning'] }, caption: 'Copy a model answer, pick the better of two, or earn points from a grader: three ways to teach the same student.' },
  [`${OP}synthetic-data-for-fine-tuning`]: { template: 'flow', data: { steps: ['Teacher writes', 'Filter', 'Mix real', 'Train'], item: 'Q&A pair' }, caption: 'A teacher writes practice questions, you throw out the bad ones, add real ones, and only then train.' },
  [`${OP}fine-tuned-model-monitoring-and-promotion`]: { template: 'flow', data: { steps: ['Compare', 'Staging', 'Canary 10%', 'All traffic'], item: 'model v3' }, caption: 'A new model earns its place step by step, and a watcher is ready to roll it back.' },
};
