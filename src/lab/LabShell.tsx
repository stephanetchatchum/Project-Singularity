import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, FlaskConical, ShieldCheck, Volume2, Square } from "lucide-react";
import { EXPERIMENTS } from "./data";
import { PROJECTS } from "../data/projects";
import { player, usePlayer } from "../audio/player";

/** Common frame: title, honest badge, listen, picture, controls, readouts, things to try. */
export function LabShell({
  id,
  canvas,
  controls,
  readouts,
}: {
  id: string;
  canvas: ReactNode;
  controls: ReactNode;
  readouts: ReactNode;
}) {
  const exp = EXPERIMENTS.find((e) => e.id === id)!;
  const project = PROJECTS.find((p) => p.id === exp.projectId)!;
  const s = usePlayer();
  const speaking = s.aside?.key === exp.id;

  return (
    <div className="stack lab">
      <Link to="/lab" className="small-link back-link">
        <ArrowLeft size={14} aria-hidden="true" /> All experiments
      </Link>
      <header className="lesson-head">
        <div className="stack-xs">
          <span className="eyebrow">
            Level {project.level} · P{project.number} {project.shortName}
          </span>
          <h1>{exp.title}</h1>
        </div>
        <span
          className={exp.kind === "validated" ? "badge-validated" : "badge-illustrative"}
          title={exp.note}
        >
          {exp.kind === "validated" ? (
            <ShieldCheck size={14} aria-hidden="true" />
          ) : (
            <FlaskConical size={14} aria-hidden="true" />
          )}
          {exp.kind === "validated" ? "Validated simulation" : "Illustration"}
        </span>
      </header>
      <div className="row">
        <button
          className={`icon-text listen-btn ${speaking ? "on" : ""}`}
          onClick={() =>
            speaking
              ? player.stop()
              : void player.read("lab", { key: exp.id, text: exp.intro }, `Lab · ${exp.title}`)
          }
        >
          {speaking ? (
            <Square size={14} aria-hidden="true" />
          ) : (
            <Volume2 size={15} aria-hidden="true" />
          )}
          {speaking ? "Stop" : "Listen to the intro"}
        </button>
        <span className="small muted">{exp.note}</span>
      </div>
      <div className="lesson-grid">
        <section className="panel stage lab-stage">{canvas}</section>
        <aside className="side stack-sm">
          <div className="panel stack-sm lab-controls">{controls}</div>
          <div className="panel stack-xs readout-panel mono small">{readouts}</div>
          <div className="panel stack-sm">
            <span className="eyebrow">Try this</span>
            <ol className="spec-list small">
              {exp.tryThis.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}

/** A labelled slider with its value shown. */
export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format = (v) => String(v),
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  const id = `s-${label.replace(/\W+/g, "-")}`;
  return (
    <div className="lab-slider">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="mono small">{format(value)}</span>
    </div>
  );
}

/** One line of readout: label and value. */
export function Readout({ k, v, tone }: { k: string; v: string; tone?: "ok" | "warn" }) {
  return (
    <div className="readout-row">
      <span className="muted">{k}</span>
      <span className={tone === "ok" ? "ok-text" : tone === "warn" ? "warn-text" : ""}>{v}</span>
    </div>
  );
}

/**
 * Canvas that redraws whenever `draw` changes, sized for sharp lines on
 * high-density screens. Coordinates passed to `draw` are CSS pixels.
 */
export function LabCanvas({
  width,
  height,
  draw,
  label,
  onClick,
}: {
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  label: string;
  onClick?: (x: number, y: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = width * dpr;
    c.height = height * dpr;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    draw(ctx, width, height);
  }, [draw, width, height]);
  return (
    <canvas
      ref={ref}
      className="lab-canvas"
      style={{ aspectRatio: `${width} / ${height}` }}
      role="img"
      aria-label={label}
      onClick={(e) => {
        if (!onClick) return;
        const r = e.currentTarget.getBoundingClientRect();
        onClick(
          ((e.clientX - r.left) / r.width) * width,
          ((e.clientY - r.top) / r.height) * height,
        );
      }}
    />
  );
}
