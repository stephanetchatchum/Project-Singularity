import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Lightbulb, Check, X, Volume2, Trophy } from "lucide-react";
import type { ChoiceTask, Lesson, NumberTask, Task } from "../lessons/types";
import { CHECKS } from "../lessons/checks";
import { parseNumber } from "../progress/evidence";
import { parseAngle } from "../lessons/answers";
import { player, usePlayer } from "../audio/player";
import { SCENES } from "../scenes/registry";
import { db } from "../data/db";
import { addLessonCards } from "../review/review";

interface TaskLog {
  attempts: number;
  hints: number;
  solved: boolean;
}

/**
 * "Your turn": drag b and watch the physics respond, then answer two short
 * questions. Wrong answers get an explanation, not the solution. Hints come
 * one at a time, and each is spoken.
 */
/**
 * The lesson's dial and its questions. With `predict`, he writes a prediction
 * before the slider unlocks, and says whether it held before the questions.
 */
export function Activity({
  lesson,
  predict = false,
  onDone,
}: {
  lesson: Lesson;
  predict?: boolean;
  onDone?: () => void;
}) {
  const { explore } = lesson;
  const [prediction, setPrediction] = useState("");
  const [locked, setLocked] = useState(predict);
  const [held, setHeld] = useState<"yes" | "no" | null>(predict ? null : "yes");
  const [misread, setMisread] = useState("");
  const [value, setValue] = useState(explore.start);
  const [triedValues, setTried] = useState<Set<number>>(new Set([explore.start]));
  const scene = SCENES[lesson.scene];
  const vals = useMemo(
    () => ({ ...lesson.sceneDefaults, ...explore.set, [explore.param]: value }),
    [lesson.sceneDefaults, explore.set, explore.param, value],
  );
  const [taskIndex, setTaskIndex] = useState(0);
  const [logs, setLogs] = useState<Record<string, TaskLog>>({});
  const [done, setDone] = useState(false);
  const s = usePlayer();
  const saved = useRef(false);

  // Save the session once every task is solved, using the settled task logs.
  const narratorLabel = s.narrator?.label ?? "unknown";
  useEffect(() => {
    const allSolved = lesson.tasks.every((t) => logs[t.id]?.solved);
    if (!done || !allSolved || saved.current) return;
    saved.current = true;
    void saveRun(lesson, logs, narratorLabel);
  }, [done, logs, lesson, narratorLabel]);

  const explored = triedValues.size >= 3;
  const task = lesson.tasks[taskIndex];
  const hintsUsed = Object.values(logs).reduce((n, l) => n + l.hints, 0);

  const EMPTY: TaskLog = { attempts: 0, hints: 0, solved: false };
  const log = (id: string): TaskLog => logs[id] ?? EMPTY;
  // Read the latest state inside the updater so quick successive updates all apply.
  const update = (id: string, patch: Partial<TaskLog>) =>
    setLogs((l) => ({ ...l, [id]: { ...(l[id] ?? EMPTY), ...patch } }));

  const say = (key: string, text: string) => void player.say({ key, text });

  /** Called when a task is answered correctly; speaks the explanation. */
  const onSolved = (t: Task) => {
    update(t.id, { solved: true });
    const explain = { key: `${t.id}.explain`, text: t.explain };
    if (taskIndex + 1 < lesson.tasks.length) return say(explain.key, explain.text);
    // Last task: explanation, then the recap, then save the session.
    setDone(true);
    void player.sayAll([explain, { key: "recap", text: lesson.recap }]);
  };

  return (
    <div className="activity">
      <section className="panel stage" aria-label="Interactive demonstration">
        <scene.View show={explore.show} vals={vals} />
        <div className="b-control">
          <label htmlFor="explore-slider">{explore.label}</label>
          <input
            id="explore-slider"
            disabled={locked}
            type="range"
            min={explore.min}
            max={explore.max}
            step={explore.step}
            value={value}
            onChange={(e) => {
              const v = Number(e.target.value);
              setValue(v);
              setTried((t) => new Set(t).add(v));
            }}
          />
          <span className="mono b-readout">{scene.readout ? scene.readout(vals) : value}</span>
        </div>
      </section>

      <aside className="side stack-sm">
        <div className="panel stack-sm">
          <span className="eyebrow">Step 1 · Explore</span>
          <p>{explore.prompt}</p>
          {predict && locked && (
            <form
              className="stack-xs"
              onSubmit={(e) => {
                e.preventDefault();
                if (prediction.trim()) setLocked(false);
              }}
            >
              <label className="card-label" htmlFor="prediction">
                Before you drag: what do you think will happen? Say it first.
              </label>
              <textarea
                id="prediction"
                className="ev-text"
                rows={2}
                value={prediction}
                onChange={(e) => setPrediction(e.target.value)}
              />
              <button type="submit" className="button small" disabled={!prediction.trim()}>
                Lock in my prediction
              </button>
            </form>
          )}
          {predict && !locked && <p className="small muted">Your prediction: {prediction}</p>}
          <p className="small muted">
            {explored ? (
              <span className="ok-text">
                <Check size={14} aria-hidden="true" /> Explored
              </span>
            ) : (
              `Try ${3 - triedValues.size} more value${3 - triedValues.size === 1 ? "" : "s"} on the slider.`
            )}
          </p>
        </div>

        {predict && explored && held === null && (
          <div className="panel stack-sm">
            <span className="eyebrow">Compare</span>
            <p>Did it happen the way you predicted?</p>
            <div className="row-inline">
              <button className="button small" onClick={() => setHeld("yes")}>
                Yes
              </button>
              <button className="button small" onClick={() => setHeld("no")}>
                No
              </button>
            </div>
          </div>
        )}

        {predict && held === "no" && (
          <div className="panel stack-sm">
            <label className="card-label" htmlFor="misread">
              What did you misunderstand? One line.
            </label>
            <textarea
              id="misread"
              className="ev-text"
              rows={2}
              value={misread}
              onChange={(e) => setMisread(e.target.value)}
            />
            <button
              className="button small"
              disabled={!misread.trim()}
              onClick={() => {
                const now = Date.now();
                void db.notes.add({
                  projectId: lesson.projectId,
                  lessonId: lesson.id,
                  text: `Predicted “${prediction.trim()}”. Misunderstood: ${misread.trim()}`,
                  createdAt: now,
                  updatedAt: now,
                });
                setHeld("yes");
              }}
            >
              Save and continue
            </button>
          </div>
        )}

        {explored && held === "yes" && !done && task && (
          <div className="panel stack-sm" key={task.id}>
            <span className="eyebrow">
              Step {taskIndex + 2} · Question {taskIndex + 1} of {lesson.tasks.length}
            </span>
            {task.kind === "choice" ? (
              <ChoiceView
                task={task}
                log={log(task.id)}
                update={update}
                say={say}
                onSolved={onSolved}
              />
            ) : (
              <NumberView
                task={task}
                expected={CHECKS[task.check](vals)}
                log={log(task.id)}
                update={update}
                say={say}
                onSolved={onSolved}
              />
            )}
            {log(task.id).solved && taskIndex + 1 < lesson.tasks.length && (
              <button className="primary" onClick={() => setTaskIndex((i) => i + 1)}>
                Next question
              </button>
            )}
          </div>
        )}

        {done && (
          <div className="panel stack-sm done-panel">
            <span className="eyebrow">Lesson complete</span>
            <p className="row">
              <Trophy size={18} aria-hidden="true" /> {lesson.tasks.length} of {lesson.tasks.length}{" "}
              solved · {hintsUsed} hint{hintsUsed === 1 ? "" : "s"} used
            </p>
            <p className="small muted">{lesson.recap}</p>
            <div className="row">
              <button onClick={() => say("recap", lesson.recap)} className="icon-text">
                <Volume2 size={16} aria-hidden="true" /> Hear the recap again
              </button>
              {onDone ? (
                <button className="button primary" onClick={onDone}>
                  Continue
                </button>
              ) : (
                <Link to="/" className="small-link">
                  Back to mission
                </Link>
              )}
            </div>
            <p className="small muted">
              This lesson prepares {lesson.prepares}. The stage itself is ticked only with its own
              evidence.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}

/** Store a finished session in the local database. */
async function saveRun(lesson: Lesson, logs: Record<string, TaskLog>, narrator: string) {
  // Each question becomes a review card, scheduled by how it went today.
  await addLessonCards(
    lesson.id,
    lesson.tasks.map((t) => ({ id: t.id, ...logs[t.id] })),
  );
  return db.lessonRuns.add({
    lessonId: lesson.id,
    finishedAt: Date.now(),
    narrator,
    tasks: lesson.tasks.map((t) => ({ id: t.id, ...logs[t.id] })),
  });
}

interface ViewProps<T> {
  task: T;
  log: TaskLog;
  update: (id: string, patch: Partial<TaskLog>) => void;
  say: (key: string, text: string) => void;
  onSolved: (t: Task) => void;
}

function Hints({ task, log, update, say }: Omit<ViewProps<Task>, "onSolved">) {
  const shown = task.hints.slice(0, log.hints);
  const more = log.hints < task.hints.length && !log.solved;
  return (
    <div className="stack-xs">
      {shown.map((h, i) => (
        <p key={i} className="hint small">
          <Lightbulb size={14} aria-hidden="true" /> {h}
        </p>
      ))}
      {more && (
        <button
          className="icon-text ghost"
          onClick={() => {
            update(task.id, { hints: log.hints + 1 });
            say(`${task.id}.hint.${log.hints}`, task.hints[log.hints]);
          }}
        >
          <Lightbulb size={16} aria-hidden="true" /> {log.hints === 0 ? "Hint" : "Smaller hint"}
        </button>
      )}
    </div>
  );
}

function ChoiceView({ task, log, update, say, onSolved }: ViewProps<ChoiceTask>) {
  const [picked, setPicked] = useState<string | null>(null);
  const choose = (id: string) => {
    if (log.solved) return;
    setPicked(id);
    if (id === task.correct) {
      update(task.id, { attempts: log.attempts + 1 });
      onSolved(task);
    } else {
      update(task.id, { attempts: log.attempts + 1 });
      say(`${task.id}.why.${id}`, task.why[id]);
    }
  };
  return (
    <>
      <p>{task.prompt}</p>
      <div className="options">
        {task.options.map((o) => {
          const state = picked === o.id ? (o.id === task.correct ? "right" : "wrong") : "";
          return (
            <button
              key={o.id}
              className={`option ${state}`}
              onClick={() => choose(o.id)}
              aria-pressed={picked === o.id}
            >
              {state === "right" && <Check size={16} aria-hidden="true" />}
              {state === "wrong" && <X size={16} aria-hidden="true" />}
              {o.text}
            </button>
          );
        })}
      </div>
      {picked && (
        <p
          className={`feedback small ${picked === task.correct ? "ok-text" : "warn-text"}`}
          role="status"
        >
          {picked === task.correct ? task.explain : task.why[picked]}
        </p>
      )}
      <Hints task={task} log={log} update={update} say={say} />
    </>
  );
}

function NumberView({
  task,
  expected,
  log,
  update,
  say,
  onSolved,
}: ViewProps<NumberTask> & { expected: number }) {
  const [raw, setRaw] = useState("");
  const [result, setResult] = useState<{ value: number; ok: boolean } | null>(null);
  const [error, setError] = useState("");

  const check = () => {
    const value = task.parse === "angle" ? parseAngle(raw) : parseNumber(raw);
    if (value === null) {
      setError(
        task.parse === "angle"
          ? "Type a number like 1.57, or use pi, like pi/2."
          : "Type a number, like 0.04 or 7788.",
      );
      return;
    }
    setError("");
    const ok = Math.abs(value - expected) <= task.tolerance;
    setResult({ value, ok });
    update(task.id, { attempts: log.attempts + 1 });
    if (ok) {
      onSolved(task);
    } else {
      const low = value < expected;
      say(`${task.id}.${low ? "tooLow" : "tooHigh"}`, low ? task.tooLow : task.tooHigh);
    }
  };

  return (
    <>
      <p>{task.prompt}</p>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          check();
        }}
      >
        <input
          className="num-input mono"
          value={raw}
          onChange={(e) => {
            setRaw(e.target.value);
            setError("");
          }}
          placeholder={task.parse === "angle" ? "3.14 or pi" : "your answer"}
          aria-label={`Answer in ${task.unit}`}
          disabled={log.solved}
        />
        <span className="mono small muted">{task.unit}</span>
        <button type="submit" disabled={log.solved}>
          Check
        </button>
      </form>
      {error && (
        <p className="warn-text small" role="alert">
          {error}
        </p>
      )}
      {result && (
        <p className={`feedback small ${result.ok ? "ok-text" : "warn-text"}`} role="status">
          You: {fmt(result.value)} {task.unit} · computed: {fmt(expected)} {task.unit} ·{" "}
          {result.ok ? task.explain : result.value < expected ? task.tooLow : task.tooHigh}
        </p>
      )}
      <Hints task={task} log={log} update={update} say={say} />
    </>
  );
}

/** Show enough digits for small and large answers alike. */
function fmt(n: number) {
  return Math.abs(n) >= 100 ? n.toFixed(1) : Number(n.toPrecision(4)).toString();
}
