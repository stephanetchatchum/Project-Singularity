import { PROJECTS_BY_LEVEL } from "../data/projects";
import { setFocusProject, useFocusProject } from "../data/focus";

/** Choose any project to work on. One tap; no order is enforced. */
export function ProjectPicker() {
  const focus = useFocusProject();
  if (!focus) return null;
  return (
    <section className="panel stack-sm">
      <div className="row-between">
        <span className="eyebrow">Working on · pick any project</span>
        {focus.chosen && (
          <button className="small-link link-btn" onClick={() => void setFocusProject(null)}>
            Back to easiest-first
          </button>
        )}
      </div>
      <div className="picker" role="radiogroup" aria-label="Project to work on">
        {PROJECTS_BY_LEVEL.map((p) => {
          const on = p.id === focus.project.id;
          return (
            <button
              key={p.id}
              role="radio"
              aria-checked={on}
              className={`pick ${on ? "on" : ""}`}
              onClick={() => void setFocusProject(p.id)}
            >
              <span className="mono small">P{p.number}</span>
              <span>{p.shortName}</span>
            </button>
          );
        })}
      </div>
      {!focus.chosen && (
        <p className="small muted">
          Suggested: the easiest project not finished. Tap another to switch; you can change any
          time.
        </p>
      )}
    </section>
  );
}
