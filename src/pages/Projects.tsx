import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { db } from "../data/db";
import { PROJECTS_BY_LEVEL } from "../data/projects";
import { StatusChip } from "../components/StatusChip";

/** Project library. Stage roadmaps (verbatim from the specs) arrive in M2. */
export function Projects() {
  const states = useLiveQuery(() => db.projectState.toArray(), []);
  const stageRows = useLiveQuery(() => db.stageState.toArray(), []);
  const doneCount = (id: string) =>
    (stageRows ?? []).filter(
      (r) => r.projectId === id && r.status === "done" && !r.stageId.includes("."),
    ).length;
  const byId = new Map((states ?? []).map((s) => [s.id, s]));

  return (
    <div className="stack">
      <header className="stack-sm">
        <span className="eyebrow">Project library</span>
        <h1>Eight builds, easiest first.</h1>
      </header>
      <ol className="project-list">
        {PROJECTS_BY_LEVEL.map((p) => {
          const s = byId.get(p.id);
          return (
            <li key={p.id} className="panel project-row linked">
              <span className="project-num mono" title={`Level ${p.level}`}>
                {String(p.level).padStart(2, "0")}
              </span>
              <div className="stack-xs">
                <h3>
                  <Link to={`/projects/${p.id}`} className="stretched">
                    {p.title}
                  </Link>
                </h3>
                <span className="eyebrow">
                  Level {p.level} · Project {p.number}
                </span>
                <p className="muted small">{p.goal}</p>
                <p className="small level-why">{p.levelWhy}</p>
                {s?.note && <p className="small note">{s.note}</p>}
                <div className="tags">
                  {p.technologies.map((t) => (
                    <span key={t} className="tag mono">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
              <div className="project-side">
                {s && <StatusChip status={s.status} source={s.statusSource} />}
                <span className="mono small muted">
                  {doneCount(p.id)} / {p.stageCount} {p.stageUnit}s
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
