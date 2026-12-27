import { isReplyComplaint, repriseIntent } from "./persona.ts";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

function checkedChoices(options: string[]) {
  return options.length >= 2 && options.length <= 4 && new Set(options).size === options.length &&
    options.every((option) => /^[\p{L}\p{N}][\p{L}\p{N} +#·-]{0,30}$/u.test(option)) ? options : [];
}

const choicePrefix = /^(?:(?:너는|넌|너라면|나는|난|그럼|오늘(?:은)?|(?:아침|점심|저녁|야식)(?:은|에|엔|으로는?)?|메뉴(?:로는?|는))\s+(?!vs\b))+/iu;

/** Only constrain preference questions that explicitly supply the alternatives. */
export function offeredChoices(question: string): string[] {
  const q = question.trim().replace(/[?？!.~]+$/u, "").replace(choicePrefix, "");
  if (/이유|설명|비교|장단점|장점|단점|차이|왜|각각|분석|근거|자세히|구체적|상세히|대안/.test(q)) return [];
  // Match two short alternatives with the same predicate, not two unrelated questions.
  const pair = q.match(/^(\S+?)\s+(?:더\s+)?(나을까|좋을까|나아|좋아|먹을까|마실까|볼까|살까|입을까|들을까)요?(?:[?？,，]+\s*|\s+)(?:(?:아니면|아님|혹은|또는)\s+)?(\S+?)\s+(?:더\s+)?\2요?$/u);
  if (pair) {
    const nouns = [pair[1], pair[3]];
    const particle = /^(?:나|좋)/.test(pair[2]) ? /[이가]$/u : /[을를]$/u;
    const options = nouns.every((noun) => particle.test(noun)) ? nouns.map((noun) => noun.slice(0, -1)) : nouns;
    if (options.some((option) => /^(?:뭐|뭘|누가|무엇|어디|어떻게|그냥|안|더|또|같이|혼자|나|너|내가|네가|니가|우리|지금|이따)$/u.test(option))) return [];
    return checkedChoices(options);
  }
  const versus = q.match(/^(\S+)\s+vs\.?\s+(\S+)$/iu) ?? q.match(/^([가-힣0-9]+)\s*vs\.?\s*([가-힣0-9]+)$/iu);
  if (versus) return checkedChoices(versus.slice(1));
  const preference = /골라|고를|추천|택일|(?:뭐|어느|어떤|어디).{0,14}(?:좋|낫|나아|나을|끌|취향|먹고\s*싶)|(?:뭐|뭘|무엇을?)\s*(?:먹을|할|볼|살|입을|고를|마실|들을)까/u;
  if (!preference.test(q)) return [];
  // Preserve requests after the choice, e.g. "뭐가 좋아? 맛도 알려줘".
  if (/[?？!]\s*\S|(?:고|도|까지)\s*(?:알려|추천|말해|적어|써)\s*(?:줘|주세요)/u.test(q)) return [];
  const alternatives = q.match(/^(.+?)\s*중(?:에(?:서)?|에서)?\s*(?:뭐|뭘|무엇|어느|어떤|어디|하나|골라|추천|택일)/u)?.[1]
    ?? q.match(/^(.+?)\s+(?:뭐가\s+(?:더\s+)?(?:좋|낫|나아|나을)|뭐\s+(?:먹을|할)까|하나(?:만)?\s+골라)/u)?.[1]
    ?? "";
  if (!alternatives) return [];
  const subject = alternatives.replace(/\bvs\.\s+/iu, "vs ").split(/[.!?？,\n]/u).at(-1)!.trim()
    .replace(choicePrefix, "").replace(/\s+(?:둘|셋|넷)$/u, "");
  // Split explicit separators first so the 과 in "사과 vs 배" stays part of the noun.
  const explicit = subject.split(/\s+(?:vs|or|또는|아니면)\s+/iu);
  // ‘이’ can belong to the noun (고양이랑) or the particle (짜장면이랑).
  if (explicit.length > 1) return checkedChoices(explicit);
  const options = subject.split(/(?:(?<!고양|떡볶|구|오|아|놀)이랑|랑|하고|와|과)\s+/u);
  return checkedChoices(options.map((option) => option.trim()));
}

/** A request for a reason needs room to continue past the selected name. */
export function explainedChoices(question: string) {
  if (/근거|자세히|구체적|상세히|비교|장단점|각각|분석/.test(question)) return [];
  const request = question.match(/^(.*?)[?？!.,\s]+(?:그리고\s*|그\s*)?(?:이유(?:도|는|를|랑)?|왜\s*그렇게)/u);
  return request ? offeredChoices(request[1]) : [];
}

export function asksForReason(question: string) {
  return /^(?:왜(?:\s*그거)?|(?:그\s*)?이유(?:는|가\s*뭐야|(?:도|를)?\s*(?:알려|말해|설명해)\s*(?:줘|주세요))?)[?？!. ]*$/u.test(question);
}

export function choiceGrammar(options: string[], explain = false, retry = false) {
  if (!options.length) return undefined;
  const literals = options.map((option) => JSON.stringify(option)).join(" | ");
  const start = `root ::= ("난 " | "나는 " | "나라면 " | "오늘은 " | "걍 " | "난 걍 ")? (${literals})`;
  if (explain) {
    // On a second attempt keep the comparison in the speaker's voice.
    // Leave the actual reason to the model.
    const lead = retry ? '("난 그게 더 " | "그게 더 " | "더 ") ' : "";
    return start + String.raw` (". " | "\n" | " ㅋㅋ ") ${lead}[가-힣] [^?？\n]+`;
  }
  return start + ' (" 쪽" | " 고를래" | " 한 표" | " ㄱㄱ" | " 가자")? (" ㅋㅋ" | " ㅎㅎ" | "!" | ".")?';
}

const attention = /^(?:야|저기|있잖아|어이|진용아)[!?.~\s]*$/u;
export function instantChatReply(question: string, history: ChatMessage[]) {
  if (attention.test(question)) return "왜왜";
  if (/^(?:안녕|하이|ㅎㅇ)[!?.~\s]*$/u.test(question)) return "안녕 ㅋㅋ";
  if (/^(?:미친\s*거야|제정신이야)[?？!\s]*$/u.test(question) || isReplyComplaint(question)) {
    const previous = history.at(-2);
    const reply = history.at(-1);
    const selected = previous && offeredChoices(previous.content).find((option) => reply?.content.includes(option));
    return selected ? `아 ㅋㅋ 그냥 고르면 ${selected} 쪽이라는 뜻이었어` : "내가 말을 이상하게 했나 봐. 어디서 꼬였어?";
  }
  return null;
}

export function chatHistoryFor(question: string, history: ChatMessage[]) {
  // The training examples contain short exchanges. Only include completed turns
  // for a continuation, and start self-contained questions with a clean subject.
  if (offeredChoices(question).length || explainedChoices(question).length) return [];
  const continuation = /^(?:그럼|그래서|그거|그건|거기|왜|다른 거|좀 더|맞아|응|ㅇㅇ|아니|근데|그리고|나는|난 |그게|그때|어떻게|예를 들|이어서|아까|방금)/u;
  if (asksForReason(question) || continuation.test(question) || repriseIntent(question) || /아까|앞에서|기억나/.test(question)) return history.slice(-4);
  const last = history.at(-2);
  const words = (question.match(/[가-힣a-zA-Z0-9]{2,}/g) ?? [])
    .filter((word) => !/^(?:오늘|내일|어제|요즘|지금|진짜|너무|뭔가|갑자기|혹시|그냥)(?:은|는|도)?$/.test(word));
  return last && words.some((word) => last.content.includes(word)) ? history.slice(-2) : [];
}
