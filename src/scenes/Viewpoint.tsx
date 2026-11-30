import { useCallback } from "react";
import { LabCanvas } from "../lab/LabShell";
import { arrow, C, MONO, SANS, tone, type SceneDef, type SceneProps } from "./types";

/**
 * P1 hand-check 1, step by step. Values: step (0..4), planet speed u (default 1).
 * Velocities along x; the sun's view on top, the planet's view below.
 */
function View({ show, focus, vals }: SceneProps) {
  const step = Math.round(vals.step ?? 0);
  const u = vals.u ?? 1;
  const has = (l: string) => show.includes(l);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const cx = w / 2;
      const s = 52; // pixels per unit of speed
      const row = (
        y: number,
        title: string,
        items: { v: number; label: string; color: string }[],
        key: string,
      ) => {
        ctx.fillStyle = tone(focus, key, C.text);
        ctx.font = SANS;
        ctx.fillText(title, 20, y - 36);
        ctx.strokeStyle = C.grid;
        ctx.beginPath();
        ctx.moveTo(40, y);
        ctx.lineTo(w - 40, y);
        ctx.stroke();
        for (let k = -5; k <= 5; k++) {
          ctx.fillStyle = C.dim;
          ctx.font = MONO;
          ctx.fillText(String(k), cx + k * s - 4, y + 22);
        }
        items.forEach((it, i) => {
          const yy = y - 12 - i * 14;
          arrow(ctx, cx, yy, cx + it.v * s, yy, it.color, 3);
          ctx.fillStyle = it.color;
          ctx.font = MONO;
          ctx.fillText(
            it.label,
            cx + it.v * s + (it.v >= 0 ? 8 : -8 - ctx.measureText(it.label).width),
            yy + 4,
          );
        });
      };
      // Sun's view: planet +u, probe −1 (step 0), probe after (step 4)
      const sunItems = [{ v: u, label: `planet +${u}`, color: C.progress }];
      if (step < 4) sunItems.push({ v: -1, label: "probe −1", color: C.ink });
      else sunItems.push({ v: 1 + 2 * u, label: `probe ${1 + 2 * u} afterwards`, color: C.signal });
      if (has("sun")) row(h * 0.38, "Sun's view", sunItems, "sun");
      if (has("planet") && step >= 1) {
        const items = [
          {
            v: step >= 3 ? 1 + u : -(1 + u),
            label: step >= 3 ? `probe +${1 + u}, turned round` : `probe −${1 + u}`,
            color: step >= 3 ? C.explain : C.ink,
          },
        ];
        row(h * 0.82, "Planet's view (subtract the planet's +1)", items, "planet");
      }
    },
    [step, u, focus, show], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return (
    <LabCanvas width={720} height={320} draw={draw} label={`Slingshot hand-check, step ${step}`} />
  );
}

export const viewpointScene: SceneDef = {
  View,
  readout: (v) => {
    const u = v.u ?? 1;
    // Planet's view: −(1 + u) turned round to +(1 + u); add the planet back: 1 + 2u.
    return `planet speed ${u} · probe arrives at 1 · leaves at ${(1 + 2 * u).toFixed(1)} · gain ${(2 * u).toFixed(1)}`;
  },
};
