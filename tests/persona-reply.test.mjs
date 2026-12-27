import test from "node:test";
import assert from "node:assert/strict";
import { isFragment, generatePersonaReply } from "../src/lib/persona-reply.ts";
import { chatHistoryFor } from "../src/lib/persona-chat.ts";
import { personaSystemPrompt } from "../src/config/persona.ts";

const dinner = "오늘 저녁 메뉴로 햄버거가 나을까 피자가 나을까?";
const previous = [
  { role: "user", content: "오늘 시험 끝났어" },
  { role: "assistant", content: "고생했네 ㅋㅋ" },
];

function simulate(question, replies, controller = new AbortController(), history = previous) {
  const calls = [], events = [];
  const engine = {
    async generate(messages, signal, stream, grammar) {
      const [text, finishReason = "stop"] = replies[calls.length];
      calls.push({ messages, grammar });
      assert.equal(signal, controller.signal);
      if (text instanceof Error) throw text;
      if (text) stream(text);
      return { text, finishReason };
    },
  };
  const result = generatePersonaReply(engine, question, history, controller.signal,
    (text) => events.push(text), () => events.push("retry"));
  return { calls, events, result };
}

test("distinguishes unfinished replies from informal but complete responses", () => {
  for (const t of ["내일 시험이라", "나 근데", "아니 그게...", "ㅇㅇ\n근데 ㅋㅋ", "일단 안되는데\n아니면", "하려고 했는데", "왜냐면", "내 생각엔", "그래서…"])
    assert.equal(isFragment("오늘 저녁 뭐 먹을까?", t), true, t);
  for (const t of ["왜?", "ㅇㅇ", "ㅇㅋ", "ㄱㄱ", "헐", "고생했네 ㅋㅋ", "ㅋㅋㅋ", "몰라", "피자", "난 피자가 나은데?", "내일 시험이라 일찍 잘래"])
    assert.equal(isFragment("뭐해?", t), false, t);
  assert.equal(isFragment("왜?", "내일 시험이라"), false);
});

test("the original meal question uses only its own options, with no previous exam context", async () => {
  const { calls, result } = simulate(dinner, [["난 피자 ㅋㅋ"]]);
  const { text, history } = await result;
  assert.equal(text, "난 피자 ㅋㅋ");
  assert.match(calls[0].grammar, /햄버거.*피자/);
  assert.equal(calls[0].messages.length, 2);
  assert.match(calls[0].messages[0].content, /반말.*결론/);
  assert.deepEqual(chatHistoryFor("왜?", history), history);
  assert.deepEqual(chatHistoryFor("오늘 발표 잘했어", previous), []);
});

test("retry streams into the same turn and never passes the fragment back as history", async () => {
  const { calls, events, result } = simulate("근데 지금 뭐 해?", [["나 근데"], ["지금 밥 먹는 중 ㅋㅋ"]]);
  const { text, history } = await result;
  assert.equal(text, "지금 밥 먹는 중 ㅋㅋ");
  assert.deepEqual(events, ["나 근데", "retry", text]);
  assert.deepEqual(calls[0].messages.slice(1), calls[1].messages.slice(1));
  assert.equal(calls[0].messages[0].content, personaSystemPrompt);
  assert.notEqual(calls[0].messages[0].content, calls[1].messages[0].content);
  assert.equal(history.length, previous.length + 2);
  assert.equal(history.at(-1).content, text);
  assert.ok(!history.some(m => m.content === "나 근데"));
});

test("a request for the reason keeps a free explanation after the selected option", async () => {
  const { calls, result } = simulate(dinner + " 이유도 알려줘", [["난 피자. 나눠 먹기 좋아서"]]);
  assert.match((await result).text, /나눠 먹기/);
  assert.match(calls[0].grammar, /햄버거.*피자.*가-힣/);
  const comparison = simulate("햄버거랑 피자의 장단점 비교해 줘", [["햄버거는 먹기 편하고 피자는 나눠 먹기 좋지"]]);
  await comparison.result;
  assert.equal(comparison.calls[0].grammar, undefined);
});

test("reason follow-ups preserve only the previous selection, even after another why", async () => {
  const { history } = await simulate(dinner, [["난 피자 ㅋㅋ"]]).result;
  for (const question of ["왜?", "이유는?", "이유도 알려줘", "이유가 뭐야?"]) {
    const first = simulate(question, [["피자. 햄버거보다 나눠 먹기 좋아서"]], undefined, history);
    const answer = await first.result;
    assert.deepEqual(first.calls[0].messages.slice(1, -1), history);
    assert.match(first.calls[0].grammar, /"피자"/);
    assert.doesNotMatch(first.calls[0].grammar, /햄버거/);
    const second = simulate("이유도 알려줘", [["피자\n같이 먹기 편해"]], undefined, answer.history);
    await second.result;
    assert.match(second.calls[0].grammar, /"피자"/);
    assert.doesNotMatch(second.calls[0].grammar, /햄버거/);
  }
});

test("a reason needs more than laughter or an unfinished conjunction", async () => {
  const { history } = await simulate(dinner + " 이유도 알려줘", [["피자. 나눠 먹기 좋아서"]]).result;
  for (const bad of ["피자. ㅋㅋ", "피자 ㅋㅋ", "피자. 아니면", "피자. 편하고 아니면 ㅋㅋ", "피자\n맛있고", "피자. 그게 뭐야", "난 피자\n너는 햄버거", "피자. 피자 ㅋㅋ", "피자\n왜케 좋아해"]) {
    const { calls, result } = simulate("왜?", [[bad], ["피자 ㅋㅋ 그게 더 나눠 먹기 좋아서 ㅋㅋ"]], undefined, history);
    assert.equal((await result).text, "피자 ㅋㅋ 그게 더 나눠 먹기 좋아서 ㅋㅋ");
    assert.match(calls[1].grammar, /그게 더 /);
    assert.equal(calls.length, 2);
    assert.doesNotMatch(calls[0].grammar, /햄버거/);
  }
});

test("length, empty and missing choice are retried once, never silently accepted", async () => {
  for (const first of [[""], ["피자", "length"], ["내일 시험이라"], ["헐"]]) {
    const { result, calls } = simulate(dinner, [first, ["난 햄버거"]]);
    assert.equal((await result).text, "난 햄버거");
    assert.equal(calls.length, 2);
    assert.equal(calls[0].grammar, calls[1].grammar);
  }
  const { result, calls } = simulate("뭐 먹지?", [["나 근데"], ["오늘 시험이라"]]);
  await assert.rejects(result, /INCOMPLETE/);
  assert.equal(calls.length, 2);
});

test("cancelling, filtering and runtime errors do not trigger another generation", async () => {
  const controller = new AbortController();
  const pending = simulate(dinner, [["나 근데"]], controller);
  controller.abort();
  await assert.rejects(pending.result, { name: "AbortError" });
  assert.equal(pending.calls.length, 1);
  for (const first of [["", "content_filter"], [new Error("runtime")]]) {
    const { calls, result } = simulate(dinner, [first]);
    await assert.rejects(result, /INCOMPLETE|runtime/);
    assert.equal(calls.length, 1);
  }
});
