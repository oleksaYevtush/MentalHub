import { expect, test } from "vitest";
import { calculateStressLevel } from "../src/utils/calculateStress";

test("score boundaries for ten responses", () => {
  for (const [sum, level] of [[0,"low"], [13,"low"], [14,"medium"], [26,"medium"], [27,"high"], [40,"high"]]) {
    const answers = Array.from({ length: 10 }, (_, i) => Math.min(4, Math.max(0, sum - 4 * i)));
    expect(calculateStressLevel(answers).level).toBe(level);
  }
});

test("incomplete and invalid answers have no score", () => {
  for (const value of [null, [], [4], Array(10), ...[-1, 5, 1.5, NaN, "2"].map(x => Array(10).fill(x))]) {
    expect(calculateStressLevel(value)).toBeNull();
  }
});
