import { useCallback, useMemo } from "react";
import { LabCanvas } from "../lab/LabShell";
import { idealBurnHeight, simulateDrop } from "../science/landing";
import { C, MONO, tone, type SceneDef, type SceneProps } from "./types";

/**
 * P6: a rocket dropped from h0 = 1,000 m. Values: t (time shown, s),
 * hb (burn height, m; negative means the engine never fires), tw (thrust-to-weight).
 */
function View({ show, focus, vals }: SceneProps) {
  const h0 = 1000;
  const tw = vals.tw ?? 3;
  const hb = vals.hb ?? -1;
  const has = (l: string) => show.includes(l);
  const sim = useMemo(() => simulateDrop(h0, tw, hb), [tw, hb]);
  const tEnd = sim.path[sim.path.length - 1].t;
  const t = Math.min(vals.t ?? 0, tEnd);
  const now = sim.path.find((p) => p.t >= t) ?? sim.path[sim.path.length - 1];
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const Y = (y: number) => h - 30 - (y / h0) * (h - 60);
      const colX = 110;
      // Height scale
      ctx.strokeStyle = C.axis;
      ctx.beginPath();
      ctx.moveTo(colX, Y(0));
      ctx.lineTo(colX, Y(h0));
      ctx.stroke();
      ctx.fillStyle = C.dim;
      ctx.font = MONO;
      [0, 250, 500, 750, 1000].forEach((y) => ctx.fillText(`${y} m`, 40, Y(y) + 4));
      ctx.fillStyle = "#2a2f36";
      ctx.fillRect(0, Y(0), w, 30);
      const line = (y: number, color: string, label: string, key: string, labelX: number) => {
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = tone(focus, key, color);
        ctx.beginPath();
        ctx.moveTo(colX - 10, Y(y));
        ctx.lineTo(w - 20, Y(y));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = tone(focus, key, color);
        ctx.fillText(label, labelX, Y(y) - 6);
      };
      if (has("burn") && hb > 0 && hb < h0)
        line(hb, C.explain, `engine on at ${hb.toFixed(0)} m`, "burn", w - 190);
      if (has("ideal"))
        line(
          idealBurnHeight(h0, tw),
          C.signal,
          `h0 ÷ (T/W) = ${idealBurnHeight(h0, tw).toFixed(0)} m`,
          "ideal",
          w - 420,
        );
      // Trace of the fall so far
      ctx.strokeStyle = "rgba(220,235,255,0.25)";
      ctx.beginPath();
      ctx.moveTo(colX + 60, Y(h0));
      ctx.lineTo(colX + 60, Y(now.h));
      ctx.stroke();
      // Rocket
      const ry = Y(now.h);
      ctx.fillStyle = C.ink;
      ctx.fillRect(colX + 52, ry - 30, 16, 30);
      ctx.beginPath();
      ctx.moveTo(colX + 52, ry - 30);
      ctx.lineTo(colX + 60, ry - 44);
      ctx.lineTo(colX + 68, ry - 30);
      ctx.fill();
      if (now.burning) {
        ctx.fillStyle = "#ff9b4a";
        ctx.beginPath();
        ctx.moveTo(colX + 54, ry);
        ctx.lineTo(colX + 60, ry + 22 + 6 * Math.random());
        ctx.lineTo(colX + 66, ry);
        ctx.fill();
      }
      if (has("speed")) {
        ctx.fillStyle = tone(focus, "speed", C.signal);
        ctx.font = "16px JetBrains Mono Variable, monospace";
        ctx.fillText(`t = ${now.t.toFixed(2)} s`, colX + 110, 60);
        ctx.fillText(`height = ${now.h.toFixed(0)} m`, colX + 110, 84);
        ctx.fillText(
          `speed = ${Math.abs(now.v).toFixed(1)} m/s ${now.v < 0 ? "down" : now.v > 0 ? "up" : ""}`,
          colX + 110,
          108,
        );
      }
    },
    [now, hb, tw, focus, show], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return (
    <LabCanvas
      width={720}
      height={380}
      draw={draw}
      label={`Rocket at ${now.h.toFixed(0)} m, ${Math.abs(now.v).toFixed(1)} m/s`}
    />
  );
}

export const dropScene: SceneDef = {
  View,
  readout: (v) => {
    if ((v.hb ?? -1) < 0) return "no burn: free fall";
    const sim = simulateDrop(1000, v.tw ?? 3, v.hb ?? -1);
    if (sim.hovering)
      return `burn at ${(v.hb ?? 0).toFixed(0)} m → stops at ${sim.stopHeight?.toFixed(0)} m, in mid-air`;
    return `burn at ${(v.hb ?? 0).toFixed(0)} m → touchdown at ${sim.touchdownSpeed.toFixed(1)} m/s`;
  },
};
