/**
 * What a learner wants when they aren't asking for a fact: a quiz, the next
 * step, weak spots, exam facts, or a follow-up on the last answer ("simpler",
 * "give me an example"). Plain patterns, no AI service. Anything not matched
 * here goes to the search in ask.ts.
 */
export type Follow = 'simple' | 'example' | 'deeper' | 'traps' | 'terms' | '3d' | 'portal' | 'lab';
export type Intent =
  | { kind: 'hello' | 'thanks' | 'help' | 'next' | 'weak' | 'ready' | 'hard' | 'plan' }
  | { kind: 'fact'; about: 'pass' | 'time' | 'count' | 'price' }
  | { kind: 'quiz'; topic: string; count: number }
  | { kind: 'compare'; a: string; b: string }
  | { kind: 'follow'; how: Follow };

const FOLLOW: [Follow, RegExp][] = [
  ['simple', /^(explain (it|this|that)?\s*)?(more )?(simpl(er|y|e)|easier|in simple (words|terms|english)|like i'?m (5|five|10|ten))$|^i (still )?(don'?t|do not|didn'?t) (understand|get)( (it|this|that))?$|^(too hard|confus(ed|ing)|i'?m (lost|confused))$/],
  ['example', /^(show|give|tell)?\s*(me )?((a|an|one|another|real|real[- ]world|real[- ]life|business) )*(example|story|scenario)s?( of (it|this|that))?$|^for example$/],
  ['deeper', /^(tell|explain|show|give)?\s*(me )?(a (bit|little) )?(more|deeper|in (more )?(detail|depth))( (detail|depth|info|information)s?)?( about (it|this|that))?$|^go (deeper|on)$|^continue$|^(and )?why$|^how( does (it|this|that) work)?$/],
  ['traps', /^(what are |show me |any |give me )?(the )?(common )?(exam )?(traps?|tips?|mistakes?)( (for|on|about) (it|this|that))?$/],
  ['terms', /^(show me |what are |give me )?(the )?key ?(terms?|words?)$/],
  ['3d', /^(show|see|open|view)?\s*(me )?(it |this |that )?(in |the )?3d( view)?$/],
  ['portal', /^(show me |walk me through |do |open )?(it |this |that )?(in |on |with |through )?the portal( walkthrough)?$|^(walk me through|show me how to do) (it|this|that)$/],
  ['lab', /^(let me |can i |i want to )?(try|practi[cs]e|do)( (it|this|that))?( (a|the) lab)?( myself)?$|^(a |open the |start the |start a )?(practice )?lab$/],
];

export function intent(question: string): Intent | null {
  const q = question.toLowerCase().replace(/’/g, "'").replace(/[?!.,]+/g, ' ').replace(/\b(please|pls|nimbus|nimbu|now|ok|okay)\b/g, ' ').replace(/\s+/g, ' ').trim();
  if (!q) return null;
  if (/^(hi|hii+|hello|hey|hola|vanakkam|namaste|good (morning|afternoon|evening))( there)?$/.test(q)) return { kind: 'hello' };
  if (/^(thanks?|thank you|thx|ty|great|awesome|cool|nice|got it|perfect)( (a lot|so much|you|very much))*$/.test(q)) return { kind: 'thanks' };
  if (/^(help( me)?|what can (you|i) (do|ask)( (you|here))?|who are you|how do you work)$/.test(q)) return { kind: 'help' };
  if (/\b(what|which)\b.*\b(study|learn|do|read|lesson)\b.*\b(next|today)\b|^what'?s next$|^next( lesson)?$|^where do i start$|^where should i start$/.test(q)) return { kind: 'next' };
  if (/\bmy (weak|mistakes|wrong)|\b(am i|i'?m|i am) (weak|bad)\b|\bwhat should i (revise|review)\b|\bweak (spots?|areas?|topics?)\b/.test(q)) return { kind: 'weak' };
  if (/\bam i ready\b|\bhow am i doing\b|^(show )?my (progress|score|readiness)$|\bcan i pass\b/.test(q)) return { kind: 'ready' };
  if (/^(show |open |make )?(me )?(my |a )?(study )?plan$/.test(q)) return { kind: 'plan' };
  // "with 5 questions" can come before or after the topic, so take it out first.
  const many = q.match(/ (?:with|for) (\d+) (?:practice )?questions?\b/);
  const quiz = (many ? q.replace(many[0], '') : q).match(/^(?:(?:can you |please )?(?:quiz|test) me|(?:give me |ask me |i want )?(?:(?:a|another|some|\d+|five|ten) )?(?:more )?(?:quiz|questions?|practice questions?))(?: (\d+) questions?)?(?: (?:on|about|in|for|from) (.+))?$/);
  if (quiz) {
    const n = Number(many?.[1] ?? quiz[1] ?? q.match(/\b(\d+) (?:more )?(?:practice )?questions?/)?.[1] ?? (/\bfive\b/.test(q) ? 5 : /\bten\b/.test(q) ? 10 : /questions\b/.test(q) ? 5 : 1));
    const topic = (quiz[2] ?? '').trim();
    return { kind: 'quiz', topic: /^(it|this|that|this lesson)$/.test(topic) ? 'this' : topic, count: Math.max(1, Math.min(10, n)) };
  }
  const exam = /\b(exam|test|pass(ing)?|certification|[a-z]{2}-?\d{3})\b/.test(q);
  if (/\bpass(ing)? (score|mark|marks|percentage)\b|\b(score|marks?) (do i need|to pass|needed|required)\b|\bto pass\b.*\bscore\b/.test(q)) return { kind: 'fact', about: 'pass' };
  if (exam && /\bhow many questions\b|\bnumber of questions\b/.test(q)) return { kind: 'fact', about: 'count' };
  if (exam && /\bhow long\b.*\b(exam|test)\b|\b(exam|test) (time|duration|length)\b|\bhow many (minutes|hours)\b/.test(q)) return { kind: 'fact', about: 'time' };
  if (/^(how much (is|does)|what does|what is the (price|cost|fee) (of|for)) (the )?([a-z]{2}-?\d{3}( exam)?|exam)( cost)?$|^([a-z]{2}-?\d{3} )?(exam|certification) (cost|price|fees?)$/.test(q)) return { kind: 'fact', about: 'price' };
  if (/^(is|how) (hard|difficult|easy)?\s*(is )?(the |this )?([a-z]{2}-?\d{3}|exam)( exam)?\s*(hard|difficult|easy|tough)?$/.test(q)) return { kind: 'hard' };
  for (const [how, re] of FOLLOW) if (re.test(q)) return { kind: 'follow', how };
  const cmp = q.match(/^(?:what is |what's |explain |tell me )?(?:the )?(?:main )?(?:difference|differences) (?:between|of) (.+?) (?:and|vs) (.+)$/) ?? q.match(/^(?:compare )?(.+?) (?:vs|versus|or) (.+)$/) ?? q.match(/^compare (.+?) (?:and|with|to) (.+)$/);
  if (cmp && cmp[1].split(' ').length <= 5 && cmp[2].split(' ').length <= 5) return { kind: 'compare', a: cmp[1], b: cmp[2] };
  return null;
}
