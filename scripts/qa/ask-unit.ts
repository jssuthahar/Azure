/**
 * Ask Nimbus tests on the built answer data: real questions find the right thing, misspelled ones too,
 * junk is refused, and study questions are understood. No browser:  npm run build && npm run qa:ask
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { test } from 'node:test';
import { makeRanker, goodHits, correct, define, type Ranker } from '../../src/lib/ask';
import { intent } from '../../src/lib/ask-intent';

const cache = new Map<string, Ranker>();
const ranker = (x: string) => { if (!cache.has(x)) cache.set(x, makeRanker(JSON.parse(readFileSync(`dist/${x}/ask-index.json`, 'utf8')).entries)); return cache.get(x)!; };
const top = (x: string, q: string) => { const r = ranker(x), h = goodHits(r, correct(r, q).text)[0]; return h ? `${h.e.k}: ${h.e.q} @ ${h.e.t}` : 'refused'; };

const FIND: Record<string, [string, RegExp][]> = {
  'az-900': [['what is a vm', /Virtual machine/i], ['waht is virtul machine', /Virtual machine/i], ['availabilty zone', /availability zone/i], ['storge acount', /storage account/i], ['nsg vs firewall', /NSG vs Azure Firewall/], ['what is cloud', /cloud/i],
    ['how do i create a storage account', /storage account/i], ['what is blob storage', /blob/i], ['ScopeLocked', /ScopeLocked/], ['scope locked error', /ScopeLocked/], ['ForbiddenByRbac', /ForbiddenByRbac/], ['(StorageAccountAlreadyTaken) The storage account named contoso is already taken.', /StorageAccountAlreadyTaken/],
    ['capex vs opex', /CapEx/], ['kubernetes', /Kubernetes/], ['what is a resource lock', /lock/i], ['mfa', /MFA/], ['sla 99.9', /99\.9|SLA/], ['cosmos db', /Cosmos/]],
  'az-104': [['vnet peering', /peering/i], ['how to resize vm', /size/i], ['sas token', /SAS/], ['load balancer health probe', /Load Balancer/i], ['key vault access denied', /Key Vault|ForbiddenByRbac|access denied/i], ['kusto query', /KQL/], ['private endpoint vs service endpoint', /Endpoint/]],
};
for (const [x, list] of Object.entries(FIND)) test(`${x}: questions find their answer`, () => { for (const [q, want] of list) assert.match(top(x, q), want, `"${q}"`); });

const JUNK = ['weather today', 'best pizza in chennai', 'who won the cricket match', 'how do i cancel my netflix', 'write me a python game', 'who is the president of india', 'football score', 'movie tickets', 'how to cook rice', 'best laptop for coding', 'tell me a joke', 'bitcoin price tomorrow'];
test('junk is refused in every exam', () => {
  const exams = readdirSync('dist').filter((d) => existsSync(`dist/${d}/ask-index.json`));
  assert.ok(exams.length >= 10);
  const bad = exams.flatMap((x) => JUNK.map((q) => [x, q, top(x, q)]).filter((r) => r[2] !== 'refused'));
  assert.deepEqual(bad, []);
});
test('every lesson can be found by its own title', () => {
  for (const x of readdirSync('dist').filter((d) => existsSync(`dist/${d}/ask-index.json`))) {
    const r = ranker(x), miss = r.docs.filter((d) => d.e.k === 'Lesson').filter((d) => !goodHits(r, d.e.q).some((h) => h.e.l === d.e.l)).map((d) => d.e.q);
    assert.deepEqual(miss, [], x);
  }
});
test('two things can be put side by side', () => { const r = ranker('az-900'); assert.ok(define(r, 'vnet') && define(r, 'nsg')); assert.equal(define(r, 'pizza'), null); });
test('study questions and follow-ups are understood', () => {
  const is = (q: string, want: object) => assert.deepEqual(intent(q), want, q);
  for (const q of ['hi', 'Hello!', 'good morning']) is(q, { kind: 'hello' });
  for (const q of ['what should i study next?', 'What should I learn today', "what's next"]) is(q, { kind: 'next' });
  for (const q of ['What am I weak at?', 'show my mistakes', 'what should i revise']) is(q, { kind: 'weak' });
  for (const q of ['am i ready', 'How am I doing?', 'my progress']) is(q, { kind: 'ready' });
  is('quiz me', { kind: 'quiz', topic: '', count: 1 }); is('Quiz me with 5 questions', { kind: 'quiz', topic: '', count: 5 }); is('quiz me on storage', { kind: 'quiz', topic: 'storage', count: 1 });
  for (const q of ['quiz me on storage with 5 questions', 'Quiz me with 5 questions on storage', 'test me 5 questions about storage']) is(q, { kind: 'quiz', topic: 'storage', count: 5 });
  is('give me 3 questions on virtual machines', { kind: 'quiz', topic: 'virtual machines', count: 3 }); is('test me on this', { kind: 'quiz', topic: 'this', count: 1 });
  is('passing score', { kind: 'fact', about: 'pass' }); is('how many questions in the exam', { kind: 'fact', about: 'count' }); is('how long is the exam', { kind: 'fact', about: 'time' }); is('exam cost', { kind: 'fact', about: 'price' }); is('is az-900 hard?', { kind: 'hard' });
  for (const [q, how] of [['explain it simpler', 'simple'], ['I don’t understand', 'simple'], ['simpler please', 'simple'], ['give me an example', 'example'], ['tell me more', 'deeper'], ['why?', 'deeper'], ['exam traps', 'traps'], ['show me in 3d', '3d'], ['let me try a lab', 'lab']]) is(q, { kind: 'follow', how });
  is('nsg vs firewall', { kind: 'compare', a: 'nsg', b: 'firewall' });
  for (const q of ['what is a vm', 'how do i create a storage account', 'why is my vm billed when stopped', 'example of paas', 'storage account cost', 'how many availability zones are in a region', 'what is azure test plans', 'lab for key vault']) is(q, null as never);
});
