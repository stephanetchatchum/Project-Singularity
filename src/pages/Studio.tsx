import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Play, Check, ShieldCheck, FlaskConical } from "lucide-react";
import { lessonsInOrder } from "../lessons/registry";
import { PROJECTS_BY_LEVEL } from "../data/projects";
import { db } from "../data/db";

/** Lessons grouped by project, easiest project first. One tap starts a session. */
export function Studio() {
  const runs = useLiveQuery(() => db.lessonRuns.toArray(), []);
  const lessons = lessonsInOrder();
  const next = lessons.find((l) => !runs?.some((r) => r.lessonId === l.id));

  return (
    <div className="stack">
      <header className="stack-sm">
        <span className="eyebrow">Learning studio</span>
        <h1>Listen, watch, try.</h1>
        <p className="muted">
          {lessons.length} lessons, about 4 minutes each, easiest project first.
        </p>
      </header>
      {PROJECTS_BY_LEVEL.map((p) => {
        const mine = lessons.filter((l) => l.projectId === p.id);
        if (mine.length === 0) return null;
        return (
          <section key={p.id} className="stack-sm">
            <span className="eyebrow">
              Level {p.level} · P{p.number} {p.title}
            </span>
            <ul className="lesson-list stack-sm">
              {mine.map((l) => {
                const done = runs?.some((r) => r.lessonId === l.id);
                const isNext = next?.id === l.id;
                return (
                  <li key={l.id} className={`panel lesson-row ${isNext ? "is-next" : ""}`}>
                    <div className="stack-xs">
                      <span className="eyebrow">
                        {l.prepares} · {l.minutes} min{isNext ? " · next" : ""}
                      </span>
                      <h3>{l.title}</h3>
                      <span
                        className={`small ${l.demoKind === "validated" ? "ok-text" : "warn-text"}`}
                      >
                        {l.demoKind === "validated" ? (
                          <ShieldCheck size={13} aria-hidden="true" />
                        ) : (
                          <FlaskConical size={13} aria-hidden="true" />
                        )}{" "}
                        {l.demoKind === "validated" ? "Validated demonstration" : "Illustration"}
                        {done && (
                          <span className="ok-text">
                            {" "}
                            · <Check size={13} aria-hidden="true" /> completed
                          </span>
                        )}
                      </span>
                    </div>
                    <Link
                      to={`/studio/${l.id}?play=1`}
                      className={`button ${isNext || !done ? "primary" : ""}`}
                    >
                      <Play size={16} aria-hidden="true" /> {done ? "Play again" : "Start"}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
