import { useCallback, useMemo } from "react";
import { LabCanvas } from "../lab/LabShell";
import { toXY, traceRay } from "../science/photonOrbit";
import { C, MONO, tone, type SceneDef, type SceneProps } from "./types";

/**
 * P2: rays bent by d²u/dφ² = −u + 3u² (RK4). Values: bend (1 on, 0 off),
 * b (one highlighted ray), lo and hi (fan range).
 */
function View({ show, focus, vals }: SceneProps) {
  const bend = (vals.bend ?? 1) > 0.5 ? "schwarzschild" : "flat";
  const lo = vals.lo ?? 3;
  const hi = vals.hi ?? 9;
  const b = vals.b ?? 5.3;
  const has = (l: string) => show.includes(l);
  const fan = useMemo(
    () =>
      has("fan")
        ? Array.from({ length: 18 }, (_, i) => {
            const bi = lo + ((hi - lo) * i) / 17;
            return traceRay(bi, bend, 0.002, 20_000);
          })
        : [],
    [lo, hi, bend, show], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const one = useMemo(() => traceRay(b, bend, 0.001, 40_000), [b, bend]);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const s = Math.min(w, h) / 24;
      const cx = w / 2 - 40;
      const cy = h / 2;
      const path = (r: ReturnType<typeof traceRay>, color: string, width: number) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        let started = false;
        for (let i = 0; i < r.samples.length; i += 2) {
          const p = r.samples[i];
          if (p.u < 1 / 30) continue;
          const { x, y } = toXY(p.u, p.phi);
          if (!started) {
            ctx.moveTo(cx + x * s, cy - y * s);
            started = true;
          } else ctx.lineTo(cx + x * s, cy - y * s);
        }
        ctx.stroke();
        ctx.lineWidth = 1;
      };
      fan.forEach((r) =>
        path(r, r.outcome === "captured" ? "rgba(255,122,122,0.6)" : "rgba(95,227,196,0.55)", 1.2),
      );
      if (has("ray"))
        path(one, tone(focus, "ray", one.outcome === "captured" ? C.danger : C.explain), 2.5);
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.arc(cx, cy, 2 * s, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = tone(focus, "horizon", C.ink);
      ctx.stroke();
      ctx.font = MONO;
      if (has("horizon")) {
        ctx.fillStyle = tone(focus, "horizon", C.text);
        ctx.fillText("r = 2", cx - 18, cy + 4);
      }
      if (has("sphere")) {
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = tone(focus, "sphere", C.explain);
        ctx.beginPath();
        ctx.arc(cx, cy, 3 * s, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = tone(focus, "sphere", C.explain);
        ctx.fillText("r = 3", cx + 3 * s + 4, cy - 4);
      }
      if (has("shadow")) {
        ctx.setLineDash([2, 5]);
        ctx.strokeStyle = tone(focus, "shadow", C.dim);
        ctx.beginPath();
        ctx.moveTo(cx, cy - 3 * Math.sqrt(3) * s);
        ctx.lineTo(w, cy - 3 * Math.sqrt(3) * s);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = tone(focus, "shadow", C.text);
        ctx.fillText("b = 3√3 ≈ 5.196", w - 150, cy - 3 * Math.sqrt(3) * s - 6);
      }
      ctx.fillStyle = C.text;
      ctx.fillText(bend === "flat" ? "bend OFF (flat space)" : "bend ON: −u + 3u²", 12, 22);
      if (has("ray")) {
        ctx.fillStyle = tone(focus, "ray", C.explain);
        ctx.fillText(
          `b = ${b.toFixed(2)}: ${one.outcome}${one.outcome === "escaped" ? `, bend ${(one.phiEnd - Math.PI).toFixed(3)} rad` : ""}`,
          12,
          42,
        );
      }
    },
    [fan, one, b, bend, focus, show], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return (
    <LabCanvas
      width={720}
      height={460}
      draw={draw}
      label={`Light rays near a black hole; ray b = ${b.toFixed(2)} ${one.outcome}`}
    />
  );
}

export const bendingScene: SceneDef = {
  View,
  readout: (v) => {
    const r = traceRay(v.b ?? 5.3, "schwarzschild", 0.001, 40_000);
    return `b = ${(v.b ?? 5.3).toFixed(2)} · ${r.outcome}${r.outcome === "escaped" ? ` · bend ${(r.phiEnd - Math.PI).toFixed(3)} rad` : ""}`;
  },
};
