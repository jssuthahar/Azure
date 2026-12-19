/**
 * AI-300 "optimize" practice labs. Ids start mlo-optimize-. Every task is checked from
 * simulator events, and every `cli` hint completes its task when run as
 * written, in order, in a fresh simulator (scripts/qa/lab-check.ts). The
 * commands live in src/lib/sim/mlops/optimize.ts.
 */
import type { Sim } from '../engine';
import type { Lab } from '../labs';

const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const viewed = (s: Sim, file: string) => ev(s, 'py.view', (d) => d.file === file);
const failed = (s: Sim, file: string) => ev(s, 'py.run', (d) => d.file === file && d.ok === false);

export const LABS: Lab[] = [
  {
    id: 'mlo-optimize-rag-tuning', title: 'Tune retrieval and pick an embedding model', icon: '🎚️', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'The Contoso policy assistant answers from Azure AI Search, but it often misses the right passage. Score the current settings on a 200-question eval set, change chunk size, overlap, top-k and the score threshold one at a time, then compare embedding models.',
    learn: ['Chunk size and overlap and what each does to recall and precision', 'Top-k and a minimum score threshold', 'Why you tune with an eval set, not by feel', 'Embedding models, shortened dimensions and a domain-tuned model'],
    topics: ['rag-chunking-thresholds-and-retrieval-tuning', 'embedding-model-selection-and-tuning'],
    tasks: [
      { text: 'Read the eval set, **optimize-eval-set.jsonl**. Each question lists the chunks a person marked as relevant.', cli: 'cat optimize-eval-set.jsonl', check: (s) => viewed(s, 'optimize-eval-set.jsonl') },
      { text: 'Score the **current settings** (2,000-token chunks, no overlap, top-k 10, no threshold).', cli: 'python optimize-rag-eval.py', check: (s) => ev(s, 'opt.rag', (d) => d.chunk >= 2000 && d.overlap === 0 && !d.tuned) },
      { text: 'Shrink the chunks to **512 tokens** and add **64 tokens of overlap**. Recall should jump.', cli: 'python optimize-rag-eval.py --chunk-size 512 --overlap 64', check: (s) => ev(s, 'opt.rag', (d) => d.chunk === 512 && d.overlap === 64 && d.recall >= 0.8) },
      { text: 'Send only **5 chunks** and drop anything under a **0.5** score. Precision should improve with recall intact.', cli: 'python optimize-rag-eval.py --chunk-size 512 --overlap 64 --top-k 5 --min-score 0.5', check: (s) => ev(s, 'opt.rag', (d) => d.chunk === 512 && d.topK === 5 && d.minScore === 0.5 && d.tuned) },
      { text: 'Compare **text-embedding-3-large** shortened to **1024 dimensions** against the full size.', cli: 'python optimize-embed-compare.py --model text-embedding-3-large --dimensions 1024', check: (s) => ev(s, 'opt.embed', (d) => d.model === 'text-embedding-3-large' && d.dims === 1024) },
      { text: 'Try the **domain-tuned** model, contoso-policy-embed, and read the recall.', cli: 'python optimize-embed-compare.py --model contoso-policy-embed', check: (s) => ev(s, 'opt.embed', (d) => d.tuned === true) },
    ],
    wrap: 'Change one retrieval setting at a time and score it on a fixed eval set. Medium chunks with some overlap, a modest top-k and a score threshold usually beat huge chunks and a long tail of weak matches. For embeddings, start with a strong general model, shorten dimensions to save storage, and consider a domain-tuned model when jargon is the problem. Re-embed everything after you switch.',
  },
  {
    id: 'mlo-optimize-hybrid-metrics', title: 'Hybrid search, relevance metrics and an A/B test', icon: '🔀', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Exact policy ids and paraphrased questions both matter to Contoso. See where keyword and vector search each fail, combine them with hybrid search and the semantic ranker, then prove the improvement with offline metrics and an online A/B test.',
    learn: ['What keyword and vector search each miss', 'Hybrid search with Reciprocal Rank Fusion and the semantic ranker', 'Precision, recall, MRR and NDCG', 'Why an A/B test needs enough traffic and days'],
    topics: ['hybrid-search-for-rag-accuracy', 'rag-relevance-metrics-and-ab-testing'],
    tasks: [
      { text: 'Read the hybrid query body, **optimize-hybrid-query.json**: one request with both a text query and a vector query.', cli: 'cat optimize-hybrid-query.json', check: (s) => viewed(s, 'optimize-hybrid-query.json') },
      { text: 'Run **keyword** search on the paraphrased question. It should miss the best passage.', cli: 'python optimize-hybrid-search.py --mode keyword --query paraphrase', check: (s) => ev(s, 'opt.hybrid', (d) => d.mode === 'keyword' && d.query === 'paraphrase') },
      { text: 'Run **vector** search on the policy id question. The exact id gets diluted.', cli: 'python optimize-hybrid-search.py --mode vector --query code', check: (s) => ev(s, 'opt.hybrid', (d) => d.mode === 'vector' && d.query === 'code') },
      { text: 'Run **hybrid** search with the **semantic ranker** on both questions.', cli: 'python optimize-hybrid-search.py --mode hybrid --semantic', check: (s) => ev(s, 'opt.hybrid', (d) => d.mode === 'hybrid' && d.semantic === true && d.query === 'all') },
      { text: 'Measure the **baseline** retriever with offline metrics.', cli: 'python optimize-relevance-metrics.py --variant baseline', check: (s) => ev(s, 'opt.metrics', (d) => d.variant === 'baseline') },
      { text: 'Measure the **candidate** (hybrid + semantic + new chunking) and compare all four metrics.', cli: 'python optimize-relevance-metrics.py --variant candidate', check: (s) => ev(s, 'opt.metrics', (d) => d.variant === 'candidate') },
      { text: 'Start an A/B test with **10%** of traffic for **1 day**. Is the result trustworthy?', cli: 'python optimize-ab-test.py --traffic 10 --days 1', check: (s) => ev(s, 'opt.abtest', (d) => d.traffic === 10 && d.days === 1 && d.significant === false) },
      { text: 'Let it run for **7 days** and read the result.', cli: 'python optimize-ab-test.py --traffic 10 --days 7', check: (s) => ev(s, 'opt.abtest', (d) => d.days === 7 && d.significant === true) },
    ],
    wrap: 'Keyword search catches exact terms and ids. Vector search catches meaning. Hybrid search runs both and merges the lists with Reciprocal Rank Fusion, and the semantic ranker re-orders the top results by meaning. Prove a change with offline metrics (precision, recall, MRR, NDCG) on a fixed question set, then confirm on real traffic with an A/B test that runs long enough to beat random noise, while watching latency and cost guardrails.',
  },
  {
    id: 'mlo-optimize-finetune-methods', title: 'Run SFT, DPO and reinforcement fine-tuning jobs', icon: '🧬', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Contoso wants the policy assistant to answer in two sentences, cite the policy id and reason through late-notice rules. Look at the three kinds of training data, then submit a supervised, a preference and a reinforcement fine-tuning job in Microsoft Foundry.',
    learn: ['What SFT, DPO and RFT training data looks like', 'Which method fits which problem', 'Hyperparameters and validation loss', 'Why RFT needs a reasoning model and a grader'],
    topics: ['advanced-fine-tuning-methods'],
    tasks: [
      { text: 'Read the **SFT** data, **optimize-sft-train.jsonl**: a prompt and the ideal answer.', cli: 'cat optimize-sft-train.jsonl', check: (s) => viewed(s, 'optimize-sft-train.jsonl') },
      { text: 'Read the **DPO** data, **optimize-dpo-train.jsonl**: a preferred and a non-preferred answer.', cli: 'cat optimize-dpo-train.jsonl', check: (s) => viewed(s, 'optimize-dpo-train.jsonl') },
      { text: 'Submit an **SFT** job with a validation file and 3 epochs.', cli: 'python optimize-finetune.py --method sft --train optimize-sft-train.jsonl --validation optimize-sft-valid.jsonl --epochs 3', check: (s) => ev(s, 'opt.ft', (d) => d.method === 'sft' && d.validation === true && d.epochs === 3 && !d.overfit) },
      { text: 'Submit a **DPO** job so the model prefers the short, cited answer.', cli: 'python optimize-finetune.py --method dpo --train optimize-dpo-train.jsonl', check: (s) => ev(s, 'opt.ft', (d) => d.method === 'dpo') },
      { text: 'Submit a **reinforcement fine-tuning** job. It needs a grader that scores each answer.', cli: 'python optimize-finetune.py --method rft --train optimize-rft-train.jsonl --grader optimize-rft-grader.json', check: (s) => ev(s, 'opt.ft', (d) => d.method === 'rft' && d.grader === true) },
    ],
    wrap: 'SFT teaches a model to copy ideal answers, so use it for tone, format and task patterns. DPO teaches it to prefer one answer over another using pairs, so use it for style and preference. Reinforcement fine-tuning rewards answers with a grader on a reasoning model, so use it where correctness can be checked. Always keep a validation file, and stop before validation loss starts to rise.',
  },
  {
    id: 'mlo-optimize-synthetic-data', title: 'Generate, filter and mix synthetic fine-tuning data', icon: '🧪', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Contoso has only a few real examples. Ask a stronger teacher model to write grounded training data from 50 policy documents, see what goes wrong when you skip filtering, then clean it, blend in real examples and fine-tune on it.',
    learn: ['Grounded synthetic data from a teacher model', 'Deduplication, quality scoring and removing personal data', 'Mixing synthetic and real examples', 'Keeping a real validation set'],
    topics: ['synthetic-data-for-fine-tuning'],
    tasks: [
      { text: 'Generate **600** examples from **50** documents with the **gpt-4.1** teacher and **no filter**. Read the warning.', cli: 'python optimize-synth-data.py --docs 50 --count 600 --teacher gpt-4.1', check: (s) => ev(s, 'opt.synth', (d) => d.count === 600 && d.filtered === false) },
      { text: 'Generate again with **--filter** and mix in **30%** real examples.', cli: 'python optimize-synth-data.py --docs 50 --count 600 --teacher gpt-4.1 --filter --mix-real 30', check: (s) => ev(s, 'opt.synth', (d) => d.filtered === true && d.mixReal === 30 && d.kept < d.count) },
      { text: 'Look at the file you made, **optimize-synth-train.jsonl**.', cli: 'cat optimize-synth-train.jsonl', check: (s) => viewed(s, 'optimize-synth-train.jsonl') },
      { text: 'Fine-tune with SFT on the synthetic set, keeping the **real** validation file.', cli: 'python optimize-finetune.py --method sft --train optimize-synth-train.jsonl --validation optimize-sft-valid.jsonl', check: (s) => ev(s, 'opt.ft', (d) => d.method === 'sft' && d.train === 'optimize-synth-train.jsonl' && d.validation === true) },
    ],
    wrap: 'A stronger teacher model can write training examples from your own documents, which is cheap and fast. The risk is that the student copies the teacher\'s mistakes, so ground each example in a source passage, remove duplicates, score quality, mask personal data and blend in real examples. Keep the validation set real and untouched by the generator.',
  },
  {
    id: 'mlo-optimize-ft-promotion', title: 'Monitor a fine-tuned model and promote it safely', icon: '🚦', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Contoso fine-tuned gpt-4.1-mini for the policy assistant. Compare it with the base model, watch for drift, then move it from dev to staging and into production as a canary, with a rollback ready.',
    learn: ['Comparing a fine-tuned model with the base model', 'Spotting drift in groundedness', 'Promotion gates and a staging step', 'Canary traffic and rollback'],
    topics: ['fine-tuned-model-monitoring-and-promotion'],
    tasks: [
      { text: 'Try to promote straight to staging **before any comparison** exists. The gate should stop you.', cli: 'python optimize-promote.py --to staging', check: (s) => failed(s, 'optimize-promote.py') },
      { text: 'Compare the fine-tuned model with the **base model** and record the result.', cli: 'python optimize-ft-monitor.py --compare-base', check: (s) => ev(s, 'opt.monitor', (d) => d.compare === true) },
      { text: 'Read the last 7 days of groundedness. Is there **drift**?', cli: 'python optimize-ft-monitor.py --days 7', check: (s) => ev(s, 'opt.monitor', (d) => d.days === 7 && d.drift === true) },
      { text: 'Promote the model to **staging**.', cli: 'python optimize-promote.py --to staging', check: (s) => ev(s, 'opt.promote', (d) => d.to === 'staging' && d.ok === true) },
      { text: 'Send **10%** of production traffic to it as a canary.', cli: 'python optimize-promote.py --to prod --traffic 10', check: (s) => ev(s, 'opt.promote', (d) => d.to === 'prod' && d.traffic === 10 && d.canary === true) },
      { text: 'The alert fires. **Roll back**.', cli: 'python optimize-promote.py --rollback', check: (s) => ev(s, 'opt.promote', (d) => d.rollback === true) },
    ],
    wrap: 'A fine-tuned model is a release, so treat it like one. Compare it with the base model on the same test set, deploy to staging first, send a small canary share to production and watch groundedness, latency, tokens and hosting cost. If a score stays under its threshold, roll back and refresh the training data.',
  },
];
