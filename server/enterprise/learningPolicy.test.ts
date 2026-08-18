import { describe, expect, it } from "vitest";
import { scoreKnowledgeCheck } from "./learningPolicy";

describe("learning knowledge checks", () => {
  it("calculates a percentage from server-held correct answers", () => {
    expect(scoreKnowledgeCheck([1, 0, 2], [1, 0, 2])).toBe(100);
    expect(scoreKnowledgeCheck([1, 0, 2], [1, 2, 2])).toBe(67);
  });

  it("fails closed when a response is incomplete", () => {
    expect(scoreKnowledgeCheck([1, 0], [1])).toBe(0);
  });
});
