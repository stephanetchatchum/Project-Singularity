import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { Play, Check, Hammer, Trophy, ArrowRight } from "lucide-react";
import { lessonsInOrder } from "../lessons/registry";
import { db } from "../data/db";
import { PROJECTS, PROJECTS_BY_LEVEL } from "../data/projects";
import { SPEC_ISSUES } from "../data/specIssues";
import { JourneyMap } from "../components/JourneyMap";
import { RevisitCard } from "../components/RevisitCard";
import { nextLesson } from "../progress/focus";
import { ProjectPicker } from "../components/ProjectPicker";
import { useFocusProject } from "../data/focus";
import { buildGuide, nextPosition } from "../build/guide";
import { useBuildProgress } from "../build/progress";

/** Mission control: one session to press play on, one build step, and the path. */
export function Dashboard() {
  const states = useLiveQuery(() => db.projectState.toArray(), []);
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

  const focus = useFocusProject();
  const lessons = lessonsInOrder();
  // Next lesson: first unfinished one in the chosen project, else the next anywhere.
  const finished = new Set((runs ?? []).map((r) => r.lessonId));
  const next = nextLesson(focus?.project.id ?? lessons[0].projectId, lessons, finished);
  const nextDone = finished.has(next.id);
  const nextProject = PROJECTS.find((p) => p.id === next.projectId)!;
  const openIssues = SPEC_ISSUES.filter((i) => i.status === "open");

  // Build: the chosen project, or the easiest unfinished one.
  const buildProject =
    focus?.project ??
    PROJECTS_BY_LEVEL.find((p) => states?.find((s) => s.id === p.id)?.status !== "completed");

  return (
    <div className="stack">
      {buildProject && <NextStepHero projectId={buildProject.id} />}

      <ProjectPicker />

      <section className="panel mission">
        <div className="stack-sm">
          <span className="eyebrow">
            Just listening today? · Level {nextProject.level} · {next.prepares}
          </span>
          <h2>{next.title}</h2>
          <p className="muted">{next.minutes} min listening, then one small task.</p>
          {nextDone && (
            <span className="ok-text small">
              <Check size={14} aria-hidden="true" /> Done before. Replay it, or pick a lesson in the
              Studio.
            </span>
          )}
        </div>
        <Link to={`/studio/${next.id}?play=1`} className="button primary start-btn">
          <Play size={18} aria-hidden="true" /> {nextDone ? "Play again" : "Start session"}
        </Link>
      </section>

      <details className="more-panel">
        <summary className="small muted">
          More: milestones, your journey, review, {openIssues.length} decision
          {openIssues.length === 1 ? "" : "s"} waiting
        </summary>
        <div className="stack">
          <div className="grid-2">
            <section className="panel stack-sm">
              <span className="eyebrow">
                <Trophy size={12} aria-hidden="true" /> Latest milestone
              </span>
              {lastWin ? (
                <p className="small">
                  P{PROJECTS.find((p) => p.id === lastWin.projectId)?.number} · stage{" "}
                  {lastWin.stageId} verified on {new Date(lastWin.updatedAt).toLocaleDateString()}.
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
      </details>
    </div>
  );
}

/**
 * The one thing to do now: the exact next build step, with one button.
 * Everything else on this page is optional.
 */
function NextStepHero({ projectId }: { projectId: string }) {
  const meta = PROJECTS.find((p) => p.id === projectId)!;
  const progress = useBuildProgress(projectId);
  if (!progress) return <section className="panel next-hero muted">Loading…</section>;
  const guide = buildGuide(projectId);
  const pos = nextPosition(guide, progress.doneSteps, progress.doneStages);
  const unit = meta.stageUnit === "phase" ? "Phase" : "Stage";
  if (!pos)
    return (
      <section className="panel next-hero stack-sm">
        <span className="eyebrow">
          Project {meta.number} · {meta.shortName}
        </span>
        <h2>Built and verified. Pick another project below.</h2>
      </section>
    );
  const stage = guide[pos.stageIndex];
  const step = stage.steps[pos.stepIndex];
  const where =
    stage.id === "pc"
      ? "Set up your computer (once)"
      : stage.id === "0"
        ? "Set up the project"
        : `${unit} ${stage.id}: ${stage.title}`;
  return (
    <section className="panel next-hero mission">
      <div className="stack-sm">
        <span className="eyebrow">
          <Hammer size={12} aria-hidden="true" /> Today's session · P{meta.number} {meta.shortName}{" "}
          · {where}
        </span>
        <h2>Next: {step.title}</h2>
        <p className="muted">
          20 to 30 minutes: warm-up, one idea, one experiment, a few build steps, check, commit,
          recap. Then stop.
        </p>
        <Link to={`/build/${projectId}`} className="small-link">
          Or work through the steps without a session
        </Link>
      </div>
      <Link to={`/session/${projectId}`} className="button primary start-btn">
        Start session <ArrowRight size={18} aria-hidden="true" />
      </Link>
    </section>
  );
}
