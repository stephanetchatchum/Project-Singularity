import { useCallback } from "react";
import { LabCanvas } from "../lab/LabShell";
import { arrow, C, MONO, tone, type SceneDef, type SceneProps } from "./types";

/**
 * P1: the sun's pull on a probe. a = G M / r², pointing at the sun.
 * Toy units of the P1 spec: G = 1, sun mass 1. Values: r (distance).
 */
function View({ show, focus, vals }: SceneProps) {
  const r = vals.r ?? 5;
  const a = 1 / (r * r); // G M / r²
  const has = (l: string) => show.includes(l);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const s = (w - 120) / 12; // pixels per unit
      const sx = 70;
      const sy = h / 2;
      if (has("grid")) {
        ctx.strokeStyle = C.grid;
        for (let k = 1; k <= 11; k++) {
          ctx.beginPath();
          ctx.moveTo(sx + k * s, sy - 8);
          ctx.lineTo(sx + k * s, sy + 8);
          ctx.stroke();
        }
        ctx.fillStyle = C.dim;
        ctx.font = MONO;
        [1, 2, 5, 10].forEach((k) => ctx.fillText(String(k), sx + k * s - 4, sy + 26));
      }
      // Sun
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 34);
      g.addColorStop(0, "#fff6dc");
      g.addColorStop(0.5, "#ffc35a");
      g.addColorStop(1, "rgba(255,181,71,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 34, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = C.text;
      ctx.font = MONO;
      ctx.fillText("sun, M = 1", sx - 34, sy - 44);
      const px = sx + r * s;
      if (has("r")) {
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = tone(focus, "r", C.text);
        ctx.beginPath();
        ctx.moveTo(sx, sy + 46);
        ctx.lineTo(px, sy + 46);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = tone(focus, "r", C.text);
        ctx.fillText(`r = ${r.toFixed(2)}`, (sx + px) / 2 - 30, sy + 66);
      }
      if (has("probe")) {
        ctx.fillStyle = C.ink;
        ctx.beginPath();
        ctx.arc(px, sy, 6, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillText("probe", px - 18, sy - 16);
      }
      if (has("direction")) {
        // Unit arrow (r_sun − r) / |r_sun − r|: length 1 unit, direction only.
        arrow(ctx, px, sy - 34, px - s, sy - 34, tone(focus, "direction", C.progress));
        ctx.fillStyle = tone(focus, "direction", C.progress);
        ctx.fillText("direction, length 1", px - s - 10, sy - 44);
      }
      if (has("arrow")) {
        // Pull arrow, drawn 120 units long per unit of acceleration (capped).
        const len = Math.min(r * s - 40, a * 120 * s);
        arrow(ctx, px, sy, px - len, sy, tone(focus, "arrow", C.signal), 3);
      }
      if (has("readouts")) {
        ctx.fillStyle = tone(focus, "readouts", C.text);
        ctx.font = MONO;
        ctx.fillText(`a = G M / r² = 1 / ${(r * r).toFixed(2)} = ${a.toFixed(4)}`, 20, 28);
      }
    },
    [r, a, focus, show], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return (
    <LabCanvas
      width={720}
      height={300}
      draw={draw}
      label={`Probe at r = ${r.toFixed(2)}, pull ${a.toFixed(4)}`}
    />
  );
}

export const gravityScene: SceneDef = {
  View,
  readout: (v) => {
    const r = v.r ?? 5;
    return `r = ${r.toFixed(2)} · a = 1 / r² = ${(1 / (r * r)).toFixed(4)}`;
  },
};
