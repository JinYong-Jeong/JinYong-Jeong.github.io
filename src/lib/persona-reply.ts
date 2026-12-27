import { personaSystemPrompt } from "../config/persona.ts";
import type { PersonaBrowserEngine } from "../scripts/persona-engine.ts";
import { asksForReason, chatHistoryFor, choiceGrammar, explainedChoices, offeredChoices, type ChatMessage } from "./persona-chat.ts";

// In casual chat a short reply can be complete. Check the unfinished clause,
// not message length, punctuation or whether the model sent an end token.
export function isFragment(question: string, text: string) {
  const line = text.trim().split(/\n+/).at(-1)!.trim();
  const stem = line.replace(/[\sㅋㅎㅠㅜ…~.,!?？！]+$/u, "");
  if (!stem) return !/[ㅋㅎㅠㅜ]/.test(line);
  if (/(?:^|\s)(?:근데|그런데|그러니까|그래서|하지만|아니면|그럼|그러면|혹은|또는|그리고|왜냐면|왜냐하면|아무튼|일단|사실은|뭐냐면|얘기하자면|말하자면)$/.test(stem))
    return !/[?？]/.test(line);
  if (/^(?:아니\s*|아\s*)?(?:그게|(?:나|나는|내가)\s*(?:지금|일단|그냥)|내\s*생각엔|오늘\s*저녁은)$/.test(stem))
    return true;
  // A causal ending can answer "왜?", but a dangling conjunction still can't.
  if (/(?:있고|없고|좋고|싸고|편하고|쉽고|스럽고|많고|적고|이지만|긴\s*한데)$/.test(stem))
    return !/[?？]/.test(line);
  // A reason can stand on its own in response to "왜?".
  if (/왜|이유|어째서/.test(question)) return false;
  return /(?:이라|라서|이어서|하다가|했더니|하려다가|하려고\s*했는데|같아서|때문에|다\s*보니까)$/.test(stem);
}

// A follow-up can mention the other option in its explanation. Only the
// selected name at the start of the original answer should remain eligible.
function previousChoice(history: ChatMessage[]) {
  for (let i = history.length - 2; i >= 0; i -= 2) {
    const question = history[i].content;
    if (asksForReason(question)) continue;
    const options = [...offeredChoices(question), ...explainedChoices(question)];
    const reply = history[i + 1].content.replace(/^(?:난 걍|난|나는|나라면|오늘은|걍)\s+/, "");
    const selected = options.sort((a, b) => b.length - a.length).find(option => reply.startsWith(option));
    return selected ? { selected, options } : undefined;
  }
}

export async function generatePersonaReply(
  engine: Pick<PersonaBrowserEngine, "generate">,
  question: string,
  history: ChatMessage[],
  signal: AbortSignal,
  onText: (text: string) => void,
  onRetry: () => void,
) {
  const previous = chatHistoryFor(question, history);
  const followUp = asksForReason(question) && previous.length >= 2;
  const priorChoice = followUp ? previousChoice(previous) : undefined;
  const explained = priorChoice ? [priorChoice.selected] : explainedChoices(question);
  const explain = explained.length > 0;
  const options = explain ? explained : offeredChoices(question);
  const grammar = choiceGrammar(options, explain);
  const user = { role: "user" as const, content: question };
  let prompt = personaSystemPrompt;
  if (explain) prompt += " 고른 쪽의 장점 하나를 이유로 말해.";
  else if (options.length) prompt += " 제시된 것 중 하나만 골라.";
  else if (followUp) prompt += " 방금 네가 한 말의 이유를 말해.";
  for (const retry of [false, true]) {
    signal.throwIfAborted();
    if (retry) onRetry();
    const content = !retry ? prompt : prompt + (explain
      ? " 이유를 한 문장으로 말하고 ‘~해서’나 ‘~하니까’로 끝내."
      : " 이번엔 답부터 말해. 짧아도 뜻이 통하게 끝맺어.");
    const { text, finishReason } = await engine.generate(
      [{ role: "system", content }, ...previous, user], signal, onText, grammar,
    );
    signal.throwIfAborted();
    if (finishReason && finishReason !== "stop" && finishReason !== "length") break;
    if (finishReason !== "stop" || !text.trim()) continue;
    if (options.length && !options.some((item) => text.includes(item))) continue;
    if (explain) {
      const reason = text.split(/\. |\n| ㅋㅋ /u).slice(1).join(" ").trim();
      // Repeating or assigning the alternatives ("나는 A, 너는 B") isn't a reason.
      const statement = reason.replace(/[ㅋㅎ!~. ]+$/u, "");
      if ((priorChoice?.options ?? options).some(option =>
        statement === option || statement.endsWith(" " + option))) continue;
      if (!/^[가-힣]/u.test(reason) || /[?？]\s*$|^(?:그게\s*)?(?:뭐야|뭔데|무슨\s*소리야)[ㅋㅎ! .]*$/u.test(reason) || isFragment(question, reason)) continue;
    } else if (!options.length && isFragment(question, text)) continue;
    if (text === question && question.length > 6 && !/따라|반복/.test(question)) continue;
    const assistant = { role: "assistant" as const, content: text };
    return { text, history: [...previous, user, assistant] };
  }
  throw new Error("INCOMPLETE");
}
