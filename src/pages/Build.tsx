import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Eye, NotebookPen, Check, ChevronLeft, PartyPopper, Timer } from "lucide-react";
import { PROJECTS } from "../data/projects";
import { LESSONS } from "../lessons/registry";
import {
  buildGuide,
  COMPUTER_STAGE,
  isStepDone,
  nextPosition,
  stepKey,
  type BuildStage,
  type Position,
} from "../build/guide";
import { setStepDone, skipComputerSetup, useBuildProgress, type How } from "../build/progress";
import { StepCard } from "../components/StepCard";
import { PolishGuard } from "../components/PolishGuard";
import { db } from "../data/db";
import { player } from "../audio/player";
import { setFocusProject } from "../data/focus";

const FOCUS_MIN = 25;
const BREAK_MIN = 3;
const PLAN_KEY = "academy.ifThenPlan";

const PLANS = [
  "If I'm stuck for 5 minutes, then I tap “Stuck? Show a hint”.",
  "If I want to open another tab, then I write the thought on paper and come back.",
  "If the timer rings, then I stop, commit, and stand up.",
];

/**
 * One build step at a time. Everything needed for the step is on screen:
 * the instruction, commands to copy, what success looks like, and hints.
 */
export function Build() {
  const { projectId = "" } = useParams();
  const meta = PROJECTS.find((p) => p.id === projectId);
  const guide = useMemo(() => buildGuide(projectId), [projectId]);
  const progress = useBuildProgress(projectId);
  const [chosen, setChosen] = useState<Position | null>(null);
  const [planned, setPlanned] = useState(() => readPlanned());
  const [cheer, setCheer] = useState<string | null>(null);

  useEffect(() => {
    if (meta) void setFocusProject(meta.id);
  }, [meta]);

  if (!meta || guide.length === 0) return <p>Project not found.</p>;
  if (!progress) return <p className="muted">Loading…</p>;

  const { doneSteps, doneStages } = progress;
  const auto = nextPosition(guide, doneSteps, doneStages);
  const pos = chosen ?? auto;
  const unit = meta.stageUnit === "phase" ? "Phase" : "Stage";

  if (!pos) {
    return (
      <div className="stack build">
        <BackLink />
        <section className="panel build-card stack-sm">
          <PartyPopper size={28} aria-hidden="true" />
          <h1>Project {meta.number} is built.</h1>
          <p className="muted">Every {unit.toLowerCase()} is verified and committed.</p>
        </section>
      </div>
    );
  }

  const stage = guide[pos.stageIndex];
  const step = stage.steps[pos.stepIndex];
  const key = stepKey(stage.id, step.id);
  const left = stage.steps.filter((s) => !isStepDone(stage, s, doneSteps, doneStages)).length;
  const stageLabel = labelFor(stage, unit, guide.length - 2);
  const lessons = LESSONS.filter((l) => l.projectId === projectId);

  const finish = async (how: How) => {
    await setStepDone(projectId, key, true, how);
    const remaining = left - 1;
    setCheer(
      step.kind === "commit" || remaining === 0
        ? `${labelFor(stage, unit, guide.length - 2)}: finished. That's real progress.`
        : `Done. ${remaining} step${remaining === 1 ? "" : "s"} left here.`,
    );
    setChosen(null);
    player.stop();
  };

  const goBack = () => {
    if (pos.stepIndex > 0) setChosen({ stageIndex: pos.stageIndex, stepIndex: pos.stepIndex - 1 });
    else if (pos.stageIndex > 0) {
      const prev = guide[pos.stageIndex - 1];
      setChosen({ stageIndex: pos.stageIndex - 1, stepIndex: prev.steps.length - 1 });
    }
    setCheer(null);
  };

  return (
    <div className="stack build">
      <BackLink />

      {!planned && (
        <PlanCard
          onReady={() => {
            writePlanned();
            setPlanned(true);
          }}
        />
      )}

      <div className="row-between build-top">
        <div className="stack-xs">
          <span className="eyebrow">
            P{meta.number} {meta.shortName} · {stageLabel}
          </span>
          {/^\d/.test(stage.id) && stage.id !== "0" && (
            <span className="small muted">{stage.title}</span>
          )}
        </div>
        <div className="row-inline build-tools">
          <ParkThought projectId={projectId} stageId={stage.id} />
          <FocusToggle />
          <FocusTimer />
        </div>
      </div>

      <ol className="step-dots" aria-label={`Steps in ${stageLabel}`}>
        {stage.steps.map((s, i) => {
          const done = isStepDone(stage, s, doneSteps, doneStages);
          return (
            <li key={s.id}>
              <button
                type="button"
                className={`step-dot ${done ? "done" : ""} ${i === pos.stepIndex ? "here" : ""}`}
                aria-label={`Step ${i + 1}: ${s.title}${done ? " (done)" : ""}`}
                aria-current={i === pos.stepIndex ? "step" : undefined}
                onClick={() => {
                  setChosen({ stageIndex: pos.stageIndex, stepIndex: i });
                  setCheer(null);
                }}
              />
            </li>
          );
        })}
      </ol>

      {cheer && (
        <p className="cheer" role="status">
          <Check size={16} aria-hidden="true" /> {cheer}
        </p>
      )}

      <PolishGuard projectId={projectId} stageId={stage.id} doneStages={doneStages} />

      <StepCard
        key={`${stage.id}.${step.id}`}
        projectId={projectId}
        stageId={stage.id}
        step={step}
        index={pos.stepIndex}
        total={stage.steps.length}
        done={isStepDone(stage, step, doneSteps, doneStages)}
        label={`P${meta.number} · ${stageLabel}`}
        lesson={stage.id === "1" && pos.stepIndex === 0 ? lessons[0] : undefined}
        verified={progress.verifiedSteps.has(key)}
        onDone={finish}
      />

      {stage.id === COMPUTER_STAGE && left > 0 && (
        <button
          type="button"
          className="button ghost small skip-btn"
          onClick={() => {
            void skipComputerSetup();
            setChosen(null);
            setCheer("Computer set-up skipped. On to the project.");
          }}
        >
          My computer already has Git, Python and VS Code: skip this
        </button>
      )}

      <div className="row-between">
        <button
          type="button"
          className="button ghost small"
          onClick={goBack}
          disabled={pos.stageIndex === 0 && pos.stepIndex === 0}
        >
          <ChevronLeft size={14} aria-hidden="true" /> Previous step
        </button>
        {chosen && (
          <button
            type="button"
            className="button ghost small"
            onClick={() => {
              setChosen(null);
              setCheer(null);
            }}
          >
            Back to my next step
          </button>
        )}
      </div>

      <details className="build-map">
        <summary className="small muted">See all {unit.toLowerCase()}s (optional)</summary>
        <ol className="stack-xs small">
          {guide.map((g, i) => {
            const complete = g.steps.every((s) => isStepDone(g, s, doneSteps, doneStages));
            return (
              <li key={g.id}>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    setChosen({ stageIndex: i, stepIndex: 0 });
                    setCheer(null);
                  }}
                >
                  {complete ? "✓ " : ""}
                  {labelFor(g, unit, guide.length - 2)}
                  {/^\d/.test(g.id) && g.id !== "0" ? `: ${g.title}` : ""}
                </button>
              </li>
            );
          })}
        </ol>
      </details>
    </div>
  );
}

function labelFor(stage: BuildStage, unit: string, count: number): string {
  if (stage.id === COMPUTER_STAGE) return "Set up your computer (once)";
  if (stage.id === "0") return "Set up the project";
  return `${unit} ${stage.id} of ${count}`;
}

/** Catch a distracting thought in one line, so it can wait. Saved to Notes. */
function ParkThought({ projectId, stageId }: { projectId: string; stageId: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);
  const save = async () => {
    if (!text.trim()) return;
    const now = Date.now();
    await db.notes.add({
      projectId,
      stageId,
      text: `Parked: ${text.trim()}`,
      createdAt: now,
      updatedAt: now,
    });
    setText("");
    setOpen(false);
    setSaved(true);
  };
  if (!open)
    return (
      <button
        type="button"
        className="button ghost small"
        onClick={() => {
          setOpen(true);
          setSaved(false);
        }}
      >
        <NotebookPen size={14} aria-hidden="true" /> {saved ? "Parked ✓" : "Park a thought"}
      </button>
    );
  return (
    <form
      className="park-form"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <input
        autoFocus
        className="ev-input"
        placeholder="One line. It waits in Progress → Notes."
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        aria-label="Thought to park"
      />
      <button type="submit" className="button small">
        Park
      </button>
    </form>
  );
}

/** Hide the side menu so only the step is on screen. */
function FocusToggle() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    document.body.classList.toggle("focus-mode", on);
    return () => document.body.classList.remove("focus-mode");
  }, [on]);
  return (
    <button
      type="button"
      className="button ghost small"
      aria-pressed={on}
      onClick={() => setOn(!on)}
    >
      <Eye size={14} aria-hidden="true" /> {on ? "Show menu" : "Focus"}
    </button>
  );
}

function BackLink() {
  return (
    <Link to="/" className="small-link back-link">
      <ArrowLeft size={14} aria-hidden="true" /> Mission
    </Link>
  );
}

function PlanCard({ onReady }: { onReady: () => void }) {
  return (
    <section className="panel stack-sm plan-card">
      <span className="eyebrow">Your plan for this session</span>
      <ul className="stack-xs">
        {PLANS.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <button type="button" className="button primary" onClick={onReady}>
        Got it, show my step
      </button>
    </section>
  );
}

/** 15-minute focus block, then a 3-minute movement break. */
function FocusTimer() {
  const [mode, setMode] = useState<"idle" | "focus" | "break" | "breakDone">("idle");
  const [left, setLeft] = useState(FOCUS_MIN * 60);

  useEffect(() => {
    if (mode !== "focus" && mode !== "break") return;
    const end = Date.now() + left * 1000;
    const id = window.setInterval(() => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        window.clearInterval(id);
        if (mode === "focus") {
          setMode("break");
          setLeft(BREAK_MIN * 60);
        } else setMode("breakDone");
      }
    }, 1000);
    return () => window.clearInterval(id);
    // Restart only when the mode changes; `left` is the starting value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

  if (mode === "idle")
    return (
      <button type="button" className="button ghost small" onClick={() => setMode("focus")}>
        <Timer size={14} aria-hidden="true" /> Start {FOCUS_MIN} min
      </button>
    );
  if (mode === "focus")
    return (
      <span className="timer-chip" role="timer" aria-label={`${mmss} left in this focus block`}>
        <Timer size={14} aria-hidden="true" /> {mmss}
      </span>
    );
  if (mode === "break")
    return (
      <span className="timer-chip break" role="alert">
        Stop here: stand up and move · {mmss}
      </span>
    );
  return (
    <button
      type="button"
      className="button primary small"
      onClick={() => {
        setLeft(FOCUS_MIN * 60);
        setMode("focus");
      }}
    >
      Back to it: another {FOCUS_MIN} min
    </button>
  );
}

function readPlanned(): boolean {
  try {
    return sessionStorage.getItem(PLAN_KEY) === "1";
  } catch {
    return false;
  }
}

function writePlanned() {
  try {
    sessionStorage.setItem(PLAN_KEY, "1");
  } catch {
    /* private mode: the plan shows again next visit, which is harmless */
  }
}
