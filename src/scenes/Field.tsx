import { useCallback } from "react";
import { LabCanvas } from "../lab/LabShell";
import { fieldAt, type Charge } from "../science/efield";
import { arrow, C, MONO, tone, type SceneDef, type SceneProps } from "./types";

/**
 * P3: the electric field of point charges, k = 1. Values: d (probe distance
 * from charge 1), q2 (second charge, 0 = absent), gap (distance between charges).
 */
function View({ show, focus, vals }: SceneProps) {
  const d = vals.d ?? 2;
  const q2 = has2(show) ? (vals.q2 ?? -1) : 0;
  const gap = vals.gap ?? 4;
  const has = (l: string) => show.includes(l);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const s = 60;
      const ox = has("second") ? w / 2 - (gap / 2) * s : 110;
      const oy = h / 2;
      const charges: Charge[] = [{ x: 0, y: 0, q: 1 }];
      if (q2 !== 0) charges.push({ x: gap, y: 0, q: q2 });
      const X = (x: number) => ox + x * s;
      const Y = (y: number) => oy - y * s;
      if (has("grid")) {
        for (let gx = -2; gx <= 11; gx += 0.75)
          for (let gy = -2.5; gy <= 2.6; gy += 0.75) {
            if (charges.some((c) => Math.hypot(gx - c.x, gy - c.y) < 0.45)) continue;
            if (X(gx) < 10 || X(gx) > w - 10) continue;
            const { ex, ey } = fieldAt(charges, gx, gy);
            const m = Math.hypot(ex, ey);
            const len = Math.min(0.6, m * 0.9) * s;
            arrow(
              ctx,
              X(gx),
              Y(gy),
              X(gx) + (ex / m) * len,
              Y(gy) - (ey / m) * len,
              `rgba(232,236,241,${Math.min(0.9, 0.2 + m)})`,
              1.4,
            );
          }
      }
      if (has("probe")) {
        const { ex, ey } = fieldAt(charges, d, 0);
        const m = Math.hypot(ex, ey);
        if (has("rline")) {
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = tone(focus, "rline", C.text);
          ctx.beginPath();
          ctx.moveTo(X(0), oy + 40);
          ctx.lineTo(X(d), oy + 40);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = tone(focus, "rline", C.text);
          ctx.font = MONO;
          ctx.fillText(`r = ${d.toFixed(2)}`, (X(0) + X(d)) / 2 - 24, oy + 58);
        }
        const len = Math.min(5, m) * s; // length shows strength, capped as the P3 guide says
        arrow(
          ctx,
          X(d),
          oy,
          X(d) + (ex / m) * len,
          oy - (ey / m) * len,
          tone(focus, "probe", C.signal),
          3,
        );
        ctx.fillStyle = C.ink;
        ctx.beginPath();
        ctx.arc(X(d), oy, 4, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = tone(focus, "probe", C.signal);
        ctx.font = MONO;
        ctx.fillText(`E = ${m.toFixed(3)}`, X(d) + 8, oy - 14);
      }
      for (const c of charges) {
        ctx.fillStyle = c.q > 0 ? C.plus : C.minus;
        ctx.beginPath();
        ctx.arc(X(c.x), Y(c.y), 16, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "18px Inter Variable, sans-serif";
        ctx.fillText(c.q > 0 ? "+" : "−", X(c.x) - 5, Y(c.y) + 6);
      }
    },
    [d, q2, gap, focus, show], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return (
    <LabCanvas
      width={720}
      height={340}
      draw={draw}
      label={`Electric field, probe at distance ${d.toFixed(2)}`}
    />
  );
}

function has2(show: string[]) {
  return show.includes("second");
}

export const fieldScene: SceneDef = {
  View,
  readout: (v) => {
    const d = v.d ?? 2;
    return `r = ${d.toFixed(2)} · E = kq / r² = 1 / ${(d * d).toFixed(2)} = ${(1 / (d * d)).toFixed(4)}`;
  },
};
