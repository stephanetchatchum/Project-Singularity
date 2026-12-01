import { useCallback, useMemo } from "react";
import { LabCanvas } from "../lab/LabShell";
import { Fluid2D } from "../science/fluid";
import { arrow, C, MONO, tone, type SceneDef, type SceneProps } from "./types";

const N = 14;

/** A flow that pushes out of the centre (divergent) plus a swirl, and its projection. */
function flows() {
  const raw = new Fluid2D(N);
  for (let j = 1; j <= N; j++)
    for (let i = 1; i <= N; i++) {
      const x = (i - (N + 1) / 2) / N;
      const y = (j - (N + 1) / 2) / N;
      const bump = Math.exp(-((x * x + y * y) / 0.06));
      raw.u[raw.ix(i, j)] = 1.6 * x * bump - 1.2 * y * bump; // outward + swirl
      raw.v[raw.ix(i, j)] = 1.6 * y * bump + 1.2 * x * bump;
    }
  const proj = new Fluid2D(N);
  proj.u.set(raw.u);
  proj.v.set(raw.v);
  proj.project(600);
  return { raw, proj };
}

/** Central-difference divergence at cell (i, j), 1 cell = 1/N. */
function div(f: Fluid2D, i: number, j: number) {
  const k = f.ix(i, j);
  return 0.5 * N * (f.u[k + 1] - f.u[k - 1] + f.v[k + N + 2] - f.v[k - N - 2]);
}

/**
 * P8: divergence and projection. Value: blend (0 = raw flow, 1 = after projection).
 * Layers: arrows, div (cell colours).
 */
function View({ show, focus, vals }: SceneProps) {
  // The projection is computed once; the slider only blends the two fields.
  const { raw, proj } = useMemo(() => flows(), []);
  const t = Math.max(0, Math.min(1, vals.blend ?? 0));
  const has = (l: string) => show.includes(l);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const size = Math.min(w - 220, h - 20);
      const cell = size / N;
      const ox = 20;
      const oy = 10;
      let maxDiv = 0;
      for (let j = 2; j < N; j++)
        for (let i = 2; i < N; i++) {
          const d = (1 - t) * div(raw, i, j) + t * div(proj, i, j);
          maxDiv = Math.max(maxDiv, Math.abs(d));
          const x = ox + (i - 1) * cell;
          const y = oy + (N - j) * cell;
          if (has("div")) {
            const a = Math.min(1, Math.abs(d) / 2);
            ctx.fillStyle = d > 0 ? `rgba(255,122,122,${a * 0.7})` : `rgba(79,140,255,${a * 0.7})`;
            ctx.fillRect(x, y, cell, cell);
          }
          ctx.strokeStyle = C.grid;
          ctx.strokeRect(x, y, cell, cell);
          if (has("arrows")) {
            const k = raw.ix(i, j);
            const u = (1 - t) * raw.u[k] + t * proj.u[k];
            const v = (1 - t) * raw.v[k] + t * proj.v[k];
            const m = Math.hypot(u, v);
            if (m > 1e-3) {
              const len = Math.min(cell * 0.9, m * cell * 3);
              arrow(
                ctx,
                x + cell / 2,
                y + cell / 2,
                x + cell / 2 + (u / m) * len,
                y + cell / 2 - (v / m) * len,
                tone(focus, "arrows", C.ink),
                1.5,
              );
            }
          }
        }
      ctx.font = MONO;
      ctx.fillStyle = C.text;
      const lx = ox + size + 20;
      ctx.fillText(t < 0.5 ? "before projection" : "after projection", lx, 30);
      ctx.fillStyle = tone(focus, "div", C.text);
      ctx.fillText(`max |∇·u| = ${maxDiv.toFixed(3)}`, lx, 54);
      if (has("div")) {
        ctx.fillStyle = "rgba(255,122,122,0.7)";
        ctx.fillRect(lx, 80, 14, 14);
        ctx.fillStyle = C.text;
        ctx.fillText("∇·u > 0: spreading out", lx + 22, 92);
        ctx.fillStyle = "rgba(79,140,255,0.7)";
        ctx.fillRect(lx, 104, 14, 14);
        ctx.fillStyle = C.text;
        ctx.fillText("∇·u < 0: squeezing in", lx + 22, 116);
      }
    },
    [raw, proj, t, focus, show], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return (
    <LabCanvas
      width={720}
      height={460}
      draw={draw}
      label={`Velocity field ${t < 0.5 ? "before" : "after"} projection`}
    />
  );
}

export const divergenceScene: SceneDef = {
  View,
  readout: (v) =>
    `${(v.blend ?? 0) < 0.5 ? "before" : "after"} projection (blend ${(v.blend ?? 0).toFixed(2)})`,
};
