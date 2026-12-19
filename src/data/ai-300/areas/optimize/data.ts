/**
 * AI-300 optimize area: problem cards, exam-format items, games, comparisons and
 * service cards. Every item is ORIGINAL, written from the official skills
 * outline; none are real or recalled exam questions. Numbers are teaching
 * examples, and prices are described, not quoted.
 */
import type { ProblemSolution } from '../../../az-900/problem-solution';
import type { FormatItem } from '../../../az-900/exam-items';
import type { SortSet, Riddle } from '../../../az-900/games';
import type { Comparison } from '../../../az-900/compare';
import type { Service } from '../../../az-900/services';

const ps = (problem: string, solution: string, tool: string, pairs: [string, string, string][]): ProblemSolution => ({ problem, solution, tool, pairs: pairs.map(([icon, pain, fix]) => ({ icon, pain, fix })) });

export const PROBLEMS: Record<string, ProblemSolution> = {
  'rag-chunking-thresholds-and-retrieval-tuning': ps('The policy assistant often answers from the wrong page, and the prompt is full of loosely related text.', 'Re-chunk into smaller pieces with overlap, send fewer chunks, and drop weak matches with a score threshold. Score every change on a fixed eval set.', 'Chunk size, overlap, top-k and score threshold', [['📄', 'Giant chunks blur several topics together', 'Chunks of a few hundred tokens with some overlap'], ['📚', 'Twenty chunks go to the model every time', 'A smaller top-k and a minimum score'], ['🎛️', 'Settings changed by feel', 'One change at a time, scored on the same questions']]),
  'embedding-model-selection-and-tuning': ps('Search misses questions that use the company\'s own jargon, and the vector index keeps growing.', 'Compare embedding models on your own questions, shorten vectors where the loss is small, and tune a domain model when jargon is the gap.', 'Embedding models and dimensions', [['🧠', 'A general model doesn\'t know "locum" or "excess"', 'A larger or domain-tuned embedding model'], ['💾', 'Huge vectors fill the index', 'Shorter vectors from a text-embedding-3 model'], ['🔁', 'Chunks and queries embedded by different models', 'One model and size for both, and re-embed after a switch']]),
  'hybrid-search-for-rag-accuracy': ps('Searching for "policy P-4471" works, but a paraphrased question finds nothing. Fixing one breaks the other.', 'Run keyword and vector search in one hybrid request, merge with Reciprocal Rank Fusion, and re-rank the top results with the semantic ranker.', 'Hybrid search and the semantic ranker', [['🔤', 'Keyword search misses paraphrases', 'A vector query beside the text query'], ['🧭', 'Vector search buries exact ids', 'A keyword query beside the vector query'], ['🏅', 'The best passage sits at rank 4', 'The semantic ranker re-orders the top results']]),
  'rag-relevance-metrics-and-ab-testing': ps('The team says the new retriever "feels better", but nobody can show it, and a one-day test of a few users settled nothing.', 'Score both versions offline with precision, recall, MRR and NDCG, then run an A/B test long enough to beat random noise, with latency and cost guardrails.', 'Relevance metrics and A/B tests', [['📏', 'No number for "better"', 'Precision@k, recall@k, MRR and NDCG on a fixed question set'], ['🎲', 'A tiny test declared a winner', 'Enough traffic and days for a significant result'], ['⏱️', 'Better answers but slower and dearer', 'Guardrail metrics for latency and tokens']]),
  'advanced-fine-tuning-methods': ps('The model is accurate but answers in the wrong shape, or it reasons badly on late-notice rules, even with a good prompt.', 'Choose the method that matches the gap: SFT for format and tone, DPO for preferences, reinforcement fine-tuning when a grader can score the answer.', 'SFT, DPO and reinforcement fine-tuning in Foundry', [['✍️', 'Answers don\'t follow the house format', 'SFT on prompt and ideal-answer pairs'], ['⚖️', 'Two answers are right, one is clearly better', 'DPO on preferred and non-preferred pairs'], ['🏆', 'Correctness can be checked automatically', 'Reinforcement fine-tuning with a grader on a reasoning model']]),
  'synthetic-data-for-fine-tuning': ps('Only 40 real examples exist, and the first model trained on raw teacher output repeated wrong answers and a customer email address.', 'Let a stronger teacher write grounded examples from your documents, then filter, mask personal data, mix in real examples and validate only on real ones.', 'Synthetic data generation and filtering', [['🧑‍🏫', 'Too few labelled examples', 'A teacher model writes grounded examples'], ['🧹', 'Duplicates, weak answers and personal data', 'Dedupe, judge-score and mask before training'], ['🧪', 'Validation on generated data hides problems', 'A real, untouched validation set']]),
  'fine-tuned-model-monitoring-and-promotion': ps('A fine-tuned model went straight to production, quality slowly dropped after a policy update, and nobody noticed for two weeks.', 'Compare it with the base model, deploy to staging, send a canary share of traffic, monitor quality, latency and cost, and keep a rollback ready.', 'Fine-tuned model deployment, monitoring and promotion', [['🚧', 'No evidence the model beats the base', 'A comparison gate on the same test set'], ['📉', 'Quality drifts after the data changes', 'Continuous evaluation with an alert threshold'], ['💸', 'Idle deployments keep costing money', 'Review hosting cost and delete what you don\'t use']]),
};

export const ITEMS: FormatItem[] = [
  { kind: 'yesno', id: 'mlo-opt-yn-chunking', domain: 5, objective: '5.1.1', statements: [
    { text: 'Very large chunks can lower retrieval accuracy because one vector must represent several topics.', answer: true },
    { text: 'Adding a minimum similarity score threshold removes the need to measure precision.', answer: false },
    { text: 'Overlap between neighbouring chunks helps when an answer crosses a chunk boundary.', answer: true },
  ], explanation: 'A big chunk blurs several ideas into one vector. **Overlap** protects text that crosses a boundary. A **threshold** changes what is returned, so you still need to measure precision and recall on an eval set.' },
  { kind: 'order', id: 'mlo-opt-order-tune', domain: 5, objective: '5.1.1', question: 'A RAG application retrieves weak passages. Which four actions should you perform, in order, to tune retrieval?', actions: ['Build a question set with the relevant chunks marked', 'Score the current settings to get a baseline', 'Change one retrieval setting and score again', 'Keep the change only if recall and precision improve', 'Change chunk size, top-k and threshold together'], answer: [0, 1, 2, 3], explanation: 'Start with a fixed **eval set**, take a **baseline**, change **one** setting at a time and keep only what improves the scores. Changing three settings together hides which one helped.' },
  { kind: 'dropdown', id: 'mlo-opt-dd-embeddings', domain: 5, objective: '5.1.2', question: 'Complete the statements about embedding models in a RAG solution.', parts: [
    'To reduce vector storage with a small loss of accuracy, use a ',
    { options: ['text-embedding-3 model with a smaller dimensions value', 'second index with the same vectors', 'lower top-k value', 'larger chunk size'], answer: 0 },
    '. After you switch to a different embedding model, you must ',
    { options: ['re-embed the chunks and use the same model for queries', 'change only the query embedding', 'keep the old vectors and add new ones', 'raise the score threshold'], answer: 0 },
    '.',
  ], explanation: 'The **text-embedding-3** models can return shorter vectors. Vectors from different models aren\'t comparable, so chunks and queries must use the **same** model and size.' },
  { kind: 'match', id: 'mlo-opt-match-search', domain: 5, objective: '5.1.3', question: 'Match each need to the search approach that best meets it.', itemsLabel: 'Search approaches', items: ['Keyword (BM25)', 'Vector', 'Hybrid with Reciprocal Rank Fusion', 'Semantic ranker'], targets: [
    { text: 'Find a document by an exact product code', answer: 0 },
    { text: 'Find passages that mean the same as the question but share no words', answer: 1 },
    { text: 'Handle both exact codes and paraphrased questions in one request', answer: 2 },
    { text: 'Re-order the top results using a language model', answer: 3 },
  ], explanation: '**Keyword** search matches terms. **Vector** search matches meaning. **Hybrid** runs both and merges the ranked lists with **RRF**. The **semantic ranker** re-ranks the top results, it doesn\'t replace retrieval.' },
  { kind: 'yesno', id: 'mlo-opt-yn-hybrid', domain: 5, objective: '5.1.3', statements: [
    { text: 'In hybrid search, the keyword and vector queries run in the same request and their result lists are merged.', answer: true },
    { text: 'The semantic ranker reads the whole index and finds documents the first stage never returned.', answer: false },
    { text: 'Reciprocal Rank Fusion scores a document from its rank positions in each list.', answer: true },
  ], explanation: 'Hybrid search merges ranked lists with **RRF**, which uses rank positions rather than raw scores. The **semantic ranker** only re-orders the results that the first stage returned.' },
  { kind: 'match', id: 'mlo-opt-match-metrics', domain: 5, objective: '5.1.4', question: 'Match each description to the metric it defines.', itemsLabel: 'Metrics', items: ['Precision@k', 'Recall@k', 'MRR', 'NDCG'], targets: [
    { text: 'The share of the top k results that are relevant', answer: 0 },
    { text: 'The share of all relevant chunks that appear in the top k', answer: 1 },
    { text: 'The average of 1 divided by the rank of the first relevant result', answer: 2 },
    { text: 'A score for the whole ranking where relevant results near the top count more', answer: 3 },
  ], explanation: '**Precision** looks at what you returned, **recall** at what you found out of everything relevant, **MRR** at the first good hit and **NDCG** at the whole order with position discounting.' },
  { kind: 'yesno', id: 'mlo-opt-yn-ab', domain: 5, objective: '5.1.4', statements: [
    { text: 'An A/B test needs enough sessions in each variant to separate a real gain from random noise.', answer: true },
    { text: 'An offline improvement in NDCG guarantees that users will rate answers higher.', answer: false },
    { text: 'Latency and cost should be tracked as guardrails during an A/B test of a retriever.', answer: true },
  ], explanation: 'Offline metrics suggest, **live traffic** confirms. A short test with few users can\'t show significance. A better retriever that is much slower or dearer may still be the wrong choice, so keep **guardrails**.' },
  { kind: 'match', id: 'mlo-opt-match-methods', domain: 5, objective: '5.2.1', question: 'Match each scenario to the fine-tuning method that fits best.', itemsLabel: 'Methods', items: ['Supervised fine-tuning (SFT)', 'Direct preference optimization (DPO)', 'Reinforcement fine-tuning (RFT)', 'No fine-tuning'], targets: [
    { text: 'You have prompt and ideal-answer pairs that show the required format and tone', answer: 0 },
    { text: 'You have pairs of a better and a worse answer for the same prompt', answer: 1 },
    { text: 'A reasoning model must improve on tasks where an automatic grader can score the answer', answer: 2 },
    { text: 'A longer system prompt and better retrieval already close the gap', answer: 3 },
  ], explanation: '**SFT** copies ideal outputs. **DPO** learns a preference from pairs. **RFT** rewards answers a **grader** marks correct, on a reasoning model. If a prompt change or retrieval fixes the gap, fine-tuning isn\'t needed.' },
  { kind: 'order', id: 'mlo-opt-order-synth', domain: 5, objective: '5.2.2', question: 'You need training data for a fine-tune and have few real examples. Which four actions should you perform, in order?', actions: ['Have a teacher model write examples grounded in your documents', 'Remove duplicates, score quality and mask personal data', 'Mix in real, human-checked examples', 'Validate on a real set that the generator never saw', 'Train directly on the raw generated output'], answer: [0, 1, 2, 3], explanation: '**Generate**, **filter**, **blend** with real data and **validate** on real data. Training on raw output teaches the student the teacher\'s mistakes, and validating on generated data hides them.' },
  { kind: 'yesno', id: 'mlo-opt-yn-ft-ops', domain: 5, objective: '5.2.3', statements: [
    { text: 'A fine-tuned model deployment can have an hourly hosting cost in addition to token charges.', answer: true },
    { text: 'If training loss keeps falling while validation loss rises, the model may be overfitting.', answer: true },
    { text: 'A fine-tuned model needs no monitoring because its behaviour is fixed after training.', answer: false },
  ], explanation: 'Hosting a fine-tuned deployment has its own cost. **Rising validation loss** with falling training loss is the classic overfitting signal. Source documents and users change, so quality still **drifts** and needs monitoring.' },
  { kind: 'order', id: 'mlo-opt-order-promote', domain: 5, objective: '5.2.4', question: 'A fine-tuned model has finished training. Which four actions should you perform, in order, to take it to production?', actions: ['Compare it with the base model on the same test set', 'Deploy it to staging and run the staging tests', 'Send a small canary share of production traffic', 'Raise the share while monitoring quality, latency and cost', 'Send all production traffic at once'], answer: [0, 1, 2, 3], explanation: 'Evidence first (**compare with the base model**), then **staging**, then a **canary**, then a gradual ramp with monitoring and a rollback ready. A big-bang release removes your safety net.' },
];

export const SORT: SortSet[] = [
  {
    id: 'mlo-optimize-which-retrieval-fix', title: 'Which retrieval fix?', icon: '🎚️', intro: 'Pick the change that addresses each RAG problem.', topic: 'rag-chunking-thresholds-and-retrieval-tuning',
    buckets: ['Chunking and thresholds', 'Embeddings', 'Search method', 'Measurement'],
    items: [
      { text: 'One chunk contains three unrelated policy topics', bucket: 0, why: 'Use smaller chunks that hold one idea.' },
      { text: 'Weak matches fill the prompt and raise the token bill', bucket: 0, why: 'Lower top-k and add a minimum score threshold.' },
      { text: 'The model doesn\'t link "locum" with "stand-in doctor"', bucket: 1, why: 'Try a stronger or domain-tuned embedding model.' },
      { text: 'The vector index is too large for the budget', bucket: 1, why: 'Use a shorter vector size from a text-embedding-3 model.' },
      { text: 'A search for policy id P-4471 returns other policies first', bucket: 2, why: 'Add keyword search beside vector search with hybrid.' },
      { text: 'The best passage is in the top 20 but not the top 3', bucket: 2, why: 'Re-rank the top results with the semantic ranker.' },
      { text: 'Nobody can say whether the new retriever is better', bucket: 3, why: 'Score both on a fixed question set with precision, recall, MRR and NDCG.' },
      { text: 'A 1-day test on a few users found "no difference"', bucket: 3, why: 'Run the A/B test longer or on more traffic.' },
    ],
  },
  {
    id: 'mlo-optimize-which-customization', title: 'Which customization step?', icon: '🧬', intro: 'Pick the step that fits each model-customization situation.', topic: 'advanced-fine-tuning-methods',
    buckets: ['Prompt or RAG first', 'SFT, DPO or RFT', 'Synthetic data', 'Promotion and monitoring'],
    items: [
      { text: 'The answers are good but the model lacks recent policy facts', bucket: 0, why: 'Facts that change belong in retrieval, not in model weights.' },
      { text: 'A clearer system prompt fixes the tone problem', bucket: 0, why: 'Try the cheap fix before you fine-tune.' },
      { text: 'You have 300 ideal prompt and answer pairs in a fixed format', bucket: 1, why: 'Supervised fine-tuning fits.' },
      { text: 'You have pairs of a better and a worse answer', bucket: 1, why: 'Direct preference optimization fits.' },
      { text: 'You have only 40 real examples but 50 policy documents', bucket: 2, why: 'Have a teacher model write grounded examples.' },
      { text: 'Generated questions are near-duplicates and quote a customer email', bucket: 2, why: 'Dedupe, judge-score and mask personal data.' },
      { text: 'The fine-tuned model hasn\'t been compared with the base model', bucket: 3, why: 'Compare on the same test set before promotion.' },
      { text: 'Groundedness fell below the alert threshold after a policy update', bucket: 3, why: 'Roll back, then refresh the data and retrain.' },
    ],
  },
];

export const RIDDLES: Riddle[] = [
  { answer: 'Chunk overlap', topic: 'rag-chunking-thresholds-and-retrieval-tuning', clues: ['I repeat a little text at the edge of neighbouring chunks.', 'I rescue answers that would be cut in half.', 'Too much of me stores near-duplicates.'] },
  { answer: 'Reciprocal Rank Fusion', topic: 'hybrid-search-for-rag-accuracy', clues: ['I merge two ranked lists into one.', 'I use positions in each list, not raw scores.', 'Hybrid search in Azure AI Search relies on me.'] },
  { answer: 'Semantic ranker', topic: 'hybrid-search-for-rag-accuracy', clues: ['I run after the first search stage.', 'I re-order the top results by meaning with a language model.', 'I never add documents the first stage skipped.'] },
  { answer: 'NDCG', topic: 'rag-relevance-metrics-and-ab-testing', clues: ['I score a whole ranking, not one result.', 'A relevant result near the top counts more than one far down.', 'My name starts with "normalized discounted".'] },
  { answer: 'Direct preference optimization', topic: 'advanced-fine-tuning-methods', clues: ['I learn from a better and a worse answer to the same prompt.', 'My training data has a preferred and a non-preferred output.', 'Short name: DPO.'] },
];

export const COMPARE: Comparison[] = [
  {
    slug: 'sft-vs-dpo-vs-reinforcement-fine-tuning',
    title: 'SFT vs DPO vs Reinforcement Fine-Tuning in Foundry',
    seoTitle: 'SFT vs DPO vs Reinforcement Fine-Tuning | AI-300',
    description: 'Supervised fine-tuning, direct preference optimization and reinforcement fine-tuning compared: training data, base models, what each teaches and when to choose it.',
    answer: 'Use **SFT** when you have prompt and ideal-answer pairs and want a model to copy a format, tone or task pattern. Use **DPO** when you have pairs of a preferred and a non-preferred answer. Use **reinforcement fine-tuning** on a reasoning model when an automatic grader can score the answer. Try prompting and retrieval first, because fine-tuning is the last step.',
    cols: ['Supervised (SFT)', 'Direct preference (DPO)', 'Reinforcement (RFT)'],
    rows: [
      ['Training data', 'Prompt and ideal answer', 'Prompt, preferred answer and non-preferred answer', 'Prompt, reference answer and a grader'],
      ['What it teaches', 'Copy the target output', 'Prefer one style over another', 'Reason towards answers the grader rewards'],
      ['Typical base model', 'Chat model', 'Chat model', 'Reasoning model'],
      ['Best for', 'Format, tone, task patterns', 'Style, safety preferences, concise answers', 'Checkable reasoning tasks'],
      ['Effort to build data', 'Medium', 'Medium', 'Higher: needs a grader'],
      ['Example at Contoso', 'Two sentences plus the policy id', 'Short cited answer over a vague one', 'Late-notice payout maths'],
    ],
    pick: [['SFT', 'you have ideal outputs and want a consistent shape'], ['DPO', 'you can rank answers but can\'t write the perfect one'], ['RFT', 'a script can check the answer and the task needs reasoning']],
    examTip: '"Pairs of better and worse answers" points to **DPO**. "Grader scores each answer, reasoning model" points to **reinforcement fine-tuning**. "Ideal prompt and answer pairs" points to **SFT**.',
    sim: { mode: 'mlooptimize', start: 4, tour: 'mlo-optimize-finetune', intro: 'Try all three methods.' },
    lessons: ['advanced-fine-tuning-methods', 'synthetic-data-for-fine-tuning'],
    faq: [['Should I fine-tune before improving the prompt?', 'No. Improve the prompt and retrieval first. They are cheaper and easier to change. Fine-tune for the gap that remains.'], ['Can I combine methods?', 'Yes. A common order is SFT to set the format, then DPO to refine preferences. Check which methods your chosen base model supports.']],
  },
  {
    slug: 'chunk-size-and-top-k-tuning-compared',
    title: 'RAG Retrieval Settings Compared: Chunk Size, Overlap, Top-k and Threshold',
    seoTitle: 'RAG Chunk Size, Overlap, Top-k and Threshold | AI-300',
    description: 'What chunk size, overlap, top-k and a minimum score threshold each change in a RAG app, the symptom of getting each wrong and how to tune them with an eval set.',
    answer: '**Chunk size** sets how much text one vector represents. **Overlap** protects text that crosses a boundary. **Top-k** sets how many chunks the model sees. A **score threshold** drops weak matches. Tune one at a time on a fixed eval set and watch recall, precision and prompt size together.',
    cols: ['Too low', 'Sensible start', 'Too high'],
    rows: [
      ['Chunk size', 'Answers cut in half, context lost', 'A few hundred tokens, one idea per chunk', 'Several topics blur into one vector'],
      ['Overlap', 'Sentences lost at boundaries', '10 to 20 percent of the chunk', 'Near-duplicate chunks and wasted prompt space'],
      ['Top-k', 'The right chunk never arrives', 'About 3 to 6 chunks', 'Noise, higher cost, vague answers'],
      ['Score threshold', 'Weak matches reach the model', 'Set from your score distribution', 'Needed chunks get dropped'],
    ],
    pick: [['Chunk size', 'the right passage is retrieved but ranks low or the match feels blurry'], ['Overlap', 'answers are lost near chunk edges'], ['Top-k and threshold', 'the prompt is noisy or the bill is high']],
    examTip: '"Prompt full of irrelevant text" points to a **lower top-k or a threshold**. "Right passage never retrieved" points to **chunking, embeddings or hybrid search**. "Sentence cut at the chunk edge" points to **overlap**.',
    sim: { mode: 'mlooptimize', start: 0, tour: 'mlo-optimize-chunking', intro: 'Try big chunks, then 512 with overlap.' },
    lessons: ['rag-chunking-thresholds-and-retrieval-tuning', 'hybrid-search-for-rag-accuracy'],
    faq: [['Is there one best chunk size?', 'No. It depends on your documents and questions. The sensible-start numbers are only a first guess. Measure on your own eval set.'], ['Do I need to re-index after changing chunk size?', 'Yes. Every chunk changes, so build a new index, score it and switch when it wins.']],
  },
  {
    slug: 'real-vs-synthetic-vs-mixed-training-data',
    title: 'Real vs Synthetic vs Mixed Fine-Tuning Data',
    seoTitle: 'Real vs Synthetic Fine-Tuning Data | AI-300',
    description: 'Real examples, teacher-generated synthetic examples and a mix of both compared for cost, coverage, risks and what to validate on, for Foundry fine-tuning.',
    answer: '**Real** data matches how users write but is slow and costly to label. **Synthetic** data from a teacher model is fast and covers rare cases, but it can copy the teacher\'s errors and include personal data. A **mix**, filtered and checked against a **real validation set**, is the safest default.',
    cols: ['Real only', 'Synthetic only', 'Filtered mix'],
    rows: [
      ['Cost and speed', 'Slow, labelling effort', 'Fast and cheap', 'Fast with a small real share'],
      ['Matches real users', 'Yes', 'Not always', 'Close'],
      ['Coverage of rare cases', 'Poor', 'Good, if you ask for them', 'Good'],
      ['Main risk', 'Too few examples', 'Copies teacher mistakes, repeats itself, leaks data', 'Needs a filter step and a clean validation set'],
      ['Validate on', 'Held-out real data', 'Real data, never generated', 'Held-out real data'],
    ],
    pick: [['Real only', 'you already have thousands of checked examples'], ['Synthetic only', 'a quick first experiment, never your only test'], ['Filtered mix', 'most production fine-tuning projects']],
    examTip: '"Few examples, many documents" points to **synthetic data from a teacher model**. "Unfiltered generated data" is a risk answer. "Validation set" should be **real**.',
    sim: { mode: 'mlooptimize', start: 5, tour: 'mlo-optimize-synthetic', intro: 'Generate, then filter, then mix.' },
    lessons: ['synthetic-data-for-fine-tuning', 'advanced-fine-tuning-methods'],
    faq: [['Is synthetic data allowed for fine-tuning?', 'It is a common technique, but check the terms of the teacher model you use and your own data rules before you train a model on its output.'], ['How much real data is enough to mix in?', 'There is no fixed number. Start with a meaningful share, such as a quarter to a third, and measure on a real validation set.']],
  },
];

export const SERVICES: Service[] = [
  { slug: 'azure-ai-search-hybrid-search', name: 'Azure AI Search hybrid search', cat: 'AI platform', icon: '🔀', model: 'Search feature', what: 'A single query that runs keyword (BM25) and vector search together and merges the two ranked lists with Reciprocal Rank Fusion. Add the semantic ranker to re-order the top results by meaning.', use: ['RAG over documents with ids and natural-language questions', 'Better recall than keyword or vector alone', 'One request instead of two'], avoid: ['A tiny catalog where plain filters are enough', 'Cases where only exact-match lookup matters'], feel: 3, price: 'Part of the Azure AI Search service. Cost follows the service tier and replicas; the semantic ranker has its own plan. Shown in your currency in the Azure pricing calculator.', sim: { mode: 'mlooptimize', start: 2, tour: 'mlo-optimize-hybrid', intro: 'Run keyword, vector and hybrid searches.' }, similar: ['azure-ai-search-foundry-iq', 'azure-ai-search-semantic-ranker'], aws: 'Amazon OpenSearch hybrid search', lesson: 'hybrid-search-for-rag-accuracy' },
  { slug: 'foundry-fine-tuning', name: 'Fine-tuning in Microsoft Foundry', cat: 'AI platform', icon: '🧬', model: 'Model customization', what: 'Train a supported base model on your own data to change its behaviour. Methods include supervised fine-tuning, direct preference optimization and reinforcement fine-tuning for reasoning models. The result is a separate fine-tuned model you deploy.', use: ['A consistent format or tone that prompts can\'t hold', 'Shorter prompts and lower latency', 'Preference or reasoning gaps with a clear score'], avoid: ['Facts that change often (use retrieval)', 'A gap a better prompt can fix'], feel: 3, price: 'Training is billed by tokens trained. A fine-tuned deployment also has an hourly hosting charge. Check the current rates for your model and region.', sim: { mode: 'mlooptimize', start: 4, tour: 'mlo-optimize-finetune', intro: 'Try the three fine-tuning methods.' }, similar: ['foundry-models', 'foundry-provisioned-throughput'], aws: 'Amazon Bedrock custom models', lesson: 'advanced-fine-tuning-methods', compare: 'sft-vs-dpo-vs-reinforcement-fine-tuning' },
  { slug: 'azure-openai-embedding-models', name: 'Embedding models in Foundry', cat: 'AI platform', icon: '🧠', model: 'Model family', what: 'Models that turn text into vectors so search can compare meaning. The text-embedding-3 models return vectors you can shorten with a dimensions setting to save storage at a small cost in recall.', use: ['Vector and hybrid search for RAG', 'Matching questions to documents', 'Clustering and recommendations'], avoid: ['Exact-match lookups of ids and codes on their own'], feel: 2, price: 'Billed per token embedded, with a lower rate for small models. Vector storage and search cost sit in the search service.', sim: { mode: 'mlooptimize', start: 1, tour: 'mlo-optimize-embeddings', intro: 'Compare embedding models and dimensions.' }, similar: ['azure-ai-search-foundry-iq', 'foundry-models'], aws: 'Amazon Titan Embeddings', lesson: 'embedding-model-selection-and-tuning' },
  { slug: 'azure-ai-evaluation-simulator', name: 'Azure AI Evaluation simulator', cat: 'AI tools', icon: '🧪', model: 'SDK feature', what: 'A part of the azure-ai-evaluation SDK that uses a model to generate questions and conversations from your own text, so you can test a generative AI app or build starter datasets when real examples are scarce.', use: ['Test sets for evaluating a RAG app', 'A starting point for synthetic training data', 'Adversarial test prompts'], avoid: ['Using generated data as your only validation set'], feel: 2, price: 'The SDK is free; you pay for the model calls it makes.', sim: { mode: 'mlooptimize', start: 5, tour: 'mlo-optimize-synthetic', intro: 'Generate and filter synthetic data.' }, similar: ['foundry-agent-evaluators', 'foundry-observability-and-evaluations'], aws: 'Amazon Bedrock model evaluation', lesson: 'synthetic-data-for-fine-tuning' },
];
