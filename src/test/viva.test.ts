import { describe, expect, it } from "vitest";
import { DEMO_BANK, nextLevel, pickDemoQuestion, scoreDemoAnswer, demoTurn, TOTAL_QUESTIONS } from "../lib/viva";

const q = DEMO_BANK.dsa[0]!;
describe("demo rubric", () => {
  it("scores full concept coverage as 10", () => {
    expect(scoreDemoAnswer(q, "A stack is LIFO, a queue is FIFO; we push and pop.").conceptual).toBe(10);
  });
  it("scores an empty answer 0 and lists missing concepts", () => {
    const r = scoreDemoAnswer(q, "");
    expect(r.conceptual).toBe(0);
    expect(r.missing.length).toBe(3);
  });
  it("adapts difficulty up on strong and down on weak answers", () => {
    expect(nextLevel(1, 8)).toBe(2);
    expect(nextLevel(2, 2)).toBe(1);
    expect(nextLevel(3, 9)).toBe(3);
  });
  it("keeps scores of 4 through 6 at the current level", () => {
    expect(nextLevel(2, 3)).toBe(1);
    expect(nextLevel(2, 4)).toBe(2);
    expect(nextLevel(2, 6)).toBe(2);
    expect(nextLevel(2, 7)).toBe(3);
  });
  it("never repeats a question", () => {
    const next = pickDemoQuestion("dsa", 1, [q.text]);
    expect(next?.text).not.toBe(q.text);
  });
  it("ends after five questions", () => {
    expect(demoTurn("dsa", q, "lifo", [], TOTAL_QUESTIONS - 1).nextQuestion).toBeNull();
  });
});
