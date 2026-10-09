import { fmtLpa } from './salary';

/**
 * Deterministic grammar, vocabulary, clarity and confidence feedback for spoken-style HR answers.
 * Kept separate from the negotiation rubric: it never changes the strategy scores, and the improved
 * answer only reuses the user's own words plus figures from their records (or a [placeholder]).
 */
export type LanguageCorrection = { rule: string; original: string; corrected: string; why: string };
export type StructurePart = 'acknowledge' | 'evidence' | 'ask' | 'close';
export type LanguageFeedback = {
  corrections: LanguageCorrection[];
  vocabulary: { instead: string; use: string; why: string }[];
  clarity: string[];
  confidence: string[];
  structure: { present: StructurePart[]; missing: StructurePart[]; tip: string | null };
  improved: string;
  issueCount: number;
};
export type LanguageContext = { experienceYears: number | null; targetCtc: number | null; needsFigure: boolean };

type Rule = { id: string; re: RegExp; to: string | ((m: string, ...g: string[]) => string); why: string };

const yearsPhrase = (ctx: LanguageContext) => (ctx.experienceYears !== null ? `${ctx.experienceYears} years of experience` : '[N] years of experience');

const rules = (ctx: LanguageContext): Rule[] => [
  {
    id: 'doing-work',
    re: /\bi am doing (back ?end|front ?end|full ?stack|node(?:\.?js)?|devops|api) work\b/i,
    to: (_m, area) => `I work on ${area.toLowerCase().replace(/\s/g, '')} development`,
    why: 'Use the simple present for your ongoing role; "doing … work" sounds informal.',
  },
  { id: 'having-exp', re: /\bi am having (\w+)/i, to: (_m, w) => `I have ${w}`, why: '"Have" (possession) is not used in the continuous form.' },
  {
    id: 'vague-exp',
    re: /\bi have (?:good |some |lot of |a lot of )?experience\b(?!\s+(?:of|in|with|building|working|as|across|on)\b)/i,
    to: () => `I have ${yearsPhrase(ctx)}`,
    why: '"I have experience" says nothing measurable. State how much, from your profile.',
  },
  { id: 'years-exp', re: /\b(\d+(?:\.\d+)?)\s*(?:\+\s*)?(years?|yrs?)\s+experience\b/i, to: (_m, n) => `${n} years of experience`, why: 'Say "years of experience", not "years experience".' },
  {
    id: 'so-want',
    re: /,?\s+so\s+(?:i|I)\s+(?:want|need|am expecting|expect)\b/,
    to: '. That is why I am looking for',
    why: 'Joining your reason and your demand with "so" creates a run-on sentence. Split it, and phrase the ask as what you are looking for.',
  },
  {
    id: 'more-noun',
    re: /\bmore (package|salary|ctc|pay|hike|compensation)\b/i,
    to: (_m, n) => (n.toLowerCase() === 'hike' ? 'a larger increase' : `a higher ${n.toLowerCase() === 'ctc' ? 'CTC' : n.toLowerCase()}`),
    why: '"Package" and "salary" need an article and a comparative adjective: "a higher package", not "more package".',
  },
  { id: 'discuss-about', re: /\bdiscuss about\b/i, to: 'discuss', why: '"Discuss" already means "talk about"; drop "about".' },
  { id: 'revert-back', re: /\brevert back\b/i, to: 'get back to you', why: '"Revert back" is redundant; "get back to you" is clearer internationally.' },
  { id: 'do-needful', re: /\bdo the needful\b/i, to: 'let me know the next steps', why: '"Do the needful" is vague; say exactly what you need.' },
  { id: 'myself', re: /^myself (\w+)/i, to: (_m, name) => `I am ${name}`, why: 'Introduce yourself with "I am …", not "Myself …".' },
  { id: 'can-you-give', re: /\bcan you (?:please )?give\b/i, to: 'could you offer', why: '"Could you offer" is more polite and professional than "can you give".' },
  { id: 'i-want', re: /\bi want\b/i, to: 'I would like', why: '"I would like" is firm but courteous; "I want" can sound demanding.' },
];

const VOCAB: { re: RegExp; instead: string; use: string; why: string }[] = [
  { re: /\bhike\b/i, instead: 'hike', use: 'increase / revision', why: '"Increase" reads as more formal in written and international conversations.' },
  { re: /\bpackage\b/i, instead: 'package', use: 'CTC / total compensation', why: 'Name exactly which figure you mean so there is no ambiguity.' },
  { re: /\bkindly\b/i, instead: 'kindly', use: 'could you / please', why: '"Kindly" can sound like a formal request for a favour.' },
  { re: /\b(good|nice) company\b/i, instead: 'good company', use: 'a team where I can grow in [area]', why: 'Be specific about what attracts you.' },
  { re: /\b(stuff|things)\b/i, instead: 'stuff / things', use: 'name the system, feature or result', why: 'Concrete nouns sound more credible.' },
];

const VAGUE = /\b(lot of|lots of|many things|some work|various things|etc\.?|and all)\b/gi;
const HEDGES = /\b(i think maybe|i guess|maybe|not sure|if possible|i don'?t know|just|try to|hopefully)\b/gi;
const APOLOGY = /\b(sorry|i know (?:it'?s|this is) (?:a lot|too much)|if it'?s not too much)\b/i;
const POLITE = /\b(thank\w*|appreciate|understand|glad|happy to|respect|grateful)\b/i;
const EVIDENCE = /\b(built|build|designed|led|delivered|owned|own|improved|reduced|scaled|shipped|responsible|experience|years?|projects?|apis?|systems?|services?)\b/i;
const ASK = /\b(looking for|would like|expect\w*|range|lpa|lakhs?|ctc|package|salary|figure|offer)\b/i;
const CLOSE = /\b(open to|happy to|flexib\w*|discuss|look forward|work (?:something|this) out|next steps|let me know)\b/i;
const FIGURE = /\d+(?:\.\d+)?\s*(?:-|to|–)?\s*\d*(?:\.\d+)?\s*(?:lpa|lakhs?|lacs?|l\b)|₹\s?[\d,]+/i;

const STRUCTURE_TIP: Record<StructurePart, string> = {
  acknowledge: 'acknowledge the question',
  evidence: 'give one piece of evidence (experience, a system you built, a result you can prove)',
  ask: 'state your ask',
  close: 'close by showing you are open to discussion',
};

const sentenceCase = (s: string) =>
  s
    .replace(/\bi\b/g, 'I')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,!?])/g, '$1')
    .replace(/\.{2,}/g, '.')
    .replace(/(^|[.!?]\s+)([a-z])/g, (_m, p, c) => p + c.toUpperCase())
    .trim();

export function languageFeedback(answer: string, ctx: LanguageContext): LanguageFeedback {
  const text = answer.trim();
  const corrections: LanguageCorrection[] = [];
  let improved = text;

  if (/(^|[\s.!?])i(?=[\s',.!?]|$)/.test(text)) {
    corrections.push({ rule: 'lowercase-i', original: 'i', corrected: 'I', why: 'The pronoun "I" is always a capital letter.' });
  }
  for (const r of rules(ctx)) {
    const m = improved.match(r.re);
    if (!m) continue;
    const corrected = typeof r.to === 'string' ? r.to : r.to(m[0], ...m.slice(1));
    corrections.push({ rule: r.id, original: m[0].trim().replace(/^,/, ''), corrected: corrected.replace(/^\.\s*/, ''), why: r.why });
    improved = improved.replace(r.re, corrected);
  }
  if (text && !/[.!?]$/.test(text)) {
    corrections.push({ rule: 'end-punctuation', original: text.slice(-12), corrected: `${text.slice(-12)}.`, why: 'End each sentence with a full stop.' });
  }

  const vocabulary = VOCAB.filter((v) => v.re.test(text)).map(({ instead, use, why }) => ({ instead, use, why }));

  const words = text.split(/\s+/).filter(Boolean).length;
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim()).length || 1;
  const clarity: string[] = [];
  if (words / sentences > 28) clarity.push('Your sentences are long. Use one idea per sentence: who you are, your evidence, your ask.');
  if (/\band\b[^.!?]*\bso\b/i.test(text)) clarity.push('"…and…so…" strings three ideas together. Split the reason and the ask into separate sentences.');
  const vague = text.match(VAGUE);
  if (vague) clarity.push(`Replace vague phrases (${[...new Set(vague.map((v) => `"${v.toLowerCase()}"`))].join(', ')}) with a specific system, scale or result you can prove.`);
  if (ctx.needsFigure && !FIGURE.test(text)) clarity.push('The question asks for a number. State a specific figure or range in LPA.');

  const confidence: string[] = [];
  const hedges = text.match(HEDGES);
  if (hedges) confidence.push(`Drop softeners such as ${[...new Set(hedges.map((h) => `"${h.toLowerCase()}"`))].join(', ')}; state your position plainly.`);
  if (APOLOGY.test(text)) confidence.push('Do not apologise for negotiating — it is a normal part of hiring.');
  if (/\?\s*$/.test(text) && ASK.test(text)) confidence.push('End with a statement of what you are looking for, not a question that invites a "no".');

  const checks: Record<StructurePart, boolean> = { acknowledge: POLITE.test(text), evidence: EVIDENCE.test(text), ask: ASK.test(text), close: CLOSE.test(text) };
  const present = (Object.keys(checks) as StructurePart[]).filter((k) => checks[k]);
  const missing = (Object.keys(checks) as StructurePart[]).filter((k) => !checks[k]);
  const tip = missing.length ? `A strong answer has four parts. Add: ${missing.map((m) => STRUCTURE_TIP[m]).join('; ')}.` : null;

  improved = sentenceCase(improved.replace(/\b(?:i think maybe|i guess|if possible|hopefully)\b,?\s*/gi, ''));
  if (improved && !/[.!?]$/.test(improved)) improved += '.';
  if (!checks.acknowledge && improved) improved = `Thank you for asking. ${improved}`;
  if (ctx.needsFigure && !FIGURE.test(text) && improved) {
    improved += ` Specifically, I am looking for ${ctx.targetCtc ? fmtLpa(ctx.targetCtc) : '[your target range in LPA]'}.`;
  }
  if (!checks.close && improved) improved += ' I am open to discussing how we can get there.';

  return {
    corrections,
    vocabulary,
    clarity,
    confidence,
    structure: { present, missing, tip },
    improved,
    issueCount: corrections.length + clarity.length + confidence.length + missing.length,
  };
}

export type AttemptComparison = {
  previousAt: number;
  previousOverall: number;
  overallDelta: number;
  previousIssues: number | null;
  issuesDelta: number | null;
  fixed: string[];
  repeated: string[];
};

/** Compares this attempt with the previous one for the same question. Only uses recorded scores and rule ids. */
export function compareAttempts(
  prev: { createdAt: number; overall: number; language?: LanguageFeedback | null },
  cur: { overall: number; language: LanguageFeedback },
): AttemptComparison {
  const before = new Set(prev.language?.corrections.map((c) => c.rule) ?? []);
  const now = new Set(cur.language.corrections.map((c) => c.rule));
  const label = (rule: string) => prev.language?.corrections.find((c) => c.rule === rule)?.original ?? rule;
  return {
    previousAt: prev.createdAt,
    previousOverall: prev.overall,
    overallDelta: cur.overall - prev.overall,
    previousIssues: prev.language ? prev.language.issueCount : null,
    issuesDelta: prev.language ? cur.language.issueCount - prev.language.issueCount : null,
    fixed: [...before].filter((r) => !now.has(r)).map(label),
    repeated: [...before].filter((r) => now.has(r)).map(label),
  };
}
