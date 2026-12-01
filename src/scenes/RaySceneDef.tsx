import { RayScene, UGraph } from "./RayScene";
import type { SceneDef, SceneProps } from "./types";
import { traceRay } from "../science/photonOrbit";

/** P4 flat-space ray, as a registry scene. */
function View({ show, focus, vals }: SceneProps) {
  const b = vals.b ?? 10;
  const phi = vals.phi ?? null;
  return (
    <>
      <RayScene b={b} show={show as never} phi={phi} focus={focus as never} />
      {show.includes("graph") && (
        <UGraph
          b={b}
          phi={show.includes("photon") ? phi : null}
          focus={focus === "graph"}
          uMax={show.includes("photon") ? 0.125 : 1 / 3}
        />
      )}
    </>
  );
}

export const raySceneDef: SceneDef = {
  View,
  readout: (v) =>
    `b = ${(v.b ?? 10).toFixed(1)} · peak u = 1/b = ${(1 / (v.b ?? 10)).toFixed(3)} · RK4 exit φ = ${traceRay(v.b ?? 10, "flat").phiEnd.toFixed(4)}`,
};
