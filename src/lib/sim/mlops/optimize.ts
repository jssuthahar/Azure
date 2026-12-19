/**
 * AI-300 "optimize" Cloud Shell commands (EDUCATION ONLY). Owns only
 * `python optimize-*.py` and `cat optimize-*` for the Contoso policy-assistant
 * RAG app (Azure AI Search + Microsoft Foundry, resource group
 * rg-genaiops-prod). It claims no `az` path, so other areas and exams keep
 * theirs; every other command returns null.
 *
 * What it adds:
 * - optimize-rag-eval.py        chunk size, overlap, top-k and score threshold tuning
 * - optimize-embed-compare.py   embedding model and dimension comparison
 * - optimize-hybrid-search.py   keyword vs vector vs hybrid (RRF) vs semantic ranker
 * - optimize-relevance-metrics.py, optimize-ab-test.py   offline metrics and an online A/B test
 * - optimize-finetune.py        SFT, DPO and RFT job submission with data checks
 * - optimize-synth-data.py      synthetic data from a teacher model, filtering and mixing
 * - optimize-ft-monitor.py, optimize-promote.py   monitor a fine-tuned model and promote it
 *
 * Nothing calls Azure or a model. Results are fixed teaching numbers (not
 * benchmarks) so labs can check what the learner did. Every state change or
 * result emits one `opt.*` event.
 */
import type { World } from '../world';
import { SimError, adm, hex, type AdminOut } from '../admin/kit';

/* ------------------------------------------------------------------ */
/* files                                                               */
/* ------------------------------------------------------------------ */
const FILES: Record<string, string> = {
  'optimize-eval-set.jsonl': `{"id": 1, "question": "How many days do I have to report a travel claim?", "relevant": ["travel-claims.pdf#p3"]}
{"id": 2, "question": "Is a locum doctor covered under policy P-4471?", "relevant": ["policy-P-4471.pdf#p1", "medical-cover.pdf#p7"]}
{"id": 3, "question": "What is the excess if my contractor damages a client's laptop?", "relevant": ["liability-excess.pdf#p2"]}
... 200 questions in total, each with the chunks a person marked as relevant`,
  'optimize-hybrid-query.json': `{
  "search": "policy P-4471 excess for contractor damage",
  "vectorQueries": [
    { "kind": "text", "text": "policy P-4471 excess for contractor damage", "fields": "contentVector", "k": 50 }
  ],
  "queryType": "semantic",
  "semanticConfiguration": "policy-semantic",
  "select": "title, chunk",
  "top": 5
}`,
  'optimize-sft-train.jsonl': `{"messages": [{"role": "system", "content": "You are Contoso's policy assistant. Answer in two sentences and cite the policy id."}, {"role": "user", "content": "Am I covered if a locum covers my shift?"}, {"role": "assistant", "content": "Yes, locum cover is included while the locum is registered. See policy P-4471, section 3."}]}
{"messages": [{"role": "system", "content": "You are Contoso's policy assistant. Answer in two sentences and cite the policy id."}, {"role": "user", "content": "Is flood damage excluded?"}, {"role": "assistant", "content": "Flood damage is covered for buildings but not for garden structures. See policy P-2208, section 5."}]}
... 340 examples in total`,
  'optimize-sft-valid.jsonl': `{"messages": [{"role": "system", "content": "You are Contoso's policy assistant. Answer in two sentences and cite the policy id."}, {"role": "user", "content": "Does the policy cover theft from a car?"}, {"role": "assistant", "content": "Only when the car was locked and nothing was visible. See policy P-1190, section 2."}]}
... 60 examples held back to measure validation loss`,
  'optimize-dpo-train.jsonl': `{"input": {"messages": [{"role": "user", "content": "Can I claim for a delayed flight?"}]}, "preferred_output": [{"role": "assistant", "content": "Yes, if the delay is over 4 hours. Policy T-310, section 2."}], "non_preferred_output": [{"role": "assistant", "content": "Probably, but it depends. Please contact us for details."}]}
... 280 preference pairs in total`,
  'optimize-rft-train.jsonl': `{"messages": [{"role": "user", "content": "A client's claim is P-4471 plus a late notice. What is the final payable amount?"}], "reference_answer": "INR 38,500"}
... 150 reasoning problems with a reference answer`,
  'optimize-rft-grader.json': `{
  "type": "string_check",
  "name": "payable-amount-grader",
  "input": "{{sample.output_text}}",
  "reference": "{{item.reference_answer}}",
  "operation": "eq"
}`,
};

const SCRIPTS: Record<string, string> = {
  'optimize-rag-eval.py': `# optimize-rag-eval.py: score retrieval settings on the 200-question eval set (education only)
import sys

chunk = int(arg("--chunk-size", 2000))
overlap = int(arg("--overlap", 0))
top_k = int(arg("--top-k", 10))
min_score = float(arg("--min-score", 0.0))
strategy = arg("--strategy", "fixed")          # fixed | heading

# re-chunk the policy PDFs, embed them, run the 200 questions, compare with the marked chunks
recall, precision = evaluate(chunk, overlap, top_k, min_score, strategy)
print(f"recall@{top_k}={recall:.2f}  precision@{top_k}={precision:.2f}")`,
  'optimize-embed-compare.py': `# optimize-embed-compare.py: compare embedding models on Contoso policy questions (education only)
import sys

model = arg("--model", "text-embedding-3-small")
dims = arg("--dimensions", None)               # only text-embedding-3-* accept it
print(report(model, dims))`,
  'optimize-hybrid-search.py': `# optimize-hybrid-search.py: keyword vs vector vs hybrid vs semantic ranker (education only)
mode = arg("--mode", "hybrid")                 # keyword | vector | hybrid
semantic = "--semantic" in sys.argv
query = arg("--query", "all")                  # code | paraphrase | all

# keyword: BM25 over the text. vector: nearest neighbours of the query embedding.
# hybrid: both run, then Reciprocal Rank Fusion (RRF) merges the two ranked lists.
# semantic: a reranker re-orders the top results by meaning.
for result in search(mode, semantic, query):
    print(result)`,
  'optimize-relevance-metrics.py': `# optimize-relevance-metrics.py: offline relevance metrics for one variant (education only)
variant = arg("--variant", "baseline")         # baseline | candidate
k = int(arg("--k", 5))

# precision@k = relevant results in the top k / k
# recall@k    = relevant results in the top k / all relevant chunks
# MRR         = average of 1 / rank of the first relevant result
# NDCG@k      = gain of the ranking, discounted by position, divided by the ideal ranking
print(metrics(variant, k))`,
  'optimize-ab-test.py': `# optimize-ab-test.py: online A/B test of the candidate retriever (education only)
traffic = int(arg("--traffic", 10))            # percent of sessions sent to variant B
days = int(arg("--days", 7))

# 8,000 sessions a day. A = current retriever, B = candidate. The signal is the thumbs-up rate.
# A two-proportion z-test says whether the difference is bigger than random noise.
print(ab_test(traffic, days))`,
  'optimize-finetune.py': `# optimize-finetune.py: submit a fine-tuning job in Microsoft Foundry (education only)
method = arg("--method")                       # sft | dpo | rft
train = arg("--train")
validation = arg("--validation", None)
model = arg("--model", default_model(method))
epochs = int(arg("--epochs", 3))               # hyperparameters: epochs, batch size, learning rate multiplier

check_format(method, train)                    # sft: messages | dpo: preferred and non-preferred | rft: grader
job = client.fine_tuning.jobs.create(model=model, training_file=train, validation_file=validation,
                                     method={"type": method}, hyperparameters={"n_epochs": epochs})
print(job.id, job.status)`,
  'optimize-synth-data.py': `# optimize-synth-data.py: make a synthetic fine-tuning set from policy documents (education only)
docs = int(arg("--docs", 50))
count = int(arg("--count", 600))
teacher = arg("--teacher", "gpt-4.1")          # a stronger model writes the examples
mix_real = int(arg("--mix-real", 0))           # percent of real, human-checked examples to blend in

rows = [teacher_generate(doc) for doc in sample(docs)][:count]
if "--filter" in sys.argv:
    rows = drop_duplicates(rows)               # near-identical questions
    rows = [r for r in rows if quality(r) >= 4]  # a judge model scores each example
    rows = [mask_pii(r) for r in rows]         # no real names, emails or policy holders
write("optimize-synth-train.jsonl", blend(rows, mix_real))`,
  'optimize-ft-monitor.py': `# optimize-ft-monitor.py: watch a fine-tuned deployment, optionally against the base model (education only)
days = int(arg("--days", 7))
compare = "--compare-base" in sys.argv

# groundedness and format accuracy come from continuous evaluation of sampled production traffic;
# latency and tokens come from Foundry monitoring; alert when a score stays under its threshold
print(monitor(days, compare))`,
  'optimize-promote.py': `# optimize-promote.py: move a fine-tuned model from dev to staging to production (education only)
target = arg("--to")                           # staging | prod
traffic = int(arg("--traffic", 100))           # percent of production traffic for a canary

# gates: a recorded comparison with the base model, then staging before prod
promote(target, traffic, rollback="--rollback" in sys.argv)`,
};

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */
interface Opt { synth?: { count: number; kept: number; filtered: boolean; mixReal: number; teacher: string; docs: number }; jobs: { id: string; method: string; model: string; out: string; train: string }[]; compared: boolean; stage: 'dev' | 'staging' | 'prod'; traffic: number }
const store = (w: World): Opt => { const a = adm(w); a.opt ??= { jobs: [], compared: false, stage: 'dev', traffic: 0 } as Opt; return a.opt; };
const flag = (argv: string[], name: string) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const num = (argv: string[], name: string, dflt: number, lo: number, hi: number, what: string): number => {
  const raw = flag(argv, name);
  if (raw === undefined) return dflt;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < lo || n > hi) throw new SimError(`ValueError: ${name} must be a number from ${lo} to ${hi} (${what}). Got '${raw}'.`, 'Python');
  return n;
};
const pct = (x: number) => x.toFixed(2);
const clamp = (x: number) => Math.max(0.05, Math.min(0.97, x));

/* ------------------------------------------------------------------ */
/* lesson 1: chunking, thresholds, top-k                               */
/* ------------------------------------------------------------------ */
function ragScore(chunk: number, overlap: number, k: number, minScore: number, strategy: string) {
  let r = chunk <= 256 ? 0.70 : chunk <= 1024 ? 0.80 : 0.66;
  let p = chunk <= 256 ? 0.60 : chunk <= 1024 ? 0.64 : 0.38;
  const ratio = overlap / chunk;
  if (ratio === 0) r -= 0.06;
  else if (ratio <= 0.25) r += 0.04;
  else { r += 0.02; p -= 0.03; }
  if (k < 3) r -= 0.10;
  else if (k >= 7 && k <= 10) { r += 0.03; p -= 0.08; }
  else if (k > 10) { r += 0.04; p -= 0.18; }
  if (minScore === 0) p -= 0.05;
  else if (minScore <= 0.6) p += 0.06;
  else { r -= 0.12; p += 0.08; }
  if (strategy === 'heading') { r += 0.03; p += 0.03; }
  return { recall: clamp(r), precision: clamp(p) };
}
const ragRun = (argv: string[], w: World): string => {
  const chunk = num(argv, '--chunk-size', 2000, 100, 8000, 'chunk size in tokens');
  const overlap = num(argv, '--overlap', 0, 0, chunk - 1, 'overlap in tokens, smaller than the chunk');
  const k = num(argv, '--top-k', 10, 1, 50, 'chunks sent to the model');
  const minScore = num(argv, '--min-score', 0, 0, 1, 'minimum similarity score');
  const strategy = (flag(argv, '--strategy') ?? 'fixed').toLowerCase();
  if (!['fixed', 'heading'].includes(strategy)) throw new SimError(`ValueError: unknown strategy '${strategy}'. Use fixed or heading.`, 'Python');
  const { recall, precision } = ragScore(chunk, overlap, k, minScore, strategy);
  const prompt = Math.round(chunk * k * (minScore > 0 ? 0.6 : 1));
  const tuned = recall >= 0.82 && precision >= 0.62;
  w.emit('opt.rag', { chunk, overlap, topK: k, minScore, strategy, recall, precision, tuned });
  const lines = [
    `Eval set: optimize-eval-set.jsonl (200 questions) · index idx-policy · strategy ${strategy}`,
    `chunk ${chunk} tokens · overlap ${overlap} (${Math.round((overlap / chunk) * 100)}%) · top-k ${k} · min score ${minScore || 'none'}`,
    `recall@${k}    ${pct(recall)}   (did the right chunk reach the model?)`,
    `precision@${k} ${pct(precision)}   (how much of what we sent was useful?)`,
    `prompt size  ~${prompt.toLocaleString('en-US')} context tokens per question`,
  ];
  if (chunk > 1024) lines.push('⚠️ Chunks this large mix several topics into one vector, so the right passage ranks lower.');
  if (chunk <= 256) lines.push('⚠️ Chunks this small cut the answer in half. Raise the chunk size or add overlap.');
  if (overlap === 0) lines.push('⚠️ No overlap: a sentence that crosses a chunk boundary is lost from both chunks.');
  else if (overlap / chunk > 0.25) lines.push('⚠️ More than 25% overlap stores near-duplicate chunks and wastes prompt space.');
  if (minScore === 0) lines.push('⚠️ No score threshold: weak matches always fill the prompt.');
  else if (minScore > 0.6) lines.push('⚠️ A threshold this high starts dropping chunks you need. Check recall before raising it further.');
  if (k > 7) lines.push('⚠️ A high top-k adds noise and cost. Raise it only if recall is still low.');
  lines.push(tuned ? '✅ Good trade-off: recall and precision both clear the team target (0.82 and 0.62).' : 'Target is recall 0.82 and precision 0.62. Adjust one setting at a time and run again.');
  return lines.join('\n');
};

/* ------------------------------------------------------------------ */
/* lesson 2: embeddings                                                */
/* ------------------------------------------------------------------ */
const EMBED: Record<string, { dims: number; recall: Record<number, number>; cost: string; flexible: boolean; note: string }> = {
  'text-embedding-ada-002': { dims: 1536, recall: { 1536: 0.71 }, cost: '5.0x', flexible: false, note: 'Older general model. Fixed 1536 dimensions.' },
  'text-embedding-3-small': { dims: 1536, recall: { 1536: 0.78, 512: 0.75, 256: 0.72 }, cost: '1.0x', flexible: true, note: 'Cheap and fast. Good first choice.' },
  'text-embedding-3-large': { dims: 3072, recall: { 3072: 0.86, 1024: 0.84, 512: 0.82, 256: 0.79 }, cost: '6.5x', flexible: true, note: 'Best general quality. Can be shortened with the dimensions setting.' },
  'contoso-policy-embed': { dims: 1024, recall: { 1024: 0.91 }, cost: 'own endpoint', flexible: false, note: 'An open embedding model fine-tuned on Contoso policy pairs, hosted on a managed online endpoint.' },
};
const embedRun = (argv: string[], w: World): string => {
  const model = (flag(argv, '--model') ?? 'text-embedding-3-small').toLowerCase();
  const m = EMBED[model];
  if (!m) throw new SimError(`ValueError: unknown model '${model}'. Models: ${Object.keys(EMBED).join(', ')}`, 'Python');
  const rawDims = flag(argv, '--dimensions');
  let dims = m.dims;
  if (rawDims !== undefined) {
    if (!m.flexible) throw new SimError(`ValueError: ${model} does not accept a dimensions setting. Only the text-embedding-3 models do.`, 'Python');
    dims = Number(rawDims);
    if (!m.recall[dims]) throw new SimError(`ValueError: this lab tests ${Object.keys(m.recall).join(', ')} dimensions for ${model}. Got '${rawDims}'.`, 'Python');
  }
  const recall = m.recall[dims];
  const gb = (dims * 4 * 2_000_000) / 1e9;
  w.emit('opt.embed', { model, dims, recall, tuned: model === 'contoso-policy-embed', shortened: dims < m.dims });
  const lines = [
    `Model ${model} · ${dims} dimensions · 200 policy questions, 2 million chunks`,
    `recall@5 on Contoso policy questions   ${pct(recall)}`,
    `vector storage for the index           ~${gb.toFixed(1)} GB`,
    `relative embedding cost (small = 1)    ${m.cost}`,
    m.note,
  ];
  if (dims < m.dims) lines.push(`Shortened from ${m.dims} to ${dims} dimensions: the index is smaller and queries are faster, and recall drops only a little.`);
  if (model === 'contoso-policy-embed') lines.push('✅ Domain tuning helped most on jargon such as "locum", "excess" and "indemnity". Re-embed every chunk after you switch models, and use the same model for queries.');
  return lines.join('\n');
};

/* ------------------------------------------------------------------ */
/* lesson 3: hybrid search                                             */
/* ------------------------------------------------------------------ */
type Hit = [string, string];
const HITS: Record<string, Record<string, Hit[]>> = {
  code: {
    keyword: [['1', 'policy-P-4471.pdf#p1  (exact match on "P-4471")'], ['2', 'liability-excess.pdf#p2'], ['3', 'medical-cover.pdf#p7']],
    vector: [['1', 'general-exclusions.pdf#p4'], ['2', 'liability-excess.pdf#p2'], ['6', 'policy-P-4471.pdf#p1  (the exact policy id is diluted in the vector)']],
    hybrid: [['1', 'policy-P-4471.pdf#p1  (keyword rank 1, vector rank 6, merged by RRF)'], ['2', 'liability-excess.pdf#p2'], ['3', 'medical-cover.pdf#p7']],
  },
  paraphrase: {
    keyword: [['1', 'claims-process.pdf#p2'], ['2', 'glossary.pdf#p9'], ['—', 'medical-cover.pdf#p7 was not found (no shared words with the question)']],
    vector: [['1', 'medical-cover.pdf#p7  (a stand-in doctor is close in meaning to "locum")'], ['2', 'policy-P-4471.pdf#p1'], ['3', 'liability-excess.pdf#p2']],
    hybrid: [['1', 'medical-cover.pdf#p7  (vector rank 1)'], ['2', 'policy-P-4471.pdf#p1'], ['3', 'claims-process.pdf#p2  (keyword rank 1)']],
  },
};
const RECALL: Record<string, number> = { keyword: 0.64, vector: 0.72, hybrid: 0.83, 'hybrid+semantic': 0.90 };
const hybridRun = (argv: string[], w: World): string => {
  const mode = (flag(argv, '--mode') ?? 'hybrid').toLowerCase();
  if (!['keyword', 'vector', 'hybrid'].includes(mode)) throw new SimError(`ValueError: unknown mode '${mode}'. Use keyword, vector or hybrid.`, 'Python');
  const q = (flag(argv, '--query') ?? 'all').toLowerCase();
  if (!['code', 'paraphrase', 'all'].includes(q)) throw new SimError(`ValueError: unknown query '${q}'. Use code, paraphrase or all.`, 'Python');
  const semantic = argv.includes('--semantic');
  const label = semantic ? `${mode}+semantic` : mode;
  const recall = semantic && mode === 'hybrid' ? RECALL['hybrid+semantic'] : semantic ? RECALL[mode] + 0.04 : RECALL[mode];
  const lines = [`Index idx-policy · mode ${label}`];
  for (const name of q === 'all' ? ['code', 'paraphrase'] : [q]) {
    lines.push('', name === 'code' ? 'Query "policy P-4471 excess for contractor damage"' : 'Query "can my stand-in doctor be covered while I am away?"');
    for (const [rank, text] of HITS[name][mode]) lines.push(`  ${rank.padEnd(2)} ${text}`);
    if (semantic) lines.push('  semantic ranker re-ordered the top 50 by meaning; the best passage now sits at rank 1.');
  }
  lines.push('', `recall@5 on the 200-question set: ${pct(recall)}`);
  if (mode === 'hybrid') lines.push('Both lists were merged with Reciprocal Rank Fusion (RRF): a document ranked well by either list rises.');
  if (mode === 'keyword') lines.push('⚠️ Keyword search misses a question that uses different words from the document.');
  if (mode === 'vector') lines.push('⚠️ Vector search can bury exact identifiers such as a policy id.');
  w.emit('opt.hybrid', { mode, semantic, query: q, recall });
  return lines.join('\n');
};

/* ------------------------------------------------------------------ */
/* lesson 4: metrics and A/B                                           */
/* ------------------------------------------------------------------ */
const METRICS: Record<string, { p: number; r: number; mrr: number; ndcg: number }> = {
  baseline: { p: 0.52, r: 0.66, mrr: 0.58, ndcg: 0.61 },
  candidate: { p: 0.66, r: 0.83, mrr: 0.74, ndcg: 0.78 },
};
const metricsRun = (argv: string[], w: World): string => {
  const variant = (flag(argv, '--variant') ?? 'baseline').toLowerCase();
  const m = METRICS[variant];
  if (!m) throw new SimError(`ValueError: unknown variant '${variant}'. Use baseline or candidate.`, 'Python');
  const k = num(argv, '--k', 5, 1, 10, 'rank cut-off');
  const p = clamp(m.p * (k < 5 ? 1 + 0.08 * (5 - k) : k > 5 ? 1 - 0.04 * (k - 5) : 1));
  const r = Math.min(0.97, m.r * (k < 5 ? 1 - 0.07 * (5 - k) : k > 5 ? 1 + 0.02 * (k - 5) : 1));
  w.emit('opt.metrics', { variant, k });
  const desc = variant === 'baseline' ? 'current retriever (vector only, 2000-token chunks)' : 'candidate (hybrid + semantic ranker, 512-token chunks)';
  return [
    `Variant ${variant}: ${desc} · 200 questions · k = ${k}`,
    `precision@${k}  ${pct(p)}   share of the top ${k} that was relevant`,
    `recall@${k}     ${pct(r)}   share of all relevant chunks that made the top ${k}`,
    `MRR           ${pct(m.mrr)}   how high the first relevant result sits on average`,
    `NDCG@${k}       ${pct(m.ndcg)}   quality of the whole order, high ranks count more`,
    variant === 'baseline' ? 'Run the candidate next and compare. Offline numbers say "promising", not "proven".' : '✅ Better on all four. Next, check it on real traffic with an A/B test.',
  ].join('\n');
};
const abRun = (argv: string[], w: World): string => {
  const traffic = num(argv, '--traffic', 10, 1, 50, 'percent of sessions for the candidate');
  const days = num(argv, '--days', 7, 1, 30, 'days to run');
  const nB = Math.round(8000 * (traffic / 100) * days);
  const nA = Math.round(8000 * ((100 - traffic) / 100) * days);
  const pA = 0.61, pB = 0.64;
  const se = Math.sqrt((pA * (1 - pA)) / nA + (pB * (1 - pB)) / nB);
  const z = (pB - pA) / se;
  const sig = Math.abs(z) > 1.96;
  w.emit('opt.abtest', { traffic, days, nA, nB, z, significant: sig });
  const lines = [
    `A/B test · A = current retriever (${100 - traffic}% of sessions) · B = candidate (${traffic}%) · ${days} day${days === 1 ? '' : 's'}`,
    `sessions       A ${nA.toLocaleString('en-US')} · B ${nB.toLocaleString('en-US')}`,
    `thumbs-up rate A ${Math.round(pA * 100)}% · B ${Math.round(pB * 100)}%   (z = ${z.toFixed(2)})`,
    'guardrails     p95 latency A 2.4 s · B 2.8 s (limit +25%)  ✅    tokens per answer A 2,300 · B 1,500  ✅',
  ];
  lines.push(sig ? '✅ The difference is larger than random noise. Ramp B to 100% in steps while you watch the guardrails.' : '⚠️ Not enough sessions to tell B from noise. Keep the test running (more days or more traffic) before you decide.');
  return lines.join('\n');
};

/* ------------------------------------------------------------------ */
/* lesson 5: fine-tuning                                               */
/* ------------------------------------------------------------------ */
const DEFAULT_MODEL: Record<string, string> = { sft: 'gpt-4.1-mini-2025-04-14', dpo: 'gpt-4.1-mini-2025-04-14', rft: 'o4-mini' };
const FORMAT: Record<string, string> = { sft: 'messages (system, user, assistant)', dpo: 'input, preferred_output and non_preferred_output', rft: 'messages and a reference_answer, plus a grader' };
const TRAIN_FILES: Record<string, string[]> = { sft: ['optimize-sft-train.jsonl', 'optimize-synth-train.jsonl'], dpo: ['optimize-dpo-train.jsonl'], rft: ['optimize-rft-train.jsonl'] };
const ftRun = (argv: string[], w: World): string => {
  const method = (flag(argv, '--method') ?? '').toLowerCase();
  if (!['sft', 'dpo', 'rft'].includes(method)) throw new SimError('usage: python optimize-finetune.py --method sft|dpo|rft --train <file> [--validation <file>] [--model <base>] [--epochs N] [--batch-size N] [--lr-multiplier X] [--grader <file>]', 'Python');
  const train = flag(argv, '--train');
  if (!train) throw new SimError(`ValueError: --train is required. ${method.toUpperCase()} data needs ${FORMAT[method]}.`, 'Python');
  const s = store(w);
  const known = TRAIN_FILES[method];
  const wrongMethod = Object.entries(TRAIN_FILES).find(([m, fs]) => m !== method && fs.includes(train));
  if (wrongMethod && !(method === 'sft' && train === 'optimize-synth-train.jsonl')) throw new SimError(`ValueError: ${train} is ${wrongMethod[0].toUpperCase()} data (${FORMAT[wrongMethod[0]]}). A ${method.toUpperCase()} job needs ${FORMAT[method]}.`, 'Python');
  if (!known.includes(train)) throw new SimError(`FileNotFoundError: '${train}'. Training files for ${method.toUpperCase()}: ${known.join(', ')}`, 'Python');
  if (train === 'optimize-synth-train.jsonl' && !s.synth) throw new SimError(`FileNotFoundError: 'optimize-synth-train.jsonl' does not exist yet. Generate it first with python optimize-synth-data.py.`, 'Python');
  const model = flag(argv, '--model') ?? DEFAULT_MODEL[method];
  if (method === 'rft' && !/^o\d/.test(model)) throw new SimError(`ValueError: reinforcement fine-tuning needs a reasoning model such as o4-mini. Got '${model}'.`, 'Python');
  if (method !== 'rft' && /^o\d/.test(model)) throw new SimError(`ValueError: ${method.toUpperCase()} in this lab uses a chat model such as gpt-4.1-mini. Got '${model}'.`, 'Python');
  if (method === 'rft' && flag(argv, '--grader') !== 'optimize-rft-grader.json') throw new SimError(`ValueError: reinforcement fine-tuning scores each answer with a grader. Pass --grader optimize-rft-grader.json.`, 'Python');
  const validation = flag(argv, '--validation');
  if (validation && validation !== 'optimize-sft-valid.jsonl') throw new SimError(`FileNotFoundError: '${validation}'. Validation file here: optimize-sft-valid.jsonl`, 'Python');
  const epochs = num(argv, '--epochs', 3, 1, 10, 'training passes over the data');
  const batch = num(argv, '--batch-size', 8, 1, 256, 'examples per step');
  const lr = num(argv, '--lr-multiplier', 1, 0.01, 10, 'learning rate multiplier');
  const rows = train === 'optimize-synth-train.jsonl' ? s.synth!.kept : method === 'sft' ? 340 : method === 'dpo' ? 280 : 150;
  const overfit = epochs > 5 || lr > 2;
  const id = `ftjob-${hex(8)}`;
  const out = `${model}.ft-${hex(6)}`;
  s.jobs.push({ id, method, model, out, train });
  w.emit('opt.ft', { method, model, train, epochs, batch, lr, rows, overfit, validation: !!validation, grader: method === 'rft' });
  const lines = [
    `Submitted ${method.toUpperCase()} job ${id} on ${model}`,
    `training file ${train} (${rows} examples, format ok: ${FORMAT[method]})`,
    validation ? `validation file ${validation} (60 examples)` : '⚠️ No validation file: you will not see validation loss, so overfitting is hard to spot.',
    `hyperparameters: epochs ${epochs} · batch size ${batch} · learning rate multiplier ${lr}`,
    '',
    `status succeeded · trained tokens ${(rows * epochs * 420).toLocaleString('en-US')} · checkpoints saved for the last 3 epochs`,
  ];
  if (method === 'sft') lines.push(`training loss 1.42 → ${overfit ? '0.06' : '0.38'} · validation loss ${validation ? (overfit ? '0.34 and rising since epoch 4' : '0.41') : 'n/a'}`);
  if (method === 'dpo') lines.push('preference accuracy on held-out pairs 0.88 · the model now prefers short answers that cite the policy id');
  if (method === 'rft') lines.push('mean grader score 0.46 → 0.71 · the reasoning model learned to check the late-notice rule before it answers');
  if (overfit) lines.push('⚠️ Many epochs or a high learning rate on a small set: the model starts to memorise. Keep the checkpoint from before validation loss rises.');
  lines.push(`fine-tuned model: ${out}`, 'Deploy it before you use it. A fine-tuned deployment has an hourly hosting charge.');
  return lines.join('\n');
};

/* ------------------------------------------------------------------ */
/* lesson 6: synthetic data                                            */
/* ------------------------------------------------------------------ */
const TEACHERS = ['gpt-4.1', 'gpt-4o', 'gpt-4.1-mini'];
const synthRun = (argv: string[], w: World): string => {
  const docs = num(argv, '--docs', 50, 1, 500, 'source documents');
  const count = num(argv, '--count', 600, 10, 5000, 'examples to generate');
  const teacher = (flag(argv, '--teacher') ?? 'gpt-4.1').toLowerCase();
  if (!TEACHERS.includes(teacher)) throw new SimError(`ValueError: unknown teacher '${teacher}'. Teachers: ${TEACHERS.join(', ')}`, 'Python');
  const mixReal = num(argv, '--mix-real', 0, 0, 80, 'percent of real examples');
  const filtered = argv.includes('--filter');
  const dup = Math.round(count * 0.12), low = Math.round(count * 0.11), pii = Math.round(count * 0.05);
  const kept = filtered ? count - dup - low - pii : count;
  const s = store(w);
  s.synth = { count, kept, filtered, mixReal, teacher, docs };
  w.emit('opt.synth', { docs, count, kept, filtered, mixReal, teacher });
  const lines = [
    `Teacher ${teacher} wrote ${count} question and answer pairs from ${docs} policy documents (grounded: every answer cites a passage).`,
  ];
  if (filtered) {
    lines.push(`filter: ${dup} near-duplicate questions removed · ${low} scored below 4 of 5 by the judge model · ${pii} had personal data masked or dropped`, `kept ${kept} of ${count} examples`);
  } else {
    lines.push(`⚠️ No filtering. A spot check would find about ${dup} near-duplicates, ${low} weak answers and ${pii} with personal data. The student model copies every mistake the teacher made.`);
  }
  const total = mixReal ? Math.round(kept / (1 - mixReal / 100)) : kept;
  lines.push(mixReal ? `mixed in ${total - kept} real, human-checked examples (${mixReal}% of the final set)` : 'No real examples mixed in. A set that is 100% synthetic can drift away from how real users write.', `wrote optimize-synth-train.jsonl (${total} examples) in the chat-message format for SFT`);
  if (filtered && mixReal >= 20) lines.push('✅ A good recipe: grounded generation, filtering, and a share of real examples. Keep a separate real validation set that no generated example touches.');
  return lines.join('\n');
};

/* ------------------------------------------------------------------ */
/* lesson 7: monitor and promote                                       */
/* ------------------------------------------------------------------ */
const SCORES = [4.5, 4.4, 4.3, 4.1, 3.9, 3.8, 3.7];
const monitorRun = (argv: string[], w: World): string => {
  const days = num(argv, '--days', 7, 1, 7, 'days of history');
  const compare = argv.includes('--compare-base');
  const s = store(w);
  const shown = SCORES.slice(-days);
  const drift = shown.length >= 3 && shown.slice(-3).every((x) => x < 4.0);
  if (compare) s.compared = true;
  w.emit('opt.monitor', { days, compare, drift });
  const lines = [`Deployment contoso-policy-ft-v3 (fine-tuned gpt-4.1-mini) · last ${days} day${days === 1 ? '' : 's'}`];
  if (compare) {
    lines.push('Metric                    base + long prompt     fine-tuned v3', 'groundedness (1 to 5)       4.1                    4.5', 'policy format accuracy      71%                    94%', 'median latency             1.9 s                  1.2 s', 'tokens per request         2,400                  900', 'recorded the comparison with the base model');
  }
  lines.push(`daily groundedness: ${shown.join('  ')}   (alert below 4.0)`);
  if (drift) lines.push('🔔 DRIFT: groundedness has been under 4.0 for 3 days. The policy documents changed 12 days ago, so the model answers from old rules. Refresh the training data, fine-tune again and compare before you promote.');
  else lines.push('✅ No drift in this window.');
  lines.push('Cost: hourly hosting for the deployment + per-token charges. An idle fine-tuned deployment still costs money, so delete the ones you no longer need.');
  return lines.join('\n');
};
const promoteRun = (argv: string[], w: World): string => {
  const s = store(w);
  if (argv.includes('--rollback')) {
    const prev = s.stage === 'prod' ? 'staging' : 'dev';
    w.emit('opt.promote', { rollback: true, to: prev, ok: true });
    s.stage = prev as Opt['stage'];
    s.traffic = 0;
    return `Rolled back: production traffic is back on the previous model. contoso-policy-ft-v3 stays in ${prev}.`;
  }
  const to = (flag(argv, '--to') ?? '').toLowerCase();
  if (!['staging', 'prod'].includes(to)) throw new SimError('usage: python optimize-promote.py --to staging|prod [--traffic N]   or   --rollback', 'Python');
  const traffic = num(argv, '--traffic', 100, 1, 100, 'percent of production traffic');
  if (!s.compared) throw new SimError(`GateError: no comparison with the base model is recorded for contoso-policy-ft-v3. Run python optimize-ft-monitor.py --compare-base first.`, 'Python');
  if (to === 'prod' && s.stage === 'dev') throw new SimError(`GateError: contoso-policy-ft-v3 has not been through staging. Promote it to staging first.`, 'Python');
  if (to === 'staging' && s.stage === 'prod') throw new SimError(`GateError: the model is already in production.`, 'Python');
  s.stage = to as Opt['stage'];
  s.traffic = to === 'prod' ? traffic : 0;
  w.emit('opt.promote', { to, traffic: s.traffic, ok: true, canary: to === 'prod' && traffic < 100 });
  return to === 'staging'
    ? 'contoso-policy-ft-v3 deployed to staging (Standard deployment, evaluation gate passed). Run the staging test set and watch the monitor.'
    : `contoso-policy-ft-v3 now serves ${traffic}% of production traffic${traffic < 100 ? ' as a canary. Watch groundedness, latency and cost, then raise the share.' : '. The previous model stays deployed for a quick rollback.'}`;
};

/* ------------------------------------------------------------------ */
/* shell                                                               */
/* ------------------------------------------------------------------ */
const RUN: Record<string, (argv: string[], w: World) => string> = {
  'optimize-rag-eval.py': ragRun,
  'optimize-embed-compare.py': embedRun,
  'optimize-hybrid-search.py': hybridRun,
  'optimize-relevance-metrics.py': metricsRun,
  'optimize-ab-test.py': abRun,
  'optimize-finetune.py': ftRun,
  'optimize-synth-data.py': synthRun,
  'optimize-ft-monitor.py': monitorRun,
  'optimize-promote.py': promoteRun,
};

export function az(_tokens: string[], _w: World): AdminOut | null { return null; }

export function shell(tokens: string[], w: World): AdminOut | null {
  const c = tokens[0]?.toLowerCase();
  const rest = tokens.slice(1);
  if (c === 'cat' && rest[0]?.startsWith('optimize-')) {
    const f = rest[0];
    if (f === 'optimize-synth-train.jsonl') {
      const s = store(w).synth;
      if (!s) return { error: `cat: ${f}: No such file or directory` };
      w.emit('py.view', { file: f });
      return { out: `{"messages": [{"role": "user", "content": "Does my policy cover a locum doctor?"}, {"role": "assistant", "content": "Yes, while the locum is registered. See policy P-4471, section 3."}]}\n{"messages": [{"role": "user", "content": "How long do I have to report a travel claim?"}, {"role": "assistant", "content": "Report it within 30 days. See policy T-310, section 4."}]}\n... ${s.kept} examples (teacher ${s.teacher}, ${s.filtered ? 'filtered' : 'not filtered'}${s.mixReal ? `, ${s.mixReal}% real` : ''})` };
    }
    if (SCRIPTS[f] || FILES[f]) { w.emit('py.view', { file: f }); return { out: SCRIPTS[f] ?? FILES[f] }; }
    return null;
  }
  if ((c === 'python' || c === 'python3') && rest[0] && RUN[rest[0]]) {
    const file = rest[0];
    const argv = rest.slice(1);
    const emit = (ok: boolean, extra: Record<string, any> = {}) => w.emit('py.run', { file, ok, args: argv, ...extra });
    try {
      const out = RUN[file](argv, w);
      emit(true);
      return { out };
    } catch (e) {
      if (e instanceof SimError) {
        emit(false, { error: e.message.split('\n')[0] });
        return { error: `Traceback (most recent call last):\n  File "/home/learner/${file}", line 14, in <module>\n${e.message}` };
      }
      throw e;
    }
  }
  return null;
}

export const COMPLETIONS: string[] = [
  ...Object.keys(SCRIPTS).map((s) => `python ${s}`),
  ...Object.keys(SCRIPTS).map((s) => `cat ${s}`),
  ...Object.keys(FILES).map((s) => `cat ${s}`),
  'cat optimize-synth-train.jsonl',
];
