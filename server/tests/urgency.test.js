import { describe, test, expect } from "@jest/globals";
import { calcUrgency } from "../src/utils/urgency.js";

const now = new Date("2026-12-17T10:00:00Z"); 
const inDays = (d) => new Date(now.getTime() + d * 86400000);
const task = (type, days, status = "pending") => ({ type, dueDate: inDays(days), status });

describe("calcUrgency", () => {
  test("closer deadline scores higher", () => {
    expect(calcUrgency(task("exam", 1), now).score).toBeGreaterThan(
      calcUrgency(task("exam", 3), now).score
    );
  });

  test("exam outranks assignment at the same deadline", () => {
    expect(calcUrgency(task("exam", 2), now).score).toBeGreaterThan(
      calcUrgency(task("assignment", 2), now).score
    );
  });

  test("overdue task scores double a task due tomorrow", () => {
    const overdue = calcUrgency(task("exam", -2), now);
    expect(overdue.daysLeft).toBeLessThanOrEqual(0);
    expect(overdue.score).toBe(6); // 3 / 0.5
    expect(calcUrgency(task("exam", 1), now).score).toBe(3); // 3 / 1
  });

  test("done tasks score 0", () => {
    expect(calcUrgency(task("exam", 1, "done"), now).score).toBe(0);
  });
});