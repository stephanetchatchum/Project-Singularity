import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { Play, Check, Hammer, Trophy } from "lucide-react";
import { lessonsInOrder } from "../lessons/registry";
import { db } from "../data/db";
import { PROJECTS, PROJECTS_BY_LEVEL } from "../data/projects";
import { SPECS } from "../specs/specs";
import { SPEC_ISSUES } from "../data/specIssues";
import { JourneyMap } from "../components/JourneyMap";
import { RevisitCard } from "../components/RevisitCard";

/** Mission control: one session to press play on, one build step, and the path. */
export function Dashboard() {
  const states = useLiveQuery(() => db.projectState.toArray(), []);
  const stages = useLiveQuery(() => db.stageState.toArray(), []);
  const runs = useLiveQuery(() => db.lessonRuns.toArray(), []);
  const lastWin = useLiveQuery(
    () =>
      db.evidence
        .orderBy("updatedAt")
        .reverse()
        .filter((e) => e.passed)
        .first(),
    [],
  );

  const lessons = lessonsInOrder();
  const next = lessons.find((l) => !runs?.some((r) => r.lessonId === l.id)) ?? lessons[0];
  const nextDone = runs?.some((r) => r.lessonId === next.id);
  const nextProject = PROJECTS.find((p) => p.id === next.projectId)!;
  const openIssues = SPEC_ISSUES.filter((i) => i.status === "open");

  // Next build step: the easiest project not completed, its first stage not done.
  const isDone = (pid: string, sid: string) =>
    (stages ?? []).some((s) => s.projectId === pid && s.stageId === sid && s.status === "done");
  const buildProject = PROJECTS_BY_LEVEL.find(
    (p) => states?.find((s) => s.id === p.id)?.status !== "completed",
  );
  const buildStage =
    buildProject && SPECS[buildProject.id].stages.find((s) => !isDone(buildProject.id, s.id));

  return (
    <div className="stack">
      <header className="stack-sm">
        <span className="eyebrow">Mission control</span>
        <h1>Good to see you, Stephane.</h1>
      </header>

      <section className="panel mission">
        <div className="stack-sm">
          <span className="eyebrow">
            Next session · Level {nextProject.level} · {next.prepares}
          </span>
          <h2>{next.title}</h2>
          <p className="muted">{next.minutes} min listening, then one small task.</p>
          {nextDone && (
            <span className="ok-text small">
              <Check size={14} aria-hidden="true" /> All lessons done. Replay any from the Studio.
            </span>
          )}
        </div>
        <Link to={`/studio/${next.id}?play=1`} className="button primary start-btn">
          <Play size={18} aria-hidden="true" /> {nextDone ? "Play again" : "Start session"}
        </Link>
      </section>

      <div className="grid-2">
        {buildProject && buildStage && (
          <section className="panel stack-sm">
            <span className="eyebrow">
              <Hammer size={12} aria-hidden="true" /> Next build step · Level {buildProject.level}
            </span>
            <h3>
              P{buildProject.number} · {buildProject.stageUnit === "phase" ? "Phase" : "Stage"}{" "}
              {buildStage.id}: {buildStage.title}
            </h3>
            {buildStage.doneWhen && <p className="small muted">Done when: {buildStage.doneWhen}</p>}
            <Link to={`/projects/${buildProject.id}`} className="small-link">
              Open the roadmap
            </Link>
          </section>
        )}
        <section className="panel stack-sm">
          <span className="eyebrow">
            <Trophy size={12} aria-hidden="true" /> Latest milestone
          </span>
          {lastWin ? (
            <p className="small">
              P{PROJECTS.find((p) => p.id === lastWin.projectId)?.number} · stage {lastWin.stageId}{" "}
              verified on {new Date(lastWin.updatedAt).toLocaleDateString()}.
            </p>
          ) : (
            <p className="small muted">None yet. Your first verified stage shows up here.</p>
          )}
          <Link to="/progress" className="small-link">
            See all progress
          </Link>
        </section>
      </div>

      <section className="panel stack-sm journey-panel">
        <div className="row-between">
          <span className="eyebrow">Your journey · easiest first</span>
          <Link to="/projects" className="small-link">
            Open library
          </Link>
        </div>
        {states ? <JourneyMap states={states} /> : <p className="muted">Loading…</p>}
      </section>

      <div className="grid-2">
        <RevisitCard />
        <section className="panel stack-sm">
          <span className="eyebrow">Needs your decision · {openIssues.length}</span>
          <ul className="issue-list">
            {openIssues.map((i) => (
              <li key={i.id}>
                <span className="mono small issue-id">{i.location}</span>
                <p className="small">{i.summary}</p>
              </li>
            ))}
          </ul>
          <p className="muted small">The original specs stay unchanged until you decide.</p>
        </section>
      </div>
    </div>
  );
}
