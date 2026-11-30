import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { RotateCw } from "lucide-react";
import { db } from "../data/db";
import { findLesson } from "../lessons/registry";

/** Concepts to revisit: questions due for spaced review, the slippery ones first. */
export function RevisitCard() {
  // The query reads the clock itself, so render stays pure.
  const data = useLiveQuery(
    async () => ({ cards: await db.reviewCards.toArray(), now: Date.now() }),
    [],
  );
  const cards = data?.cards;
  const due = (cards ?? []).filter((c) => c.dueAt <= (data?.now ?? 0) && findLesson(c.lessonId));
  const slippery = [...(cards ?? [])]
    .filter((c) => c.lapses > 0 || c.lastOutcome === "again" || c.lastOutcome === "hard")
    .sort((a, b) => b.lapses - a.lapses)
    .slice(0, 3);
  return (
    <section className="panel stack-sm">
      <span className="eyebrow">Concepts to revisit</span>
      {!cards || cards.length === 0 ? (
        <p className="small muted">
          None yet. Questions from finished lessons come back here, spaced out over days.
        </p>
      ) : (
        <>
          <p className="small">
            {due.length > 0
              ? `${due.length} question${due.length === 1 ? "" : "s"} due now.`
              : "Nothing due right now."}
          </p>
          {slippery.length > 0 && (
            <ul className="small muted revisit-list">
              {slippery.map((c) => (
                <li key={c.id}>
                  {findLesson(c.lessonId)?.title} · question {c.taskId.replace("t", "")}
                </li>
              ))}
            </ul>
          )}
          {due.length > 0 && (
            <Link to="/review" className="button primary start-btn small-start">
              <RotateCw size={15} aria-hidden="true" /> Review {due.length} now
            </Link>
          )}
        </>
      )}
    </section>
  );
}
