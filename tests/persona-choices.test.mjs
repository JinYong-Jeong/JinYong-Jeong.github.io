import assert from "node:assert/strict";
import test from "node:test";
import { choiceGrammar, explainedChoices, offeredChoices } from "../src/lib/persona-chat.ts";

test("preference questions extract only the offered names", () => {
  for (const q of [
    "오늘 저녁 메뉴로 햄버거가 나을까 피자가 나을까?",
    "햄버거가 좋을까 아니면 피자가 좋을까?",
    "햄버거랑 피자 중 뭐 먹을까?",
    "햄버거랑 피자 둘 중에 뭐가 나을까?",
    "햄버거랑 피자중에 뭐 먹고 싶어?",
    "햄버거 vs 피자 뭐가 더 좋아?",
    "햄버거가 나아 피자가 나아?",
    "오늘 저녁에 햄버거 먹을까 피자 먹을까?",
    "햄버거를 먹을까요, 아님 피자를 먹을까요?",
    "오늘은 점심으로 햄버거가 더 나을까? 피자가 더 나을까?",
  ]) assert.deepEqual(offeredChoices(q), ["햄버거", "피자"], q);
  assert.deepEqual(offeredChoices("짜장면이 나을까? 짬뽕이 나을까?"), ["짜장면", "짬뽕"]);
  assert.deepEqual(offeredChoices("떡볶이 좋을까 갈비 좋을까?"), ["떡볶이", "갈비"]);
  assert.deepEqual(offeredChoices("점심으로 제육볶음 vs 김치찌개"), ["제육볶음", "김치찌개"]);
  assert.deepEqual(offeredChoices("고양이랑 강아지 중에 뭐가 좋아?"), ["고양이", "강아지"]);
  assert.deepEqual(offeredChoices("떡볶이랑 순대 중에 하나 골라"), ["떡볶이", "순대"]);
  assert.deepEqual(offeredChoices("짜장면이랑 짬뽕 중에 뭐 먹을까?"), ["짜장면", "짬뽕"]);
  assert.deepEqual(offeredChoices("사과vs배"), ["사과", "배"]);
  assert.deepEqual(offeredChoices("사과 vs 배 중 뭐가 좋아?"), ["사과", "배"]);
  assert.deepEqual(offeredChoices("A VS. B"), ["A", "B"]);
});

test("explanations, factual comparisons, ambiguous or unrelated questions stay open-ended", () => {
  for (const q of [
    "햄버거가 나을까 피자가 나을까? 이유도 설명해 줘",
    "햄버거랑 피자 중 뭐가 더 좋은지 비교해 줘",
    "짜장면 vs 짬뽕 장단점", "달과 지구 중 뭐가 더 커?",
    "오늘 저녁에 뭐 먹을까?", "햄버거 먹을까 피자 살까?",
    "내가 먹을까 네가 먹을까?", "그냥 먹을까 안 먹을까?",
    "뭐가 좋을까? 피자가 좋을까?", "피자 먹을까 피자 먹을까?", "오늘 발표 끝났어",
  ]) assert.deepEqual(offeredChoices(q), [], q);
});

test("additional requests cannot be answered with just a name", () => {
  for (const q of [
    "A랑 B 중 뭐가 더 좋은지 자세히 알려줘",
    "햄버거랑 피자 중 뭐가 더 좋은지 근거도 알려 줘",
    "사과랑 배 중에 뭐가 좋아? 맛도 알려 줘",
    "사과랑 배 중에 뭐가 좋아 가격도 알려줘",
    "햄버거가 나을까 피자가 나을까? 이유도 자세히 설명해줘",
  ]) {
    assert.deepEqual(offeredChoices(q), [], q);
    assert.deepEqual(explainedChoices(q), [], q);
  }
});

test("the grammar allows a natural reason opener and no fixed 지 ending", () => {
  const choices = ["짜장면", "짬뽕"];
  const grammar = choiceGrammar(choices, true);
  assert.ok(grammar.endsWith(String.raw`(". " | "\n" | " ㅋㅋ ") [가-힣] [^?？\n]+`));
  assert.doesNotMatch(grammar, /"지 ?"/);
  assert.doesNotMatch(choiceGrammar(choices), /"지 ?"/);
});
