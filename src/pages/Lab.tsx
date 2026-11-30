import { Link, useParams } from "react-router-dom";
import { FlaskConical, ShieldCheck } from "lucide-react";
import { EXPERIMENTS } from "../lab/data";
import { PROJECTS } from "../data/projects";
import { Integrators } from "../lab/experiments/Integrators";
import { Orbits } from "../lab/experiments/Orbits";
import { Ndvi } from "../lab/experiments/Ndvi";
import { EField } from "../lab/experiments/EField";
import { PhotonFan } from "../lab/experiments/PhotonFan";
import { RocketEquation } from "../lab/experiments/RocketEquation";
import { Landing } from "../lab/experiments/Landing";
import { HeatWave } from "../lab/experiments/HeatWave";
import { Fluid } from "../lab/experiments/Fluid";

const VIEWS: Record<string, () => React.JSX.Element> = {
  integrators: Integrators,
  orbits: Orbits,
  ndvi: Ndvi,
  efield: EField,
  "photon-fan": PhotonFan,
  "rocket-equation": RocketEquation,
  landing: Landing,
  "heat-wave": HeatWave,
  fluid: Fluid,
};

const level = (projectId: string) => PROJECTS.find((p) => p.id === projectId)!.level;

/** The experiment list, easiest project first. */
export function Lab() {
  const list = [...EXPERIMENTS].sort((a, b) => level(a.projectId) - level(b.projectId));
  return (
    <div className="stack">
      <header className="stack-sm">
        <span className="eyebrow">Experiment lab</span>
        <h1>Change a number. See what happens.</h1>
        <p className="muted">
          Every experiment runs tested code. “Validated” means it reproduces your specs&apos;
          hand-checks; “illustration” says so honestly.
        </p>
      </header>
      <ul className="lab-grid">
        {list.map((e) => {
          const p = PROJECTS.find((x) => x.id === e.projectId)!;
          return (
            <li key={e.id} className="panel lab-card">
              <span className="eyebrow">
                Level {p.level} · P{p.number} {p.shortName}
              </span>
              <h3>
                <Link to={`/lab/${e.id}`} className="stretched">
                  {e.title}
                </Link>
              </h3>
              <span className={`small ${e.kind === "validated" ? "ok-text" : "warn-text"}`}>
                {e.kind === "validated" ? (
                  <ShieldCheck size={13} aria-hidden="true" />
                ) : (
                  <FlaskConical size={13} aria-hidden="true" />
                )}{" "}
                {e.kind === "validated" ? "Validated" : "Illustration"}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Experiment() {
  const { experimentId = "" } = useParams();
  const View = VIEWS[experimentId];
  return View ? <View /> : <p>Experiment not found.</p>;
}
