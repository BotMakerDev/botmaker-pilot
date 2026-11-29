import { describe, expect, test } from "vitest";
import { answerKind, answers, leadCard, progress, statusOf, waiting, waitingFirst } from "./status";
import type { RunEntry, RunStatusInfo, StatusCard } from "./types";

const card = (headline: string, waits: boolean, done = 0, total = 0): StatusCard =>
  ({ plugin: "p", headline, done, total, facts: [], picture: null, waits });

const run = (id: string): RunEntry => ({ id, bot: "Farm", state: "running", startedMillis: 0 });

describe("a run's status on the phone", () => {
  test("a run waits when a card is amber or a question is open", () => {
    expect(waiting(undefined)).toBe(false);
    expect(waiting({ cards: [card("Farming", false)], ask: null })).toBe(false);
    expect(waiting({ cards: [card("Tap 64", true)], ask: null })).toBe(true);
    expect(waiting({ cards: [], ask: { id: 1, kind: "text", prompt: "Code?", choices: [] } })).toBe(true);
  });

  test("the waiting card leads", () => {
    const info: RunStatusInfo = { cards: [card("Farming", false), card("Tap 64", true)], ask: null };
    expect(leadCard(info)?.headline).toBe("Tap 64");
    expect(leadCard({ cards: [], ask: null })).toBeNull();
  });

  test("progress shows only when there is a total", () => {
    expect(progress(card("a", false, 2, 5))).toBe("2 / 5");
    expect(progress(card("a", false))).toBe("");
  });

  test("waiting runs come first and each part keeps the host's order", () => {
    const statuses = { r3: { cards: [card("Tap", true)], ask: null } };
    expect(waitingFirst([run("r1"), run("r2"), run("r3")], statuses).map((r) => r.id)).toEqual(["r3", "r1", "r2"]);
  });

  test("an unknown kind is asked as text, and a number must be one", () => {
    expect(answerKind("captcha")).toBe("text");
    expect(answers("number", "6.4")).toBe(true);
    expect(answers("number", "six")).toBe(false);
    expect(answers("whole", "64")).toBe(true);
    expect(answers("whole", "6.4")).toBe(false);
    expect(answers("text", "  ")).toBe(false);
  });

  test("with no run shown, the open project's own status is the one under \"\"", () => {
    const own = { cards: [card("Waiting", true)], ask: null };
    expect(statusOf({ "": own }, null)).toBe(own);
    expect(statusOf({ "": own }, "r1")).toBeUndefined();
  });
});
