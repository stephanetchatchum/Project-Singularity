import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, Check, ClipboardCopy, Timer } from "lucide-react";
import { PROJECTS } from "../data/projects";
import { LESSONS } from "../lessons/registry";
import type { ChoiceTask, Lesson } from "../lessons/types";
import { db } from "../data/db";
import { useFocusProject } from "../data/focus";
import {
  buildGuide,
  isStepDone,
  nextPosition,
  stepKey,
  type BuildStage,
  type Experiment,
  type Position,
  type Primer,
} from "../build/guide";
import {
  markExperimentDone,
  saveWarmItem,
  setStepDone,
  useBuildProgress,
  useWarmItems,
  type BuildProgress,
  type How,
} from "../build/progress";
import {
  compareNumbers,
  describeComparison,
  fmt,
  ledgerText,
  lessonForStage,
  PHASE_NAMES,
  pickWarmUp,
  reachesCheck,
  scheduleAfter,
  SESSION_STOP_MIN,
  SESSION_TARGET_MIN,
  sessionSteps,
  wrongTwice,
  type Comparison,
  type Phase,
  type WarmItem,
} from "../session/session";
import { StepCard } from "../components/StepCard";
import { PolishGuard } from "../components/PolishGuard";
import { LessonWatch } from "../components/LessonWatch";
import { Activity } from "../components/Activity";
import { player } from "../audio/player";

const STORE = "academy.session.v1";

/** What a running session remembers (kept in sessionStorage, so a reload resumes it). */
interface SessionState {
  projectId: string;
  startedAt: number;
  phases: Phase[];
  phase: number;
  start: Position;
  planned: number[];
  lessonId: string | null;
  usePrimer: boolean;
  useExperiment: boolean;
  warmKey: string | null;
  /** Steps finished in this session, with how. */
  log: { key: string; title: string; how: How }[];
  understood: string;
  openQuestion: string;
}

function load(): SessionState | null {
  try {
    const raw = sessionStorage.getItem(STORE);
    const s = raw ? (JSON.parse(raw) as SessionState) : null;
    // A session left open for hours is over; plan a fresh one.
    return s && Date.now() - s.startedAt < 3 * 3600 * 1000 ? s : null;
  } catch {
    return null;
  }
}

function save(s: SessionState | null) {
  try {
    if (s) sessionStorage.setItem(STORE, JSON.stringify(s));
    else sessionStorage.removeItem(STORE);
  } catch {
    /* private mode: the session simply won't survive a reload */
  }
}

/** Warm-up questions he has met: choice questions from finished lessons, and primers. */
function warmPool(finished: ReadonlySet<string>, projectGuides: Record<string, BuildStage[]>) {
  const out: Record<string, { prompt: string; options: string[]; correct: number; why: string }> =
    {};
  for (const l of LESSONS) {
    if (!finished.has(l.id)) continue;
    for (const t of l.tasks) {
      if (t.kind !== "choice") continue;
      const c = t as ChoiceTask;
      out[`task:${l.id}:${t.id}`] = {
        prompt: c.prompt,
        options: c.options.map((o) => o.text),
        correct: c.options.findIndex((o) => o.id === c.correct),
        why: c.explain,
      };
    }
  }
  for (const [pid, guide] of Object.entries(projectGuides))
    for (const st of guide)
      if (st.primer) out[`primer:${pid}:${st.id}`] = { ...st.primer.question };
  return out;
}

/**
 * One session, start to finish: warm-up, lesson, experiment, build, check,
 * commit, recap. 20 to 30 minutes, then stop.
 */
export function Session() {
  const params = useParams();
  const focus = useFocusProject();
  const projectId = params.projectId ?? focus?.project.id;
  const meta = PROJECTS.find((p) => p.id === projectId);
  const guide = useMemo(() => (projectId ? buildGuide(projectId) : []), [projectId]);
  const progress = useBuildProgress(projectId);
  const warm = useWarmItems();
  const runs = useLiveQuery(() => db.lessonRuns.toArray(), []);
  const [state, setState] = useState<SessionState | null>(() => load());

  const update = (patch: Partial<SessionState>) =>
    setState((s) => {
      const next = s ? { ...s, ...patch } : s;
      save(next);
      return next;
    });

  if (!meta) return <p className="muted">Pick a project on Mission first.</p>;
  if (!progress || !warm || !runs) return <p className="muted">Loading…</p>;
  if (!nextPosition(guide, progress.doneSteps, progress.doneStages) && !state)
    return (
      <div className="stack build">
        <BackLink />
        <h1>Project {meta.number} is built and verified.</h1>
      </div>
    );
  if (!state || state.projectId !== meta.id) {
    const fresh = planSession(meta.id, guide, progress, warm, runs);
    if (!fresh) return <p className="muted">Nothing left to plan.</p>;
    const st = guide[fresh.start.stageIndex];
    const minutes = fresh.planned.reduce((n, j) => n + st.steps[j].minutes, 0);
    return (
      <div className="stack build">
        <BackLink />
        <section className="panel next-hero stack">
          <span className="eyebrow">
            Today's session · P{meta.number} {meta.shortName} · about 20 to 30 minutes
          </span>
          <h1 className="build-title">
            {st.id === "pc"
              ? "Set up your computer"
              : st.id === "0"
                ? "Set up the project"
                : `Stage ${st.id}: ${st.title}`}
          </h1>
          <p className="muted">
            {fresh.phases.map((p) => PHASE_NAMES[p]).join(" → ")}
            {fresh.planned.length > 0 &&
              ` · ${fresh.planned.length} build step${fresh.planned.length === 1 ? "" : "s"}, about ${minutes} min`}
          </p>
          <button
            type="button"
            className="button primary start-btn"
            onClick={() => {
              const s = { ...fresh, startedAt: Date.now() };
              save(s);
              setState(s);
            }}
          >
            Start
          </button>
        </section>
      </div>
    );
  }

  const stage = guide[state.start.stageIndex];
  const unit = meta.stageUnit === "phase" ? "Phase" : "Stage";
  const where =
    stage.id === "pc"
      ? "Set up your computer"
      : stage.id === "0"
        ? "Set up the project"
        : `${unit} ${stage.id}: ${stage.title}`;
  const phase = state.phases[state.phase];
  const next = () => {
    player.stop();
    update({ phase: Math.min(state.phase + 1, state.phases.length - 1) });
  };
  const toRecap = () => update({ phase: state.phases.length - 1 });

  return (
    <div className="stack build session">
      <BackLink />
      <header className="row-between">
        <div className="stack-xs">
          <span className="eyebrow">
            Session · P{meta.number} {meta.shortName}
          </span>
          <span className="small muted">{where}</span>
        </div>
        <SessionClock startedAt={state.startedAt} onStop={toRecap} recap={phase === "recap"} />
      </header>

      <ol className="phase-strip" aria-label="Session parts">
        {state.phases.map((p, i) => (
          <li
            key={p}
            className={i < state.phase ? "done" : i === state.phase ? "here" : ""}
            aria-current={i === state.phase ? "step" : undefined}
          >
            {i < state.phase && <Check size={12} aria-hidden="true" />} {PHASE_NAMES[p]}
          </li>
        ))}
      </ol>

      {phase === "review" && state.warmKey && (
        <WarmUp
          warmKey={state.warmKey}
          pool={warmPool(new Set(runs.map((r) => r.lessonId)), { [meta.id]: guide })}
          item={warm[state.warmKey]}
          onDone={next}
        />
      )}

      {phase === "lesson" &&
        (state.lessonId ? (
          <LessonPart lesson={LESSONS.find((l) => l.id === state.lessonId)!} onDone={next} />
        ) : stage.primer ? (
          <PrimerCard
            primer={stage.primer}
            warmKey={`primer:${meta.id}:${stage.id}`}
            item={warm[`primer:${meta.id}:${stage.id}`]}
            onDone={next}
          />
        ) : null)}

      {phase === "experiment" && stage.experiment && (
        <ExperimentCard
          experiment={stage.experiment}
          projectId={meta.id}
          stageId={stage.id}
          onDone={next}
        />
      )}

      {phase === "build" && (
        <BuildPart
          projectId={meta.id}
          stage={stage}
          planned={state.planned}
          progress={progress}
          label={`P${meta.number} · ${where}`}
          onStep={(key, title, how) => update({ log: [...state.log, { key, title, how }] })}
          onDone={next}
        />
      )}

      {phase === "check" && (
        <CheckPart projectId={meta.id} stage={stage} progress={progress} onDone={next} />
      )}

      {phase === "commit" && (
        <CommitPart
          projectId={meta.id}
          stage={stage}
          progress={progress}
          log={state.log}
          onDone={next}
        />
      )}

      {phase === "recap" && (
        <RecapPart
          state={state}
          update={update}
          where={`P${meta.number} · ${where}`}
          next={nextLabel(guide, progress, unit)}
          wrong={wrongTwice(warm).map((k) => labelForWarm(k))}
        />
      )}
    </div>
  );
}

/** Plan a session for a project from where it stands now. */
function planSession(
  projectId: string,
  guide: BuildStage[],
  progress: BuildProgress,
  warm: Record<string, WarmItem>,
  runs: { lessonId: string }[],
): SessionState | null {
  const start = nextPosition(guide, progress.doneSteps, progress.doneStages);
  if (!start) return null;
  const stage = guide[start.stageIndex];
  const finished = new Set(runs.map((r) => r.lessonId));
  const lesson = lessonForStage(LESSONS, projectId, stage.id);
  const lessonId = lesson && !finished.has(lesson.id) ? lesson.id : null;
  const primerKey = `primer:${projectId}:${stage.id}`;
  const usePrimer = !lessonId && !!stage.primer && !warm[primerKey];
  const useExperiment = !!stage.experiment && !progress.experiments.has(stage.id);
  const planned = sessionSteps(guide, start);
  const pool = warmPool(finished, { [projectId]: guide });
  // Only primers he has already answered count as met; never today's own primer.
  const met = Object.keys(pool).filter(
    (k) => (!k.startsWith("primer:") || warm[k]) && k !== primerKey,
  );
  const warmKey = pickWarmUp(met, warm, Date.now());
  const hasCheck = reachesCheck(stage, planned, progress.doneSteps, progress.doneStages);
  const phases: Phase[] = [
    ...(warmKey ? (["review"] as const) : []),
    ...(lessonId || usePrimer ? (["lesson"] as const) : []),
    ...(useExperiment ? (["experiment"] as const) : []),
    ...(planned.length ? (["build"] as const) : []),
    ...(hasCheck && /^\d/.test(stage.id) ? (["check"] as const) : []),
    "commit",
    "recap",
  ];
  return {
    projectId,
    startedAt: 0,
    phases,
    phase: 0,
    start,
    planned,
    lessonId,
    usePrimer,
    useExperiment,
    warmKey,
    log: [],
    understood: "",
    openQuestion: "",
  };
}

function nextLabel(guide: BuildStage[], progress: BuildProgress, unit: string): string {
  const pos = nextPosition(guide, progress.doneSteps, progress.doneStages);
  if (!pos) return "Project built. Pick the next project.";
  const stage = guide[pos.stageIndex];
  const name =
    stage.id === "pc"
      ? "Computer set-up"
      : stage.id === "0"
        ? "Project set-up"
        : `${unit} ${stage.id}`;
  return `${name}, step ${pos.stepIndex + 1}: ${stage.steps[pos.stepIndex].title}`;
}

function labelForWarm(key: string): string {
  const [kind, a, b] = key.split(":");
  if (kind === "task") {
    const t = LESSONS.find((l) => l.id === a)?.tasks.find((x) => x.id === b);
    return t ? t.prompt : key;
  }
  return `${a} stage ${b} primer`;
}

function BackLink() {
  return (
    <Link to="/" className="small-link back-link">
      <ArrowLeft size={14} aria-hidden="true" /> Mission (your session waits here)
    </Link>
  );
}

/** Elapsed time against the 25-minute target; at 30 minutes, go to the recap. */
function SessionClock({
  startedAt,
  onStop,
  recap,
}: {
  startedAt: number;
  onStop: () => void;
  recap: boolean;
}) {
  const [now, setNow] = useState(startedAt);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  const sec = Math.max(0, Math.floor((now - startedAt) / 1000));
  const min = Math.floor(sec / 60);
  const mmss = `${min}:${String(sec % 60).padStart(2, "0")}`;
  return (
    <div className="stack-xs session-clock">
      <span
        className={`timer-chip ${min >= SESSION_TARGET_MIN ? "break" : ""}`}
        role="timer"
        aria-label={`${mmss} of ${SESSION_TARGET_MIN} minutes`}
      >
        <Timer size={14} aria-hidden="true" /> {mmss} / {SESSION_TARGET_MIN}:00
      </span>
      {min >= SESSION_STOP_MIN && !recap && (
        <button type="button" className="button primary small" onClick={onStop}>
          30 minutes: recap now
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ warm-up */

function WarmUp({
  warmKey,
  pool,
  item,
  onDone,
}: {
  warmKey: string;
  pool: ReturnType<typeof warmPool>;
  item: WarmItem | undefined;
  onDone: () => void;
}) {
  const q = pool[warmKey];
  const [picked, setPicked] = useState<number | null>(null);
  if (!q) return null;
  const answer = (i: number) => {
    setPicked(i);
    void saveWarmItem(scheduleAfter(item, warmKey, i === q.correct, Date.now()));
  };
  return (
    <section className="panel build-card stack">
      <span className="eyebrow">Warm-up · 1 minute · answer before you think too long</span>
      <h2>{q.prompt}</h2>
      <ChoiceButtons options={q.options} picked={picked} correct={q.correct} onPick={answer} />
      {picked !== null && (
        <>
          <p className={picked === q.correct ? "ok-text" : "danger-text"}>
            {picked === q.correct
              ? "Correct."
              : "Not this time. It comes back tomorrow, then in 3 days, then in a week."}{" "}
            {q.why}
          </p>
          <button type="button" className="button primary" onClick={onDone}>
            On to the lesson
          </button>
        </>
      )}
    </section>
  );
}

function ChoiceButtons({
  options,
  picked,
  correct,
  onPick,
}: {
  options: string[];
  picked: number | null;
  correct: number;
  onPick: (i: number) => void;
}) {
  return (
    <div className="options">
      {options.map((o, i) => (
        <button
          key={o}
          type="button"
          className={`option ${picked === null ? "" : i === correct ? "right" : i === picked ? "wrong" : ""}`}
          disabled={picked !== null}
          onClick={() => onPick(i)}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ lesson */

function LessonPart({ lesson, onDone }: { lesson: Lesson; onDone: () => void }) {
  const [turn, setTurn] = useState(false);
  useEffect(() => {
    void player.load(lesson);
  }, [lesson]);
  return (
    <div className="stack-sm">
      <span className="eyebrow">
        Lesson · one idea · about {lesson.minutes} min · {lesson.title}
      </span>
      {turn ? (
        <Activity lesson={lesson} predict onDone={onDone} />
      ) : (
        <LessonWatch lesson={lesson} onTurn={() => setTurn(true)} />
      )}
      <div className="row-inline">
        {!turn && (
          <button type="button" className="button ghost small" onClick={() => setTurn(true)}>
            Skip to my turn
          </button>
        )}
        <button type="button" className="button ghost small" onClick={onDone}>
          Skip the lesson today
        </button>
      </div>
    </div>
  );
}

/** The 20-second primer: what it is, one tiny example, one question. */
function PrimerCard({
  primer,
  warmKey,
  item,
  onDone,
}: {
  primer: Primer;
  warmKey: string;
  item: WarmItem | undefined;
  onDone: () => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const q = primer.question;
  return (
    <section className="panel build-card stack">
      <span className="eyebrow">Lesson · 20-second primer</span>
      <p className="build-task">{primer.idea}</p>
      <div className="see-box">
        <span className="eyebrow">Example</span>
        <p>{primer.example}</p>
      </div>
      <p>
        <strong>{q.prompt}</strong>
      </p>
      <ChoiceButtons
        options={q.options}
        picked={picked}
        correct={q.correct}
        onPick={(i) => {
          setPicked(i);
          void saveWarmItem(scheduleAfter(item, warmKey, i === q.correct, Date.now()));
        }}
      />
      {picked !== null && (
        <>
          <p className={picked === q.correct ? "ok-text" : "danger-text"}>
            {picked === q.correct ? "Correct." : "No."} {q.why}
          </p>
          <button type="button" className="button primary" onClick={onDone}>
            Continue
          </button>
        </>
      )}
    </section>
  );
}

/* ------------------------------------------------------------ experiment */

function ExperimentCard({
  experiment: x,
  projectId,
  stageId,
  onDone,
}: {
  experiment: Experiment;
  projectId: string;
  stageId: string;
  onDone: () => void;
}) {
  const [guess, setGuess] = useState("");
  const [locked, setLocked] = useState(false);
  const [got, setGot] = useState("");
  const [result, setResult] = useState<Comparison | null>(null);
  const [misread, setMisread] = useState("");
  const guessCmp = locked ? compareNumbers(guess, x.answer) : null;
  const predictionWrong = guessCmp ? guessCmp.verdict === "wrong" : false;

  const finish = async () => {
    await markExperimentDone(projectId, stageId, { guess, got, at: Date.now() });
    if (misread.trim()) {
      const now = Date.now();
      await db.notes.add({
        projectId,
        stageId,
        text: `Experiment: predicted ${guess}, got ${got}. Misunderstood: ${misread.trim()}`,
        createdAt: now,
        updatedAt: now,
      });
    }
    onDone();
  };

  return (
    <section className="panel build-card stack">
      <span className="eyebrow">Experiment · 3 to 5 min · one dial</span>
      <div className="card-row">
        <span className="card-label">Dial</span>
        <p className="build-task">{x.dial}</p>
      </div>
      <div className="card-row">
        <span className="card-label">Set up</span>
        <p>{x.setup}</p>
      </div>

      {!locked ? (
        <form
          className="stack-xs"
          onSubmit={(e) => {
            e.preventDefault();
            if (guess.trim()) setLocked(true);
          }}
        >
          <label className="card-label" htmlFor="guess">
            Predict first: {x.predict}
          </label>
          <div className="answer-row">
            <input
              id="guess"
              className="ev-input num-input"
              value={guess}
              onChange={(e) => setGuess(e.target.value)}
              placeholder={x.answer.label}
            />
            <button type="submit" className="button" disabled={!guess.trim()}>
              Lock in
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="small muted">Your prediction: {guess}</p>
          {x.commands && (
            <div className="stack-xs">
              {x.commands.map((c) => (
                <code key={c} className="command-line">
                  {c}
                </code>
              ))}
            </div>
          )}
          <form
            className="answer-row"
            onSubmit={(e) => {
              e.preventDefault();
              setResult(compareNumbers(got, x.answer));
            }}
          >
            <label className="card-label" htmlFor="got">
              Now run it. What did you get?
            </label>
            <input
              id="got"
              className="ev-input num-input"
              value={got}
              onChange={(e) => setGot(e.target.value)}
              placeholder={x.answer.label}
            />
            <button type="submit" className="button">
              Compare
            </button>
          </form>
        </>
      )}

      {result && result.verdict !== "unreadable" && (
        <div className="stack-sm">
          <p className={result.verdict === "matches" ? "ok-text" : "warn-text"}>
            Your run against the expected value: {describeComparison(result, x.answer)}
          </p>
          <p>
            Your prediction ({guess}) was{" "}
            {guessCmp?.verdict === "matches"
              ? "right"
              : guessCmp?.verdict === "close"
                ? "close"
                : `off by ${guessCmp && !Number.isNaN(guessCmp.diff) ? fmt(guessCmp.diff) : "a lot"}`}
            .
          </p>
          {predictionWrong && (
            <div className="stack-xs">
              <label className="card-label" htmlFor="misread">
                Before the explanation: what did you misunderstand?
              </label>
              <textarea
                id="misread"
                className="ev-text"
                rows={2}
                value={misread}
                onChange={(e) => setMisread(e.target.value)}
              />
            </div>
          )}
          {(!predictionWrong || misread.trim()) && (
            <>
              <div className="see-box">
                <span className="eyebrow">What it means</span>
                <p>{x.meaning}</p>
              </div>
              {x.tries && (
                <ul className="small muted">
                  {x.tries.slice(0, 3).map((t) => (
                    <li key={t}>Try this: {t}</li>
                  ))}
                </ul>
              )}
              <button type="button" className="button primary" onClick={() => void finish()}>
                On to the build
              </button>
            </>
          )}
        </div>
      )}
      {result?.verdict === "unreadable" && (
        <p className="warn-text">{describeComparison(result, x.answer)}</p>
      )}
    </section>
  );
}

/* ------------------------------------------------------------ build, check, commit */

function BuildPart({
  projectId,
  stage,
  planned,
  progress,
  label,
  onStep,
  onDone,
}: {
  projectId: string;
  stage: BuildStage;
  planned: number[];
  progress: BuildProgress;
  label: string;
  onStep: (key: string, title: string, how: How) => void;
  onDone: () => void;
}) {
  const { doneSteps, doneStages, verifiedSteps } = progress;
  const current = planned.find((j) => !isStepDone(stage, stage.steps[j], doneSteps, doneStages));
  const shown = planned.indexOf(current ?? -1);

  if (current === undefined)
    return (
      <section className="panel build-card stack-sm">
        <p className="ok-text">
          <Check size={16} aria-hidden="true" /> This session's {planned.length} build step
          {planned.length === 1 ? "" : "s"} are done.
        </p>
        <button type="button" className="button primary start-btn" onClick={onDone}>
          Continue
        </button>
      </section>
    );

  const step = stage.steps[current];
  const key = stepKey(stage.id, step.id);
  return (
    <>
      <PolishGuard projectId={projectId} stageId={stage.id} doneStages={doneStages} />
      <p className="small muted">
        Build · step {shown + 1} of {planned.length} in this session
      </p>
      <StepCard
        key={key}
        projectId={projectId}
        stageId={stage.id}
        step={step}
        index={current}
        total={stage.steps.length}
        done={false}
        verified={verifiedSteps.has(key)}
        label={label}
        onDone={(how) => {
          void setStepDone(projectId, key, true, how);
          onStep(key, step.title, how);
        }}
      />
    </>
  );
}

function CheckPart({
  projectId,
  stage,
  progress,
  onDone,
}: {
  projectId: string;
  stage: BuildStage;
  progress: BuildProgress;
  onDone: () => void;
}) {
  const index = stage.steps.findIndex((s) => s.kind === "check");
  const step = stage.steps[index];
  const verified = progress.doneStages.has(stage.id);
  return (
    <div className="stack-sm">
      <StepCard
        projectId={projectId}
        stageId={stage.id}
        step={step}
        index={index}
        total={stage.steps.length}
        done={verified}
        verified={verified}
        label="Check"
        onDone={() => undefined}
      />
      <button
        type="button"
        className={verified ? "button primary" : "button ghost small"}
        onClick={onDone}
      >
        {verified ? "On to the commit" : "Not yet: commit what works and check next session"}
      </button>
    </div>
  );
}

function CommitPart({
  projectId,
  stage,
  progress,
  log,
  onDone,
}: {
  projectId: string;
  stage: BuildStage;
  progress: BuildProgress;
  log: SessionState["log"];
  onDone: () => void;
}) {
  const index = stage.steps.findIndex((s) => s.kind === "commit");
  const stageCommit =
    index >= 0 && progress.doneStages.has(stage.id) ? stage.steps[index] : undefined;
  if (stageCommit)
    return (
      <StepCard
        projectId={projectId}
        stageId={stage.id}
        step={stageCommit}
        index={index}
        total={stage.steps.length}
        done={false}
        verified={false}
        label="Commit"
        onDone={(how) => {
          void setStepDone(projectId, stepKey(stage.id, stageCommit.id), true, how);
          onDone();
        }}
      />
    );
  const last = log[log.length - 1]?.title ?? "work in progress";
  return (
    <StepCard
      projectId={projectId}
      stageId={stage.id}
      step={{
        id: "session-commit",
        kind: "do",
        title: "Commit",
        task: "Check (.venv) is on, run the tests, then save what works.",
        commands: ["pytest", "git add .", `git commit -m "${last}"`, "git push"],
        see: "Tests green (or the one red test you expect), then main -> main.",
        minutes: 1,
      }}
      index={0}
      total={1}
      done={false}
      verified={false}
      label="Commit"
      onDone={onDone}
    />
  );
}

/* ------------------------------------------------------------ recap and ledger */

function RecapPart({
  state,
  update,
  where,
  next,
  wrong,
}: {
  state: SessionState;
  update: (p: Partial<SessionState>) => void;
  where: string;
  next: string;
  wrong: string[];
}) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const verified = state.log.filter((l) => l.how === "verified").map((l) => l.title);
  const reported = state.log.filter((l) => l.how === "reported").map((l) => l.title);
  const ledger = ledgerText({
    where,
    verified,
    reported,
    openQuestion: state.openQuestion,
    wrongTwice: wrong,
    next,
  });
  const did = state.log.length
    ? `${state.log.length} step${state.log.length === 1 ? "" : "s"}: ${verified.length} verified, ${reported.length} reported.`
    : "No build steps finished.";

  const finish = async () => {
    const now = Date.now();
    await db.notes.add({
      projectId: state.projectId,
      text: `Session recap. Did: ${did} Understood: ${state.understood.trim()}\n\n${ledger}`,
      createdAt: now,
      updatedAt: now,
    });
    save(null);
    navigate("/");
  };

  return (
    <section className="panel build-card stack">
      <span className="eyebrow">Recap · 1 minute · then stop</span>
      <ol className="recap-lines">
        <li>
          <span className="card-label">What you did</span> {did}
        </li>
        <li>
          <label className="card-label" htmlFor="understood">
            What you understood (one sentence, in your words)
          </label>
          <input
            id="understood"
            className="ev-input"
            value={state.understood}
            onChange={(e) => update({ understood: e.target.value })}
          />
        </li>
        <li>
          <span className="card-label">Next session starts with</span> {next}
        </li>
      </ol>
      <label className="card-label" htmlFor="open-q">
        Open question (optional)
      </label>
      <input
        id="open-q"
        className="ev-input"
        value={state.openQuestion}
        onChange={(e) => update({ openQuestion: e.target.value })}
      />
      <div className="stack-xs">
        <div className="row-between">
          <span className="eyebrow">Ledger</span>
          <button
            type="button"
            className="button ghost small"
            onClick={() => void navigator.clipboard?.writeText(ledger).then(() => setCopied(true))}
          >
            <ClipboardCopy size={14} aria-hidden="true" /> {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <pre className="ledger">{ledger}</pre>
      </div>
      <button
        type="button"
        className="button primary start-btn"
        disabled={!state.understood.trim()}
        onClick={() => void finish()}
      >
        Finish and stop here
      </button>
      <p className="small muted">
        The session ends here, even if you want more. The ledger is saved in Progress → Notes.
      </p>
    </section>
  );
}
