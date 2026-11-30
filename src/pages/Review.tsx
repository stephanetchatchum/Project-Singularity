import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Check, Lightbulb, RotateCw, Sparkles, Volume2, X } from "lucide-react";
import { db, type ReviewCard } from "../data/db";
import { dueCards, outcomeFrom, rateCard, type Outcome } from "../review/review";
import { findLesson } from "../lessons/registry";
import { CHECKS } from "../lessons/checks";
import { parseAngle } from "../lessons/answers";
import { parseNumber } from "../progress/evidence";
import { PROJECTS } from "../data/projects";
import type { Lesson, Task } from "../lessons/types";
import { player } from "../audio/player";

/** Spaced review: due questions one at a time, rated by how the answer goes. */
export function Review() {
  const [queue, setQueue] = useState<ReviewCard[] | null>(null);
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState<Outcome[]>([]);
  const total = useLiveQuery(() => db.reviewCards.count(), []);
  const nextDue = useLiveQuery(() => db.reviewCards.orderBy("dueAt").first(), []);

  useEffect(() => {
    dueCards().then(setQueue);
  }, []);

  if (queue === null) return <p className="muted">Loading…</p>;
  const card = queue[index];

  return (
    <div className="stack review">
      <header className="stack-sm">
        <span className="eyebrow">Review</span>
        <h1>Bring it back before it fades.</h1>
        <p className="muted">
          {queue.length > 0
            ? `${Math.min(index + 1, queue.length)} of ${queue.length} due now · ${total ?? 0} questions in your deck`
            : `${total ?? 0} questions in your deck`}
        </p>
      </header>

      {card ? (
        <ReviewQuestion
          key={card.id}
          card={card}
          onDone={async (o) => {
            await rateCard(card.id, o);
            setDone((d) => [...d, o]);
            setIndex((i) => i + 1);
          }}
        />
      ) : (
        <section className="panel stack-sm">
          {done.length > 0 ? (
            <>
              <span className="eyebrow">Session complete</span>
              <p>
                {done.length} reviewed · {done.filter((o) => o === "good" || o === "easy").length}{" "}
                right first time · {done.filter((o) => o === "again").length} to see again soon
              </p>
            </>
          ) : (
            <span className="eyebrow">Nothing due</span>
          )}
          <p className="small muted">
            {total
              ? `Next question comes back ${nextDue ? new Date(nextDue.dueAt).toLocaleString() : "later"}.`
              : "Finish a lesson, and its questions come back here, spaced out over days."}
          </p>
          <div className="row">
            <Link to="/studio" className="button">
              Go to the studio
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

function ReviewQuestion({ card, onDone }: { card: ReviewCard; onDone: (o: Outcome) => void }) {
  const lesson = findLesson(card.lessonId) as Lesson;
  const task = lesson.tasks.find((t) => t.id === card.taskId) as Task;
  const project = PROJECTS.find((p) => p.id === lesson.projectId)!;
  const [attempts, setAttempts] = useState(0);
  const [hints, setHints] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [solved, setSolved] = useState(false);
  const [raw, setRaw] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [gaveUp, setGaveUp] = useState(false);
  const expected = useMemo(() => {
    if (task.kind !== "number") return 0;
    const vals = {
      ...lesson.sceneDefaults,
      ...lesson.explore.set,
      [lesson.explore.param]: lesson.explore.start,
    };
    return CHECKS[task.check](vals);
  }, [lesson, task]);

  const say = (key: string, text: string) =>
    void player.read(lesson.id, { key, text }, `Review · ${lesson.title}`);

  const answer = (ok: boolean, text: string, key: string) => {
    setAttempts((a) => a + 1);
    setFeedback({ ok, text });
    if (ok) setSolved(true);
    say(key, text);
  };

  const checkNumber = () => {
    const v = task.kind === "number" && task.parse === "angle" ? parseAngle(raw) : parseNumber(raw);
    if (v === null || task.kind !== "number") {
      setFeedback({ ok: false, text: "Type a number first." });
      return;
    }
    if (Math.abs(v - expected) <= task.tolerance) answer(true, task.explain, `${task.id}.explain`);
    else if (v < expected) answer(false, task.tooLow, `${task.id}.tooLow`);
    else answer(false, task.tooHigh, `${task.id}.tooHigh`);
  };

  // Rating: right first time → good; after a hint or retry → hard; gave up → again.
  const outcome: Outcome = gaveUp ? "again" : solved ? outcomeFrom(attempts, hints, true) : "again";

  return (
    <section className="panel stack-sm review-card">
      <div className="row-between">
        <span className="eyebrow">
          Level {project.level} · {lesson.title}
        </span>
        <span className="mono small muted">
          reviewed {card.reviews}× · {card.lapses} slips
        </span>
      </div>
      <p className="review-prompt">{task.prompt}</p>
      <div>
        <button
          className="icon-text listen-btn"
          onClick={() => say(`${task.id}.prompt`, task.prompt)}
        >
          <Volume2 size={15} aria-hidden="true" /> Listen
        </button>
      </div>

      {task.kind === "choice" ? (
        <div className="options">
          {task.options.map((o) => {
            const state = picked === o.id ? (o.id === task.correct ? "right" : "wrong") : "";
            return (
              <button
                key={o.id}
                className={`option ${state}`}
                disabled={solved}
                onClick={() => {
                  setPicked(o.id);
                  if (o.id === task.correct) answer(true, task.explain, `${task.id}.explain`);
                  else answer(false, task.why[o.id], `${task.id}.why.${o.id}`);
                }}
              >
                {state === "right" && <Check size={16} aria-hidden="true" />}
                {state === "wrong" && <X size={16} aria-hidden="true" />}
                {o.text}
              </button>
            );
          })}
        </div>
      ) : (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            checkNumber();
          }}
        >
          <input
            className="num-input mono"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            disabled={solved}
            aria-label={`Answer${task.unit ? ` in ${task.unit}` : ""}`}
            placeholder="your answer"
          />
          <span className="mono small muted">{task.unit}</span>
          <button type="submit" disabled={solved}>
            Check
          </button>
        </form>
      )}

      {feedback && (
        <p className={`small ${feedback.ok ? "ok-text" : "warn-text"}`} role="status">
          {feedback.text}
        </p>
      )}
      {task.hints.slice(0, hints).map((h, i) => (
        <p key={i} className="hint small">
          <Lightbulb size={14} aria-hidden="true" /> {h}
        </p>
      ))}

      <div className="row">
        {!solved && hints < task.hints.length && (
          <button
            className="icon-text ghost"
            onClick={() => {
              setHints(hints + 1);
              say(`${task.id}.hint.${hints}`, task.hints[hints]);
            }}
          >
            <Lightbulb size={16} aria-hidden="true" /> {hints === 0 ? "Hint" : "Smaller hint"}
          </button>
        )}
        {solved ? (
          <>
            <button className="primary icon-text" onClick={() => onDone(outcome)}>
              Next {outcome === "hard" ? "(it comes back sooner)" : ""}
            </button>
            {outcome === "good" && (
              <button className="icon-text" onClick={() => onDone("easy")}>
                <Sparkles size={15} aria-hidden="true" /> That was easy
              </button>
            )}
          </>
        ) : (
          attempts >= 2 && (
            <button
              className="icon-text"
              onClick={() => {
                setFeedback({ ok: true, text: task.explain });
                say(`${task.id}.explain`, task.explain);
                setSolved(true);
                setGaveUp(true);
              }}
            >
              <RotateCw size={15} aria-hidden="true" /> Show me, and bring it back soon
            </button>
          )
        )}
      </div>
    </section>
  );
}
