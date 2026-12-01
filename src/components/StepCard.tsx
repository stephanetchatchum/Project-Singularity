import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Copy, Headphones, LifeBuoy, Volume2, Wrench } from "lucide-react";
import {
  commandsFor,
  COMPUTER_STAGE,
  RUNG_NAMES,
  stepKey,
  stepSpeech,
  taskFor,
  type BuildStep,
} from "../build/guide";
import { setOs, useOs, type How } from "../build/progress";
import {
  checkPytest,
  checkRed,
  compareNumbers,
  DEBUG_LADDER,
  describeComparison,
  STUCK_MIN,
  type Comparison,
} from "../session/session";
import { EvidenceForm } from "./EvidenceForm";
import { player } from "../audio/player";
import { db } from "../data/db";

export interface StepCardProps {
  projectId: string;
  stageId: string;
  step: BuildStep;
  index: number;
  total: number;
  done: boolean;
  verified: boolean;
  label: string;
  lesson?: { id: string; title: string; minutes: number };
  onDone: (how: How) => void;
}

/**
 * One build step in the coach's shape: STEP n of m · title · about N min,
 * Do this, Run, You should see, Why. Paper answers stay hidden until he types
 * his own number. Help comes one rung at a time, after "what did you try?".
 */
export function StepCard(props: StepCardProps) {
  const { projectId, stageId, step, index, total, done, verified, label, lesson, onDone } = props;
  const os = useOs();
  const commands = commandsFor(step, os);
  const hasOs = Boolean(step.unix || step.unixTask);
  const scope = stageId === COMPUTER_STAGE ? "build-computer" : `build-${projectId}`;
  const listen = () =>
    void player.read(scope, { key: stepKey(stageId, step.id), text: stepSpeech(step, os) }, label);

  return (
    <section className="panel build-card stack">
      <div className="row-between">
        <span className="eyebrow">
          Step {index + 1} of {total} · about {step.minutes} min
        </span>
        <button type="button" className="button ghost small" onClick={listen}>
          <Volume2 size={14} aria-hidden="true" /> Listen
        </button>
      </div>

      <h1 className="build-title">{step.title}</h1>

      <div className="card-row">
        <span className="card-label">Do this</span>
        <p className="build-task">{taskFor(step, os)}</p>
      </div>

      {step.list && (
        <ol className="build-list">
          {step.list.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      )}

      {lesson && (
        <Link to={`/studio/${lesson.id}?play=1`} className="small-link">
          <Headphones size={14} aria-hidden="true" /> Need the idea first? {lesson.title} (
          {lesson.minutes} min)
        </Link>
      )}

      {hasOs && (
        <div className="os-switch" role="group" aria-label="Your computer">
          {(["win", "unix"] as const).map((o) => (
            <button
              key={o}
              type="button"
              className={`pick chip-btn ${os === o ? "on" : ""}`}
              aria-pressed={os === o}
              onClick={() => void setOs(o)}
            >
              {o === "win" ? "Windows (Git Bash)" : "Mac / Linux"}
            </button>
          ))}
        </div>
      )}

      {commands.length > 0 && (
        <div className="card-row">
          <span className="card-label">Run</span>
          <div className="stack-xs grow">
            {commands.map((c) => (
              <CommandLine key={c} text={c} />
            ))}
          </div>
        </div>
      )}

      {step.see && !step.reveal && (
        <div className="see-box">
          <span className="eyebrow">You should see</span>
          <p>{step.see}</p>
        </div>
      )}

      {step.why && <p className="small muted">Why: {step.why}</p>}

      {step.kind === "check" ? (
        done ? (
          <p className="ok-text">
            <Check size={16} aria-hidden="true" /> Verified.
          </p>
        ) : (
          <EvidenceForm projectId={projectId} stageId={stageId} />
        )
      ) : done ? (
        <p className={verified ? "ok-text" : "muted"}>
          <Check size={16} aria-hidden="true" />{" "}
          {verified ? "Verified: your output matched." : "Done (you reported)."}
        </p>
      ) : (
        <Finish step={step} onDone={onDone} />
      )}

      {!done && step.kind === "do" && <Stuck projectId={projectId} stageId={stageId} step={step} />}
    </section>
  );
}

/** How a step is finished: a typed number, pasted pytest output, or his word. */
function Finish({ step, onDone }: { step: BuildStep; onDone: (how: How) => void }) {
  const [text, setText] = useState("");
  const [result, setResult] = useState<Comparison | null>(null);
  const [pytestMsg, setPytestMsg] = useState<{ ok: boolean; message: string } | null>(null);

  if (step.expect) {
    const e = step.expect;
    const tried = result !== null && result.verdict !== "unreadable";
    return (
      <div className="stack-sm">
        <form
          className="answer-row"
          onSubmit={(ev) => {
            ev.preventDefault();
            setResult(compareNumbers(text, e));
          }}
        >
          <label className="card-label" htmlFor={`ans-${step.id}`}>
            {step.reveal ? "Your number first" : "What you got"}
          </label>
          <input
            id={`ans-${step.id}`}
            className="ev-input num-input"
            value={text}
            placeholder={e.label}
            onChange={(ev) => setText(ev.target.value)}
            aria-label={e.label}
          />
          <button type="submit" className="button">
            Compare
          </button>
        </form>
        {result && (
          <p
            role="status"
            className={
              result.verdict === "matches"
                ? "ok-text"
                : result.verdict === "close"
                  ? "warn-text"
                  : "danger-text"
            }
          >
            {describeComparison(result, e)}
          </p>
        )}
        {step.reveal && step.see && tried && (
          <div className="see-box">
            <span className="eyebrow">Answer</span>
            <p>{step.see}</p>
          </div>
        )}
        {result?.verdict === "wrong" && !step.reveal && <DebugLadder />}
        {result?.verdict === "matches" ? (
          <button
            type="button"
            className="button primary start-btn done-btn"
            onClick={() => onDone("verified")}
          >
            <Check size={18} aria-hidden="true" /> Next step
          </button>
        ) : (
          tried &&
          step.reveal && (
            <button type="button" className="button ghost small" onClick={() => onDone("reported")}>
              I see where mine differs. Continue (counts as reported)
            </button>
          )
        )}
      </div>
    );
  }

  if (step.pytest || step.red) {
    const need = step.pytest ?? 0;
    const check = step.red ? checkRed : (t: string) => checkPytest(t, need);
    return (
      <div className="stack-sm">
        <label className="card-label" htmlFor={`py-${step.id}`}>
          Paste pytest's last line
        </label>
        <textarea
          id={`py-${step.id}`}
          className="ev-text mono"
          rows={2}
          value={text}
          placeholder="e.g. ===== 3 passed in 0.12s ====="
          onChange={(ev) => setText(ev.target.value)}
        />
        <div className="row-inline">
          <button type="button" className="button" onClick={() => setPytestMsg(check(text))}>
            Check
          </button>
          {pytestMsg && (
            <span role="status" className={pytestMsg.ok ? "ok-text" : "danger-text"}>
              {pytestMsg.message}
            </span>
          )}
        </div>
        {pytestMsg && !pytestMsg.ok && !step.red && <DebugLadder />}
        {pytestMsg?.ok && (
          <button
            type="button"
            className="button primary start-btn done-btn"
            onClick={() => onDone("verified")}
          >
            <Check size={18} aria-hidden="true" /> Next step
          </button>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      className="button primary start-btn done-btn"
      onClick={() => onDone("reported")}
    >
      <Check size={18} aria-hidden="true" /> Done
    </button>
  );
}

function DebugLadder() {
  return (
    <div className="debug-ladder">
      <span className="eyebrow">
        <Wrench size={12} aria-hidden="true" /> Find the first wrong line
      </span>
      <ol className="small">
        {DEBUG_LADDER.map((q) => (
          <li key={q}>{q}</li>
        ))}
      </ol>
    </div>
  );
}

/**
 * The hint ladder. First "What did you try, and what did you see?" (saved to
 * notes), then one rung at a time. Tips (set-up fixes) sit at the bottom.
 */
function Stuck({
  projectId,
  stageId,
  step,
}: {
  projectId: string;
  stageId: string;
  step: BuildStep;
}) {
  const [open, setOpen] = useState(false);
  const [tried, setTried] = useState("");
  const [rung, setRung] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const rungs = step.rungs ?? [];

  // Minutes on this step, for the 45-minute rule.
  useEffect(() => {
    const id = window.setInterval(() => setMinutes((m) => m + 1), 60_000);
    return () => window.clearInterval(id);
  }, []);

  if (rungs.length === 0 && !step.tips?.length) return null;

  const saveTried = async () => {
    const now = Date.now();
    await db.notes.add({
      projectId,
      stageId,
      text: `Tried on “${step.title}”: ${tried.trim()}`,
      createdAt: now,
      updatedAt: now,
    });
    setRung(1);
  };

  return (
    <div className="stack-xs stuck">
      {minutes >= STUCK_MIN && (
        <p className="warn-text small" role="status">
          {minutes} minutes on this step. Write down what you tried, take a 5-minute break, then
          open the next rung.
        </p>
      )}
      {!open ? (
        <button type="button" className="button ghost small hint-btn" onClick={() => setOpen(true)}>
          <LifeBuoy size={14} aria-hidden="true" /> Stuck?
        </button>
      ) : rung === 0 && rungs.length > 0 ? (
        <form
          className="stack-xs"
          onSubmit={(e) => {
            e.preventDefault();
            if (tried.trim()) void saveTried();
          }}
        >
          <label className="card-label" htmlFor={`tried-${step.id}`}>
            What did you try, and what did you see? Paste the exact error or output.
          </label>
          <textarea
            id={`tried-${step.id}`}
            className="ev-text mono"
            rows={3}
            value={tried}
            onChange={(e) => setTried(e.target.value)}
          />
          <button type="submit" className="button small" disabled={!tried.trim()}>
            Show the first rung
          </button>
        </form>
      ) : (
        <div className="stack-xs">
          {rungs.slice(0, rung).map((h, i) => (
            <div key={i} className="rung">
              <span className="eyebrow">
                Rung {i + 1} · {RUNG_NAMES[i]}
              </span>
              {i === 3 ? <pre className="rung-code">{h}</pre> : <p>{h}</p>}
            </div>
          ))}
          {rung < rungs.length && (
            <button
              type="button"
              className="button ghost small hint-btn"
              onClick={() => setRung(rung + 1)}
            >
              I tried that and I'm still stuck: rung {rung + 1}
            </button>
          )}
          {rung >= rungs.length && rungs.length > 0 && (
            <p className="small muted">
              That's the last rung. The full solution is never shown here: retype your attempt from
              the rungs, run it, and compare what you see.
            </p>
          )}
        </div>
      )}
      {open && step.tips && (
        <ul className="small muted tips">
          {step.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CommandLine({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="command-line">
      <code>{text}</code>
      <button
        type="button"
        className="button ghost small"
        aria-label={`Copy: ${text}`}
        onClick={() => {
          void navigator.clipboard?.writeText(text).then(() => setCopied(true));
        }}
      >
        {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
