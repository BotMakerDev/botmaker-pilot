import type { RunEntry, RunStatusInfo, StatusCard } from "./types";

/** Whether a run waits on you: a card in its amber state, or an open question. */
export function waiting(info: RunStatusInfo | undefined): boolean {
  return !!info && (info.ask !== null || info.cards.some((card) => card.waits));
}

/** The card a small surface shows: the first waiting one, else the first. */
export function leadCard(info: RunStatusInfo | undefined): StatusCard | null {
  if (!info || info.cards.length === 0) return null;
  return info.cards.find((card) => card.waits) ?? info.cards[0];
}

/** A card's progress as "2 / 5", or "" for none. */
export function progress(card: StatusCard): string {
  return card.total > 0 ? `${card.done} / ${card.total}` : "";
}

/** The runs, those waiting on you first, each part keeping the host's order. */
export function waitingFirst(runs: RunEntry[], statuses: Record<string, RunStatusInfo>): RunEntry[] {
  return [
    ...runs.filter((run) => waiting(statuses[run.id])),
    ...runs.filter((run) => !waiting(statuses[run.id])),
  ];
}

/** How a question is answered; a kind this phone does not know is asked as text. */
export type AnswerKind = "text" | "number" | "whole" | "yes-no" | "choice";

export function answerKind(kind: string): AnswerKind {
  return kind === "number" || kind === "whole" || kind === "yes-no" || kind === "choice" ? kind : "text";
}

/** Whether `value` answers a question of `kind`: a number for "number", a whole number for "whole". */
export function answers(kind: AnswerKind, value: string): boolean {
  const text = value.trim();
  if (kind === "number") return text !== "" && Number.isFinite(Number(text));
  if (kind === "whole") return /^-?\d+$/.test(text);
  return text !== "";
}

/** The status the shown run has: by its id, or the open project's own ("") when none is shown. */
export function statusOf(statuses: Record<string, RunStatusInfo>, shown: string | null): RunStatusInfo | undefined {
  return statuses[shown ?? ""];
}
