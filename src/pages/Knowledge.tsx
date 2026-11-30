import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Square, Volume2 } from "lucide-react";
import { CONCEPTS, depths, unlocks, type Concept } from "../knowledge/knowledge";
import { db } from "../data/db";
import { PROJECTS } from "../data/projects";
import { findLesson } from "../lessons/registry";
import { EXPERIMENTS } from "../lab/data";
import { player, usePlayer } from "../audio/player";

type Status = "new" | "learning" | "shaky" | "solid";
const AREA_COLOR: Record<Concept["area"], string> = {
  Mathematics: "#6aa8ff",
  Physics: "#ffb547",
  Computing: "#c46cff",
};
const STATUS_LABEL: Record<Status, string> = {
  new: "not started",
  learning: "learning",
  shaky: "needs review",
  solid: "solid",
};

/** The concept map: what each idea needs, what it unlocks, and where you use it. */
export function Knowledge() {
  const [params, setParams] = useSearchParams();
  const selectedId = params.get("c") ?? "vectors";
  const selected = CONCEPTS.find((c) => c.id === selectedId) ?? CONCEPTS[0];
  const runs = useLiveQuery(() => db.lessonRuns.toArray(), []);
  const cards = useLiveQuery(() => db.reviewCards.toArray(), []);
  const stages = useLiveQuery(() => db.stageState.toArray(), []);

  /** How well a concept is known, from its lessons' review cards and verified stages. */
  const status = (c: Concept): Status => {
    const mine = (cards ?? []).filter((k) => c.lessons.includes(k.lessonId));
    const usedDone = (stages ?? []).some(
      (s) =>
        s.status === "done" &&
        c.usedIn.some((u) => u.projectId === s.projectId && u.stages.includes(s.stageId)),
    );
    const lessonDone = (runs ?? []).some((r) => c.lessons.includes(r.lessonId));
    if (mine.some((k) => k.lastOutcome === "again" || k.lastOutcome === "hard")) return "shaky";
    if (mine.length > 0 && mine.every((k) => k.reviews >= 2)) return "solid";
    return lessonDone || usedDone || mine.length > 0 ? "learning" : "new";
  };

  const layout = useMemo(() => {
    const d = depths();
    const cols: Concept[][] = [];
    for (const c of CONCEPTS) (cols[d[c.id]] ??= []).push(c);
    const order = { Mathematics: 0, Physics: 1, Computing: 2 } as const;
    cols.forEach((col) =>
      col.sort((a, b) => order[a.area] - order[b.area] || a.title.localeCompare(b.title)),
    );
    const colW = 214;
    const rowH = 34;
    const pos: Record<string, { x: number; y: number }> = {};
    cols.forEach((col, i) =>
      col.forEach((c, j) => (pos[c.id] = { x: 16 + i * colW, y: 24 + j * rowH })),
    );
    const height = 40 + Math.max(...cols.map((c) => c.length)) * rowH;
    return { pos, width: 16 + cols.length * colW, height };
  }, []);

  const s = usePlayer();
  const speaking = s.aside?.key === selected.id;
  const related = new Set([...selected.prereqs, ...unlocks(selected.id).map((c) => c.id)]);

  return (
    <div className="stack knowledge">
      <header className="stack-sm">
        <span className="eyebrow">Knowledge library</span>
        <h1>Every idea, linked to where you need it.</h1>
        <p className="muted">
          {CONCEPTS.length} concepts. Left to right: from foundations to the ideas built on them.
          Click one.
        </p>
        <div className="row small">
          {(Object.keys(AREA_COLOR) as Concept["area"][]).map((a) => (
            <span key={a} className="row-inline">
              <span className="legend-dot" style={{ background: AREA_COLOR[a] }} /> {a}
            </span>
          ))}
        </div>
      </header>

      <div className="knowledge-grid">
        <aside className="panel stack-sm concept-detail" aria-live="polite">
          <span className="eyebrow" style={{ color: AREA_COLOR[selected.area] }}>
            {selected.area} · {STATUS_LABEL[status(selected)]}
          </span>
          <h2>{selected.title}</h2>
          <p>{selected.summary}</p>
          <div>
            <button
              className={`icon-text listen-btn ${speaking ? "on" : ""}`}
              onClick={() =>
                speaking
                  ? player.stop()
                  : void player.read(
                      "knowledge",
                      { key: selected.id, text: selected.speech ?? selected.summary },
                      `Concept · ${selected.title}`,
                    )
              }
            >
              {speaking ? <Square size={14} /> : <Volume2 size={15} />}{" "}
              {speaking ? "Stop" : "Listen"}
            </button>
          </div>

          {selected.prereqs.length > 0 && (
            <ChipRow
              title="Builds on"
              ids={selected.prereqs}
              onPick={(id) => setParams({ c: id })}
            />
          )}
          {unlocks(selected.id).length > 0 && (
            <ChipRow
              title="Unlocks"
              ids={unlocks(selected.id).map((c) => c.id)}
              onPick={(id) => setParams({ c: id })}
            />
          )}

          {selected.lessons.length > 0 && (
            <div className="stack-xs">
              <span className="eyebrow">Learn it</span>
              {selected.lessons.map((l) => (
                <Link key={l} to={`/studio/${l}`} className="small-link">
                  Lesson · {findLesson(l)?.title}
                </Link>
              ))}
            </div>
          )}
          {selected.lab.length > 0 && (
            <div className="stack-xs">
              <span className="eyebrow">Play with it</span>
              {selected.lab.map((e) => (
                <Link key={e} to={`/lab/${e}`} className="small-link">
                  Lab · {EXPERIMENTS.find((x) => x.id === e)?.title}
                </Link>
              ))}
            </div>
          )}
          <div className="stack-xs">
            <span className="eyebrow">Used in</span>
            {selected.usedIn.map((u) => {
              const p = PROJECTS.find((x) => x.id === u.projectId)!;
              return (
                <Link key={u.projectId} to={`/projects/${u.projectId}`} className="small-link">
                  L{p.level} · P{p.number} {p.shortName} ·{" "}
                  {p.stageUnit === "phase" ? "phases" : "stages"} {u.stages.join(", ")}
                </Link>
              );
            })}
          </div>
        </aside>
        <section className="panel concept-map-wrap" aria-label="Concept map">
          <svg
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            className="concept-map"
            style={{ minWidth: layout.width * 0.75 }}
          >
            {CONCEPTS.flatMap((c) =>
              c.prereqs.map((p) => {
                const a = layout.pos[p];
                const b = layout.pos[c.id];
                const hot = c.id === selected.id || p === selected.id;
                return (
                  <path
                    key={`${p}-${c.id}`}
                    d={`M${a.x + 186},${a.y} C${a.x + 202},${a.y} ${b.x - 16},${b.y} ${b.x},${b.y}`}
                    fill="none"
                    stroke={hot ? "#5fe3c4" : "rgba(220,235,255,0.09)"}
                    strokeWidth={hot ? 1.6 : 1}
                  />
                );
              }),
            )}
            {CONCEPTS.map((c) => {
              const p = layout.pos[c.id];
              const st = status(c);
              const isSel = c.id === selected.id;
              const dim = !isSel && !related.has(c.id);
              return (
                <g
                  key={c.id}
                  transform={`translate(${p.x} ${p.y})`}
                  className={`concept-node ${isSel ? "sel" : ""} ${dim ? "dim" : ""}`}
                  onClick={() => setParams({ c: c.id })}
                  role="button"
                  tabIndex={0}
                  aria-label={`${c.title}, ${STATUS_LABEL[st]}`}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setParams({ c: c.id })}
                >
                  <rect x={0} y={-12} width={186} height={24} rx={6} className={`status-${st}`} />
                  <circle cx={10} cy={0} r={4} fill={AREA_COLOR[c.area]} />
                  <title>{c.title}</title>
                  <text x={20} y={4}>
                    {c.title.length > 26 ? c.title.slice(0, 25) + "…" : c.title}
                  </text>
                </g>
              );
            })}
          </svg>
        </section>
      </div>
    </div>
  );
}

function ChipRow({
  title,
  ids,
  onPick,
}: {
  title: string;
  ids: string[];
  onPick: (id: string) => void;
}) {
  return (
    <div className="stack-xs">
      <span className="eyebrow">{title}</span>
      <div className="tags">
        {ids.map((id) => (
          <button key={id} className="tag chip-btn" onClick={() => onPick(id)}>
            {CONCEPTS.find((c) => c.id === id)?.title}
          </button>
        ))}
      </div>
    </div>
  );
}
