import { useCallback, useMemo } from "react";
import { LabCanvas } from "../lab/LabShell";
import { simulateOrbit } from "../science/orbit";
import { C, MONO, tone, type SceneDef, type SceneProps } from "./types";

const MU = 3.986e14; // m³/s², P5 key numbers
const R = 6.371e6; // m
const R0 = R + 200_000; // launch radius: 200 km up

/**
 * P5: Newton's cannon. Launch sideways at 200 km with speed v (m/s).
 * Real gravity mu / r², RK4, no air (as in P5 Stage 2). Value: v.
 */
function View({ show, focus, vals }: SceneProps) {
  const v = vals.v ?? 7788;
  const has = (l: string) => show.includes(l);
  const sim = useMemo(() => simulateOrbit(MU, [0, R0, v, 0], 10, 1600, R), [v]);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const s = (Math.min(w, h) / 2 - 20) / (2.2 * R);
      const cx = w / 2;
      const cy = h / 2 + 30;
      const g = ctx.createRadialGradient(cx - 40, cy - 40, 10, cx, cy, R * s);
      g.addColorStop(0, "#2d6fb3");
      g.addColorStop(1, "#0f2c4f");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, R * s, 0, 2 * Math.PI);
      ctx.fill();
      if (has("circle")) {
        ctx.setLineDash([3, 5]);
        ctx.strokeStyle = tone(focus, "circle", C.dim);
        ctx.beginPath();
        ctx.arc(cx, cy, R0 * s, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (has("path")) {
        ctx.strokeStyle = tone(focus, "path", sim.crashed ? C.danger : C.signal);
        ctx.lineWidth = 2;
        ctx.beginPath();
        sim.path.forEach(([x, y], i) =>
          i ? ctx.lineTo(cx + x * s, cy - y * s) : ctx.moveTo(cx + x * s, cy - y * s),
        );
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      // Cannon on top of the world
      ctx.fillStyle = C.ink;
      ctx.beginPath();
      ctx.arc(cx, cy - R0 * s, 4, 0, 2 * Math.PI);
      ctx.fill();
      ctx.font = MONO;
      ctx.fillStyle = tone(focus, "speed", C.explain);
      ctx.fillText(`v = ${Math.round(v).toLocaleString()} m/s`, 12, 22);
      ctx.fillStyle = C.text;
      ctx.fillText(sim.crashed ? "falls back to Earth" : "keeps missing the ground: orbit", 12, 42);
    },
    [sim, v, focus, show], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return (
    <LabCanvas
      width={560}
      height={520}
      draw={draw}
      label={`Launch at ${Math.round(v)} m/s: ${sim.crashed ? "falls back" : "orbits"}`}
    />
  );
}

export const cannonScene: SceneDef = {
  View,
  focusKeys: ["speed"],
  readout: (v) => {
    const vc = Math.sqrt(MU / R0);
    return `v = ${Math.round(v.v ?? 7788).toLocaleString()} m/s · circular speed √(mu / r) = ${Math.round(vc).toLocaleString()} m/s`;
  },
};
