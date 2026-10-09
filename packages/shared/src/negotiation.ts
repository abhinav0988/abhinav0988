import { languageFeedback, type LanguageFeedback } from './language';
import { fmtLpa, LAKH, pctIncrease, SKILL_CATALOG, type NegotiationScenarioKey } from './salary';

/** Facts the coach may use. Everything comes from the user's own records; nothing is invented. */
export type CoachContext = {
  currentCtc: number | null;
  fixedAnnual: number | null;
  variableAnnual: number | null;
  targetCtc: number | null;
  minAcceptable: number | null;
  experienceYears: number | null;
  role: string | null;
  location: string | null;
  noticeDays: number | null;
  activeOffers: number;
  bestOfferAnnual: number | null;
  /** Catalogue keys found on the latest analysed resume; null when no resume has been analysed. */
  resumeSkills: string[] | null;
  resumeText: string | null;
  /** Labels of skills with employer evidence, strongest first. */
  topSkills: string[];
  benchmarkCount: number;
  marketMid: number | null;
};

export type Evaluation = {
  scenario: NegotiationScenarioKey;
  turn: number;
  question: string;
  scores: { clarity: number; professionalism: number; strategy: number; overall: number };
  strengths: string[];
  improvements: string[];
  unsupported: string[];
  honesty: string[];
  suggested: string;
  why: string;
  hindi: string;
  /** Grammar and delivery coaching; does not affect the scores above. */
  language: LanguageFeedback;
};

type Check = { label: string; tip: string; weight: number; turns?: number[]; test: (a: string, ctx: CoachContext) => boolean };

type ScenarioDef = {
  key: NegotiationScenarioKey;
  title: string;
  summary: string;
  turns: [(ctx: CoachContext) => string, (ctx: CoachContext) => string];
  /** Turns where HR expects a concrete figure. */
  needsFigure: number[];
  checks: Check[];
  suggest: (ctx: CoachContext, turn: number) => string;
  why: string;
  hindi: string;
};

const L = (n: number | null | undefined, placeholder: string) => (n ? fmtLpa(n) : placeholder);
const skillsText = (ctx: CoachContext) => (ctx.topSkills.length ? ctx.topSkills.slice(0, 3).join(', ') : '[your main backend stack]');
const yearsText = (ctx: CoachContext) => (ctx.experienceYears !== null ? `${ctx.experienceYears}` : '[X]');
const roleText = (ctx: CoachContext) => ctx.role || 'backend engineer';
const noticeText = (ctx: CoachContext) => (ctx.noticeDays !== null ? `${ctx.noticeDays} days` : '[your notice period]');

/** Figures quoted in an answer, converted to lakhs. Handles "14 LPA", "14-16 lakhs" and "₹14,00,000". */
export function figuresInLakhs(answer: string): number[] {
  const out: number[] = [];
  for (const m of answer.matchAll(/(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?|lacs?|l\b)/gi)) out.push(Number(m[1]), Number(m[2]));
  for (const m of answer.matchAll(/(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?|lacs?|l\b)/gi)) out.push(Number(m[1]));
  for (const m of answer.matchAll(/₹\s?([\d,]{6,})/g)) {
    const n = Number(m[1].replace(/,/g, ''));
    if (n >= LAKH) out.push(n / LAKH);
  }
  return [...new Set(out)].filter((n) => n > 0 && n < 1000);
}

const has = (re: RegExp) => (a: string) => re.test(a);
const VALUE = /\b(production|built|build|designed|owned|led|scaled|optimi[sz]\w*|reduced|improved|delivered|responsib\w*|impact|users|customers|latency|performance|ownership|shipped)\b/i;
const MARKET = /\b(market|benchmark\w*|industry|research\w*|similar roles|comparable|levels\.fyi|glassdoor|ambitionbox|data)\b/i;
const ROLE = /\b(this role|the role|responsibilit\w*|position|scope|expectations|this position|the job)\b/i;
const OPEN = /\b(open to|flexib\w*|discuss\w*|overall (package|structure|compensation)|total compensation|components?|structure|work something out)\b/i;
const ASK = /\?|\b(could you (share|tell|confirm)|may i know|what is the (budget|range)|can you share|would you be able)\b/i;
const NON_SALARY = /\b(joining bonus|sign[-\s]?on|signing bonus|review|appraisal|relocation|esops?|stock|learning budget|start date|title|notice buyout|buyout)\b/i;
const TIME = /\b(time to (think|consider|review|decide)|get back|come back to you|by (monday|tuesday|wednesday|thursday|friday|tomorrow|end of)|a day or two|review the (offer|letter)|confirm by)\b/i;
const ENTHUSIASM = /\b(excited|interested|keen|enjoy|looking forward|align\w*|motivated|thank(s| you)|appreciate|glad)\b/i;
const METRIC = /\d+(?:\.\d+)?\s*(%|percent|x\b|ms\b|k\b|users|requests|rps|services|apis|seconds|minutes)/i;
const NOTICE = /\b\d+\s*(days?|weeks?|months?)\b/i;
const anyFigure = (a: string) => figuresInLakhs(a).length > 0;

const NEGATED_OFFER = /\b(don'?t|do not|no|not yet|haven'?t|without)\b[^.?!]{0,25}\boffers?\b/i;
const CLAIMED_OFFER = /\b(i have|i've got|i got|i received|i'?m holding|i hold|already have|holding)\b[^.?!]{0,30}\boffers?\b/i;
const claimsOffer = (a: string) => CLAIMED_OFFER.test(a) && !NEGATED_OFFER.test(a);

export const NEGOTIATION_SCENARIOS: ScenarioDef[] = [
  {
    key: 'current_ctc',
    title: 'What is your current CTC?',
    summary: 'State your real pay precisely, then steer to the new role.',
    turns: [() => 'What is your current CTC?', () => 'Could you share the fixed and variable split?'],
    needsFigure: [0, 1],
    checks: [
      { label: 'Moves the discussion to the new role', tip: 'After stating your CTC, steer towards the scope and market range of the new role.', weight: 2, turns: [0], test: has(/\b(expect\w*|looking for|this role|market|responsib\w*|based on|scope)\b/i) },
      { label: 'Separates fixed and variable pay', tip: 'Give fixed, variable and bonus separately; HR will ask for payslips anyway.', weight: 3, turns: [1], test: has(/\b(fixed|variable|bonus|base)\b/i) },
      { label: 'Offers verification', tip: 'Offering payslips shows confidence and honesty.', weight: 1, test: has(/\b(payslip|pay slip|verify|verification|documents?)\b/i) },
    ],
    suggest: (ctx, turn) =>
      turn === 0
        ? `My current CTC is ${L(ctx.currentCtc, '[your actual CTC]')}. For this role, I'm focusing on the responsibilities and the market range for ${roleText(ctx)} positions, and I'm happy to discuss expectations once we've covered the scope.`
        : `Of the ${L(ctx.currentCtc, '[CTC]')}, ${L(ctx.fixedAnnual, '[amount]')} is fixed and ${L(ctx.variableAnnual, '[amount]')} is variable. I can share payslips during verification.`,
    why: 'Being exact and truthful builds trust because CTC is verified through payslips. Moving quickly to the new role stops your current pay from anchoring the offer.',
    hindi: 'अपना current CTC हमेशा सही बताइए — कंपनी payslip से verify करती है। फिर बातचीत को नए role की responsibilities और market range पर ले जाइए, ताकि आपकी पुरानी salary ही offer का आधार न बने।',
  },
  {
    key: 'expected_ctc',
    title: 'What is your expected CTC?',
    summary: 'Anchor with a researched figure tied to the role, not to your current pay.',
    turns: [() => 'What is your expected CTC?', () => "That's a wide range. What number would you actually accept?"],
    needsFigure: [0, 1],
    checks: [
      { label: 'Links the number to your value', tip: 'Connect your expectation to production work you have done.', weight: 2, test: has(VALUE) },
      { label: 'References market research', tip: 'Mention that you have checked current benchmarks for similar roles.', weight: 2, turns: [0], test: has(MARKET) },
      { label: 'Shows openness on structure', tip: 'Signal you are open to discussing how the package is structured.', weight: 1, test: has(OPEN) },
      {
        label: 'Stays at or above your minimum',
        tip: 'Never quote below the minimum acceptable salary you set in your profile.',
        weight: 2,
        turns: [1],
        test: (a, ctx) => !ctx.minAcceptable || figuresInLakhs(a).every((f) => f * LAKH >= ctx.minAcceptable!),
      },
    ],
    suggest: (ctx, turn) =>
      turn === 0
        ? `Based on ${yearsText(ctx)} years building production services with ${skillsText(ctx)} and the scope of this ${roleText(ctx)} role, I'm looking for around ${L(ctx.targetCtc, '[your target]')}. ${ctx.benchmarkCount ? `That's in line with ${ctx.benchmarkCount} current benchmarks I've reviewed for similar roles${ctx.location ? ` in ${ctx.location}` : ''}.` : "That's based on current benchmarks for similar roles."} I'm open to discussing how the fixed and variable parts are structured.`
        : `I'd be comfortable at ${L(ctx.targetCtc, '[your target]')} given the responsibilities we discussed. If the fixed component is strong, I can be flexible on how the rest is structured.`,
    why: 'A single researched anchor tied to the role is harder to discount than a percentage hike. Flexibility on structure keeps the conversation collaborative.',
    hindi: 'Expected CTC बताते समय एक सोचा-समझा आंकड़ा दीजिए जो role और market data से जुड़ा हो, न कि सिर्फ़ hike के percentage से। Structure पर flexible रहना बातचीत को सकारात्मक रखता है।',
  },
  {
    key: 'increment_high',
    title: 'Your expected increment is too high',
    summary: 'Defend the role value and market data, not the size of the hike.',
    turns: [
      (ctx) => {
        const pct = pctIncrease(ctx.currentCtc, ctx.targetCtc);
        return ctx.currentCtc && ctx.targetCtc
          ? `Your current salary is ${fmtLpa(ctx.currentCtc)}. Why are you expecting ${fmtLpa(ctx.targetCtc)}? That's a ${pct}% hike.`
          : 'Your expected increment is much higher than usual. Why are you expecting so much?';
      },
      () => 'Most candidates get a 30–40% hike. Why should we go beyond that?',
    ],
    needsFigure: [],
    checks: [
      { label: 'Explains production experience', tip: 'Describe responsibilities you already handle in production.', weight: 3, test: has(VALUE) },
      { label: 'Uses market benchmarks', tip: 'Say what comparable roles pay, based on research.', weight: 2, test: has(MARKET) },
      { label: 'Ties it to the target role', tip: 'Explain why this role\'s scope justifies the range.', weight: 2, test: has(ROLE) },
      {
        label: 'Avoids arguing about percentages',
        tip: 'Do not argue that a big hike is "normal" — argue from role value instead.',
        weight: 2,
        test: (a) => !/\b(hike|increment|percent|%)\b.{0,40}\b(normal|standard|usual|everyone|common|deserve)\b/i.test(a),
      },
    ],
    suggest: (ctx) =>
      `I understand the jump looks large against my current pay. My expectation is based on this role rather than my current salary: it involves ${'[the key responsibilities of the role]'}, and comparable ${roleText(ctx)} roles${ctx.location ? ` in ${ctx.location}` : ''} are benchmarked around ${L(ctx.marketMid, '[market figure from your research]')}. In my current role I've built and run production services with ${skillsText(ctx)}. I'm happy to walk you through that evidence.`,
    why: 'HR expects you to defend a percentage. Reframing to role scope and benchmarks moves the discussion to facts they can check, and makes your current salary less relevant.',
    hindi: 'HR चाहता है कि आप hike के percentage को justify करें। इसके बजाय नए role की ज़िम्मेदारियों, आपके production अनुभव और market benchmark की बात कीजिए — इससे आपकी current salary कम महत्वपूर्ण हो जाती है।',
  },
  {
    key: 'budget_lower',
    title: 'Our budget is lower',
    summary: 'Ask for their range and explore other components before conceding.',
    turns: [() => 'Our budget for this role is lower than your expectation.', () => 'What is the minimum you would accept?'],
    needsFigure: [1],
    checks: [
      { label: 'Asks for their range', tip: 'Ask what the approved range is before moving your number.', weight: 3, turns: [0], test: has(ASK) },
      { label: 'Explores other components', tip: 'Mention joining bonus, early review or variable structure as levers.', weight: 2, test: (a) => NON_SALARY.test(a) || OPEN.test(a) },
      { label: 'Restates your value', tip: 'Briefly remind them what you bring.', weight: 1, test: has(VALUE) },
      { label: 'Does not give up control', tip: 'Avoid "whatever you offer is fine".', weight: 2, test: (a) => !/\b(whatever you|anything is fine|any amount|as per (company|your) (norms|policy)|as you wish)\b/i.test(a) },
      {
        label: 'Stays at or above your minimum',
        tip: 'Never quote below the minimum acceptable salary you set in your profile.',
        weight: 2,
        turns: [1],
        test: (a, ctx) => !ctx.minAcceptable || figuresInLakhs(a).every((f) => f * LAKH >= ctx.minAcceptable!),
      },
    ],
    suggest: (ctx, turn) =>
      turn === 0
        ? "Thanks for being upfront. Could you share the approved range for this role? I'm keen on the position, and if the base is limited, I'd like to explore a joining bonus, an earlier salary review or the variable structure so we can find something that works."
        : `I'd need at least ${L(ctx.minAcceptable, '[your minimum acceptable salary]')} to make the move work. If we can reach that on fixed pay, I'm ready to move forward.`,
    why: 'Asking for their range reveals how much room exists before you concede anything. Non-salary levers often have separate budgets.',
    hindi: 'पहले उनसे पूछिए कि इस role का approved range क्या है। Joining bonus, जल्दी appraisal या variable structure जैसे दूसरे विकल्पों की बात कीजिए — इनका budget अक्सर अलग होता है।',
  },
  {
    key: 'offer_below',
    title: 'HR offers less than your target',
    summary: 'Show enthusiasm, counter with evidence, and ask for time to decide.',
    turns: [
      (ctx) => `We'd like to offer you ${ctx.targetCtc ? fmtLpa(Math.round((ctx.targetCtc * 0.85) / 10_000) * 10_000) : 'a figure below your expectation'}. That's below what you asked for.`,
      () => 'Can you confirm you will join at this number?',
    ],
    needsFigure: [0],
    checks: [
      { label: 'Shows enthusiasm', tip: 'Thank them and say you are interested before countering.', weight: 2, test: has(ENTHUSIASM) },
      { label: 'Counters with evidence', tip: 'Back your counter with your experience or market data.', weight: 2, test: (a) => VALUE.test(a) || MARKET.test(a) },
      { label: 'Explores other components', tip: 'Ask about joining bonus or review timing if fixed pay is stuck.', weight: 1, test: has(NON_SALARY) },
      { label: 'Asks for time to decide', tip: 'Ask for a day or two to review the written offer.', weight: 2, turns: [1], test: has(TIME) },
    ],
    suggest: (ctx, turn) =>
      turn === 0
        ? `Thank you — I'm genuinely excited about the role. Based on the scope and the market data I've reviewed, I was expecting closer to ${L(ctx.targetCtc, '[your target]')}. Is there flexibility to move the fixed component towards that, or to add a joining bonus to bridge the gap?`
        : "I'd like to give you a considered answer. Could I come back to you by tomorrow evening once I've reviewed the full offer letter? If we can close the gap on fixed pay, I'm ready to confirm quickly.",
    why: 'Enthusiasm reassures them you will join; a specific evidence-based counter gives the recruiter something to take to their approver.',
    hindi: 'पहले धन्यवाद दीजिए और role में रुचि दिखाइए, फिर evidence के साथ counter कीजिए। तुरंत हाँ मत कहिए — offer letter पढ़ने के लिए थोड़ा समय माँगिए।',
  },
  {
    key: 'other_offers',
    title: 'Do you have other offers?',
    summary: 'Answer truthfully; never invent an offer.',
    turns: [() => 'Do you have any other offers?', () => "What's the amount on that offer?"],
    needsFigure: [],
    checks: [
      {
        label: 'Answers truthfully',
        tip: 'Only mention offers you actually hold. Describe interviews in progress instead.',
        weight: 4,
        test: (a, ctx) => (ctx.activeOffers > 0 ? true : !claimsOffer(a)),
      },
      { label: 'Keeps this role as the priority', tip: 'Say why this role interests you most.', weight: 2, test: has(ENTHUSIASM) },
      { label: 'Mentions your timeline', tip: 'Share your decision timeline without pressure tactics.', weight: 1, test: has(/\b(timeline|this week|next week|soon|decide|process|rounds?)\b/i) },
    ],
    suggest: (ctx, turn) => {
      if (ctx.activeOffers > 0) {
        return turn === 0
          ? "Yes, I have an offer from another company. This role is still my preference because [what attracts you to this company], so I wanted to give you the chance to put forward your best offer."
          : `The offer is ${L(ctx.bestOfferAnnual, '[the actual amount]')}. I'm happy to share the breakup if that helps.`;
      }
      return turn === 0
        ? "I'm in conversations with a few companies, but this role is my priority because [what attracts you to this company]. I don't have a final offer yet, so I'm keen to understand your timeline."
        : `I don't have a written offer yet, so there isn't a number to share. My expectation of ${L(ctx.targetCtc, '[your target]')} is based on the role and current market benchmarks.`;
    },
    why: 'Fabricated offers are easy to expose (HR may ask for the letter) and can cost you the offer. Honest answers plus a clear timeline still create urgency.',
    hindi: 'कभी भी झूठा offer मत बताइए — HR offer letter माँग सकता है और आपका offer रद्द हो सकता है। सच बताइए कि आप किन कंपनियों से बात कर रहे हैं और आपकी timeline क्या है।',
  },
  {
    key: 'why_deserve',
    title: 'Why do you deserve a higher package?',
    summary: 'Prove impact with specific, measurable examples.',
    turns: [() => 'Why do you deserve a higher package?', () => 'Others with your experience are in a lower band. What makes you different?'],
    needsFigure: [],
    checks: [
      { label: 'Describes production impact', tip: 'Describe something you built, owned or improved in production.', weight: 3, test: has(VALUE) },
      { label: 'Uses a measurable result', tip: 'Add a number you can prove: latency, users, uptime, time saved.', weight: 2, test: has(METRIC) },
      { label: 'Names relevant technology', tip: 'Mention the stack the role needs.', weight: 1, test: (a) => SKILL_CATALOG.some((s) => s.re.test(a)) },
      { label: 'Connects to the role', tip: 'Explain how your experience fits this role\'s responsibilities.', weight: 2, test: has(ROLE) },
    ],
    suggest: (ctx) =>
      `In my ${yearsText(ctx)} years I've worked on production backends with ${skillsText(ctx)}. For example, [a measurable result you can prove, such as reducing API latency or handling a traffic peak]. This role needs that kind of ownership, and the range I've quoted reflects what comparable roles pay, not just my current salary.`,
    why: 'Specific, provable examples separate you from candidates with the same years of experience. Unprovable claims hurt credibility in later rounds.',
    hindi: 'सिर्फ़ "मैं मेहनती हूँ" कहने के बजाय ठोस उदाहरण दीजिए — आपने production में क्या बनाया, क्या सुधारा, और उसका measurable नतीजा क्या था। वही दावा कीजिए जिसे आप साबित कर सकें।',
  },
  {
    key: 'notice_period',
    title: 'What is your notice period?',
    summary: 'State your contractual notice honestly and offer realistic options.',
    turns: [() => 'What is your notice period?', () => 'We need someone within 30 days. Can you manage that?'],
    needsFigure: [],
    checks: [
      { label: 'States the notice period', tip: 'Give the exact notice period in your contract.', weight: 2, turns: [0], test: has(NOTICE) },
      { label: 'Offers realistic options', tip: 'Mention early release, buyout or a structured handover.', weight: 3, test: has(/\b(buy-?out|early release|negotiat\w*|try|speak to my manager|handover|hand over|request)\b/i) },
      {
        label: 'Avoids promises you cannot keep',
        tip: 'Do not promise a date your contract does not allow.',
        weight: 3,
        test: (a, ctx) => !(ctx.noticeDays !== null && ctx.noticeDays > 30 && /\b(join (immediately|tomorrow|in 30 days)|no problem|definitely|sure,? i can)\b/i.test(a)),
      },
    ],
    suggest: (ctx, turn) =>
      turn === 0
        ? `My notice period is ${noticeText(ctx)}. I'll request an early release as soon as I resign and plan a structured handover. If a notice buyout is possible on your side, that could shorten it.`
        : `I can't promise 30 days because my contract says ${noticeText(ctx)}, but I'll ask for an early release immediately after accepting and keep you updated on the exact date.`,
    why: 'Recruiters plan around joining dates; a realistic answer with options is more credible than a promise that later slips.',
    hindi: 'Notice period सही बताइए और early release या buyout जैसे विकल्प बताइए। ऐसा वादा मत कीजिए जिसे आपका contract अनुमति नहीं देता।',
  },
  {
    key: 'high_variable',
    title: 'High variable, low fixed pay',
    summary: 'Prioritise guaranteed pay and ask about payout history.',
    turns: [() => 'We can offer a higher CTC, but 30% of it is variable.', () => 'The variable is linked to company performance. Is that okay?'],
    needsFigure: [],
    checks: [
      { label: 'Focuses on fixed pay', tip: 'Say you evaluate offers mainly on guaranteed fixed pay.', weight: 3, test: has(/\b(fixed|guaranteed|base)\b/i) },
      { label: 'Asks about payout history', tip: 'Ask what percentage of variable was actually paid in recent years.', weight: 3, test: (a) => ASK.test(a) && /\b(payout|paid|history|average|last (two|2|few) years)\b/i.test(a) },
      { label: 'Suggests a structure change', tip: 'Ask to move part of the variable into fixed or guarantee it for year one.', weight: 2, test: has(/\b(move|shift|convert|guarantee\w*)\b/i) },
    ],
    suggest: (ctx, turn) =>
      turn === 0
        ? `Thanks for explaining the structure. I evaluate offers mainly on fixed pay, since that's guaranteed. Could you share the average variable payout over the last two years? I'd be more comfortable with at least ${L(ctx.minAcceptable, '[your fixed-pay floor]')} as fixed, even if the total CTC stays the same.`
        : 'I understand. Since payouts can vary, could part of the variable be guaranteed in the first year, or moved into fixed pay? That would make the offer much easier to accept.',
    why: 'A higher CTC with a large variable share can pay less in practice. Payout history turns an assumption into evidence.',
    hindi: 'ज़्यादा CTC लेकिन बड़ा variable हिस्सा असल में कम पैसा दे सकता है। Fixed pay पर ध्यान दीजिए और पिछले सालों का variable payout पूछिए।',
  },
  {
    key: 'final_offer',
    title: 'This is our final offer',
    summary: 'Respect the limit, negotiate other terms, and ask for time.',
    turns: [() => 'This is our final offer.', () => 'We need your decision by tomorrow.'],
    needsFigure: [],
    checks: [
      { label: 'Stays courteous', tip: 'Thank them for their effort.', weight: 1, test: has(ENTHUSIASM) },
      { label: 'Explores non-salary terms', tip: 'Ask about joining bonus, review timing, start date or title.', weight: 3, turns: [0], test: has(NON_SALARY) },
      { label: 'Asks for the written offer or time', tip: 'Ask for the written offer and a reasonable time to respond.', weight: 2, test: (a) => TIME.test(a) || /\b(written offer|offer letter|in writing|breakup|break-up)\b/i.test(a) },
      { label: 'Avoids ultimatums', tip: 'Do not threaten to walk away unless you mean it.', weight: 2, test: (a) => !/\b(take it or leave|otherwise i will|or else|final answer|i will (reject|decline) (it|this))\b/i.test(a) },
    ],
    suggest: (_ctx, turn) =>
      turn === 0
        ? 'Thank you for working on this. I respect that the number is final. Could we look at the other parts — a joining bonus, a six-month salary review or the start date? Any of those would help me accept.'
        : "Understood. Could you send the written offer with the full breakup? I'll review it tonight and confirm by tomorrow afternoon.",
    why: 'When base pay is fixed, other terms often still have room. Asking for the written breakup protects you from verbal misunderstandings.',
    hindi: 'जब salary final हो, तब भी joining bonus, जल्दी review या start date पर बात हो सकती है। जवाब देने से पहले पूरा written offer और breakup ज़रूर माँगिए।',
  },
];

export const scenarioByKey = (key: string) => NEGOTIATION_SCENARIOS.find((s) => s.key === key);

const FILLERS = /\b(um+|uh+|basically|actually|you know|kind of|sort of|i mean|like,)\b/gi;
const HEDGES = /\b(i think maybe|i guess|not sure|if possible|i don'?t know|whatever you (think|feel|decide)|anything is fine|just asking)\b/gi;
const NEGATIVE = /\b(underpaid|exploit\w*|ridiculous|unfair|cheap|toxic|hate|desperate|need the money|loan|emi|take it or leave it|non-negotiable|my (company|manager|boss) is (bad|terrible|useless))\b/gi;
const BEGGING = /\b(please give|i request you|kindly increase|i beg)\b/gi;
const POLITE = /\b(thank\w*|appreciate|understand|happy to|glad|respect|open to|would like|could we|grateful)\b/i;
const ACRONYMS = new Set(['LPA', 'CTC', 'HR', 'AWS', 'API', 'APIS', 'REST', 'JWT', 'RBAC', 'SQL', 'SDE', 'ESOP', 'ESOPS', 'GCP', 'CI', 'CD', 'TDS', 'PF', 'MNC', 'GCC', 'DSA', 'NODE', 'II', 'III']);

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const count = (re: RegExp, s: string) => s.match(re)?.length ?? 0;

/** Claims that disagree with the user's own records, or that the coach cannot find evidence for. */
export function auditClaims(answer: string, ctx: CoachContext, scenario: NegotiationScenarioKey): { unsupported: string[]; honesty: string[] } {
  const unsupported: string[] = [];
  const honesty: string[] = [];

  const years = answer.match(/(\d+(?:\.\d+)?)\s*\+?\s*(?:years|yrs)(?:'|’)?\s*(?:of\s+)?(?:experience|exp|in|working|as)\b/i);
  if (years && ctx.experienceYears !== null && Number(years[1]) > ctx.experienceYears + 0.5) {
    honesty.push(`You said ${years[1]} years of experience; your profile says ${ctx.experienceYears}. State your real experience.`);
  }

  const cur = answer.match(/\b(current(?:ly)?|present|drawing|earning|my ctc is)\b[^.?!]{0,40}?(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?|lacs?|l\b)/i);
  if (cur && ctx.currentCtc) {
    const said = Number(cur[2]) * LAKH;
    if (Math.abs(said - ctx.currentCtc) / ctx.currentCtc > 0.05) {
      honesty.push(`You stated a current CTC of ${cur[2]} LPA; your profile records ${fmtLpa(ctx.currentCtc)}. Always state your actual CTC — it is verified from payslips.`);
    }
  }

  if (claimsOffer(answer)) {
    if (ctx.activeOffers === 0) {
      honesty.push('You mentioned holding an offer, but no active offer is recorded in Offer Comparison. Never claim an offer you do not have.');
    } else if (ctx.bestOfferAnnual) {
      const near = answer.slice(answer.search(CLAIMED_OFFER));
      const quoted = figuresInLakhs(near);
      if (quoted.some((f) => f * LAKH > ctx.bestOfferAnnual! * 1.05)) {
        honesty.push(`The offer amount you quoted is higher than your best recorded offer (${fmtLpa(ctx.bestOfferAnnual)}).`);
      }
    }
  }

  if (scenario === 'notice_period' && ctx.noticeDays !== null) {
    const m = answer.match(/\b(\d+)\s*(days?|weeks?|months?)\b/i);
    if (m) {
      const n = Number(m[1]);
      const days = /^month/i.test(m[2]) ? n * 30 : /^week/i.test(m[2]) ? n * 7 : n;
      if (Math.abs(days - ctx.noticeDays) > 7 && !/\b(buy-?out|early release|after|reduce|shorten)\b/i.test(answer)) {
        honesty.push(`You mentioned ${m[0]}; your profile records a ${ctx.noticeDays}-day notice period.`);
      }
    }
  }

  if (ctx.resumeSkills) {
    const onResume = new Set(ctx.resumeSkills);
    const extra = SKILL_CATALOG.filter((s) => s.re.test(answer) && !onResume.has(s.key)).map((s) => s.label);
    if (extra.length) unsupported.push(`${extra.join(', ')} ${extra.length === 1 ? 'is' : 'are'} not on your analysed resume — be ready to show real experience or leave ${extra.length === 1 ? 'it' : 'them'} out.`);
  }

  if (ctx.resumeText) {
    const resume = ctx.resumeText.toLowerCase();
    for (const m of answer.matchAll(new RegExp(METRIC.source, 'gi'))) {
      const num = m[0].match(/\d+(?:\.\d+)?/)![0];
      if (!resume.includes(num)) {
        unsupported.push(`"${m[0].trim()}" isn't on your resume. Make sure you can back it up with evidence.`);
        break;
      }
    }
  }

  return { unsupported, honesty };
}

/**
 * Rule-based rubric: clarity (length, fillers, hedging), professionalism (tone), and a strategy score
 * from the scenario's checks. Honesty problems reduce the overall score.
 */
export function evaluateNegotiation(key: NegotiationScenarioKey, turn: number, answer: string, ctx: CoachContext): Evaluation {
  const def = scenarioByKey(key)!;
  const text = answer.trim();
  const words = text.split(/\s+/).filter(Boolean).length;
  const sentences = Math.max(1, text.split(/[.!?]+/).filter((s) => s.trim()).length);
  const strengths: string[] = [];
  const improvements: string[] = [];

  let clarity = 100;
  if (words < 12) {
    clarity -= 40;
    improvements.push('Your answer is very short. Give a complete, confident response of two to four sentences.');
  } else if (words < 25) clarity -= 15;
  if (words > 180) {
    clarity -= 25;
    improvements.push('Your answer is long. Keep HR answers to about 40–120 words.');
  } else if (words > 130) clarity -= 10;
  const fillers = count(FILLERS, text);
  if (fillers) {
    clarity -= Math.min(25, fillers * 5);
    improvements.push('Remove filler words such as "basically" and "actually".');
  }
  const hedges = count(HEDGES, text);
  if (hedges) {
    clarity -= Math.min(30, hedges * 10);
    improvements.push('Avoid hedging ("I guess", "if possible"); state your position clearly.');
  }
  if (words / sentences > 35) clarity -= 10;
  if (def.needsFigure.includes(turn)) {
    if (anyFigure(text)) strengths.push('States a clear figure.');
    else {
      clarity -= 15;
      improvements.push('HR asked for a number. State a clear figure or range in LPA.');
    }
  }

  let professionalism = 100;
  if (POLITE.test(text)) strengths.push('Courteous, collaborative tone.');
  else {
    professionalism -= 15;
    improvements.push('Acknowledge the other side ("I understand", "thank you") before making your point.');
  }
  const negative = count(NEGATIVE, text);
  if (negative) {
    professionalism -= Math.min(60, negative * 20);
    improvements.push('Remove negative or pressuring language about your employer or personal finances.');
  }
  const begging = count(BEGGING, text);
  if (begging) {
    professionalism -= 10;
    improvements.push('Ask confidently rather than requesting a favour.');
  }
  const caps = (text.match(/\b[A-Z]{3,}\b/g) ?? []).filter((w) => !ACRONYMS.has(w)).length;
  if (caps > 2) professionalism -= 10;
  if (count(/!/g, text) > 2) professionalism -= 5;

  const checks = def.checks.filter((c) => !c.turns || c.turns.includes(turn));
  const total = checks.reduce((s, c) => s + c.weight, 0) || 1;
  let earned = 0;
  for (const c of checks) {
    if (c.test(text, ctx)) {
      earned += c.weight;
      strengths.push(`${c.label}.`);
    } else improvements.push(c.tip);
  }
  let strategy = (earned / total) * 100;
  if (hedges) strategy -= 10;

  const { unsupported, honesty } = auditClaims(text, ctx, key);
  const base = 0.3 * clamp(clarity) + 0.3 * clamp(professionalism) + 0.4 * clamp(strategy);
  const overall = clamp(base - honesty.length * 15);

  return {
    scenario: key,
    turn,
    question: def.turns[turn](ctx),
    scores: { clarity: clamp(clarity), professionalism: clamp(professionalism), strategy: clamp(strategy), overall },
    strengths: [...new Set(strengths)],
    improvements: [...new Set(improvements)],
    unsupported,
    honesty,
    suggested: def.suggest(ctx, turn),
    why: def.why,
    hindi: def.hindi,
    language: languageFeedback(text, { experienceYears: ctx.experienceYears, targetCtc: ctx.targetCtc, needsFigure: def.needsFigure.includes(turn) }),
  };
}
