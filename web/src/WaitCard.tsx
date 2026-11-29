import { useEffect, useState } from "react";
import type { RunAsk, RunStatusInfo, StatusCard } from "./types";
import { answerKind, answers, leadCard, progress, waiting } from "./status";

/** How long an answer's buttons stay off before the ask, still open, may be answered again. */
export const RETRY_MS = 4000;

interface Props {
  info: RunStatusInfo;
  onAnswer: (ask: number, value: string) => void;
}

/**
 * The shown run's card while it waits on you: the plugin's headline, its picture (the number to tap), progress and
 * facts, and the run's question with its answer. Amber, over the top of the picture, as Studio's waits bar.
 */
export function WaitCard({ info, onAnswer }: Props) {
  const card = leadCard(info);
  if (!waiting(info)) return null;
  return (
    <div className="wait-card" role="status">
      {card && <Card card={card} />}
      {!card && info.ask && <p className="wait-headline">⏳ {info.ask.prompt}</p>}
      {info.ask && <Answer key={info.ask.id} ask={info.ask} onAnswer={onAnswer} />}
    </div>
  );
}

/** One plugin's card, as the Overview's tile and the wait card show it. */
export function Card({ card, small = false }: { card: StatusCard; small?: boolean }) {
  const done = progress(card);
  return (
    <div className={`card${card.waits ? " waits" : ""}${small ? " small" : ""}`}>
      <p className="wait-headline">{card.waits ? "⏳ " : ""}{card.headline}</p>
      {card.picture && (
        <img
          className="card-picture"
          src={`data:${card.picture.mime};base64,${card.picture.data}`}
          alt={card.picture.caption || card.headline}
        />
      )}
      {!small && (done || card.facts.length > 0) && (
        <p className="card-facts">
          {[done, ...card.facts.map((fact) => (fact.value ? `${fact.name}: ${fact.value}` : fact.name))]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
    </div>
  );
}

function Answer({ ask, onAnswer }: { ask: RunAsk; onAnswer: (ask: number, value: string) => void }) {
  const kind = answerKind(ask.kind);
  const [value, setValue] = useState("");
  const [sent, setSent] = useState(false);
  // A taken answer closes the ask, which unmounts this; one refused leaves it open, so it may be answered again.
  useEffect(() => {
    if (!sent) return;
    const timer = window.setTimeout(() => setSent(false), RETRY_MS);
    return () => window.clearTimeout(timer);
  }, [sent]);
  const send = (answer: string) => {
    if (sent) return;
    setSent(true);
    onAnswer(ask.id, answer);
  };
  const prompt = <p className="ask-prompt">{ask.prompt}</p>;
  if (kind === "yes-no") {
    return (
      <div className="answer">
        {prompt}
        <button disabled={sent} onClick={() => send("true")}>Yes</button>
        <button disabled={sent} onClick={() => send("false")}>No</button>
      </div>
    );
  }
  if (kind === "choice") {
    return (
      <div className="answer">
        {prompt}
        {ask.choices.map((choice) => (
          <button key={choice} disabled={sent} onClick={() => send(choice)}>{choice}</button>
        ))}
      </div>
    );
  }
  const ok = answers(kind, value);
  return (
    <form
      className="answer"
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) send(value.trim());
      }}
    >
      {prompt}
      <input
        value={value}
        inputMode={kind === "text" ? "text" : kind === "whole" ? "numeric" : "decimal"}
        onChange={(e) => setValue(e.target.value)}
        disabled={sent}
        aria-label={ask.prompt}
      />
      <button type="submit" disabled={sent || !ok}>Answer</button>
    </form>
  );
}
