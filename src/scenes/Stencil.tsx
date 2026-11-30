import { useCallback, useMemo } from "react";
import { LabCanvas } from "../lab/LabShell";
import { heatExact, heatStep } from "../science/pde";
import { C, MONO, tone, type SceneDef, type SceneProps } from "./types";

/**
 * P7: derivatives on a grid. Layer "x2": u = x² at x = 0..4 with the
 * three-point stencil at the middle (hand-check 1). Layer "rod": heat in a rod
 * at time t (exact). Layer "steps": a hot spot after 60 explicit steps with
 * dt = ratio × dx²/(2α), to show stability. Values: t, ratio.
 */
function View({ show, focus, vals }: SceneProps) {
  const has = (l: string) => show.includes(l);
  const ratio = vals.ratio ?? 0.5;
  const t = vals.t ?? 0;
  const steps = useMemo(() => {
    const n = 40;
    let u: number[] = Array.from({ length: n + 1 }, (_, i) => (i === n / 2 ? 1 : 0));
    const dx = 1 / n;
    const alpha = 0.1;
    const dt = (ratio * dx * dx) / (2 * alpha);
    for (let k = 0; k < 60; k++) u = heatStep(u, alpha, dt, dx);
    return u;
  }, [ratio]);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      ctx.font = MONO;
      if (has("x2")) {
        const X = (x: number) => 80 + x * ((w - 160) / 4);
        const Y = (u: number) => h - 50 - (u / 16) * (h - 100);
        ctx.strokeStyle = C.grid;
        ctx.beginPath();
        ctx.moveTo(60, Y(0));
        ctx.lineTo(w - 60, Y(0));
        ctx.stroke();
        ctx.strokeStyle = "rgba(95,227,196,0.35)";
        ctx.beginPath();
        ctx.moveTo(X(0), Y(0));
        for (let x = 0.05; x <= 4.001; x += 0.05) ctx.lineTo(X(x), Y(x * x));
        ctx.stroke();
        [0, 1, 2, 3, 4].forEach((x) => {
          const inStencil = has("stencil") && x >= 1 && x <= 3;
          ctx.fillStyle = inStencil ? tone(focus, "stencil", C.signal) : C.ink;
          ctx.beginPath();
          ctx.arc(X(x), Y(x * x), inStencil ? 7 : 5, 0, 2 * Math.PI);
          ctx.fill();
          ctx.fillStyle = C.text;
          ctx.fillText(`u[${x}] = ${x * x}`, X(x) - 30, Y(x * x) - 14);
          ctx.fillStyle = C.dim;
          ctx.fillText(`x = ${x}`, X(x) - 16, h - 24);
        });
        if (has("stencil")) {
          ctx.fillStyle = tone(focus, "result", C.explain);
          ctx.font = "16px JetBrains Mono Variable, monospace";
          ctx.fillText("(u[3] − 2·u[2] + u[1]) / dx² = (9 − 8 + 1) / 1 = 2", 70, 34);
        }
        return;
      }
      if (has("rod")) {
        const X = (x: number) => 50 + x * (w - 100);
        for (let i = 0; i < 200; i++) {
          const x = i / 200;
          const u = heatExact(x + 0.0025, t, 0.1);
          ctx.fillStyle = `rgb(${40 + 215 * u},${30 + 90 * u * u},${40 + 30 * (1 - u)})`;
          ctx.fillRect(X(x), 60, (w - 100) / 200 + 1, 40);
        }
        const Y = (u: number) => h - 40 - u * (h - 180);
        ctx.strokeStyle = tone(focus, "curve", "#ff9b4a");
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const x = i / 100;
          if (i === 0) ctx.moveTo(X(x), Y(heatExact(x, t, 0.1)));
          else ctx.lineTo(X(x), Y(heatExact(x, t, 0.1)));
        }
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.fillStyle = C.text;
        ctx.fillText(
          `t = ${t.toFixed(2)}   peak = sin(π/2)·e^(−απ²t) = ${heatExact(0.5, t, 0.1).toFixed(3)}`,
          50,
          36,
        );
        return;
      }
      if (has("steps")) {
        const X = (i: number) => 50 + (i / 40) * (w - 100);
        const big = Math.max(...steps.map(Math.abs));
        const scale = Math.max(0.3, big);
        const Y = (u: number) => h / 2 - (u / scale) * (h / 2 - 40);
        ctx.strokeStyle = C.grid;
        ctx.beginPath();
        ctx.moveTo(40, h / 2);
        ctx.lineTo(w - 40, h / 2);
        ctx.stroke();
        const bad = big > 1.0001 || !Number.isFinite(big);
        ctx.strokeStyle = bad ? C.danger : "#ff9b4a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        steps.forEach((u, i) => (i ? ctx.lineTo(X(i), Y(u)) : ctx.moveTo(X(i), Y(u))));
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.fillStyle = bad ? C.danger : C.text;
        ctx.fillText(
          `dt = ${ratio.toFixed(2)} × dx²/(2α), after 60 steps: largest |u| = ${big.toExponential(2)}`,
          40,
          30,
        );
        ctx.fillText(
          bad
            ? "unstable: it grows and flips sign every step"
            : "stable: the hot spot spreads and sinks",
          40,
          50,
        );
      }
    },
    [steps, ratio, t, focus, show], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return <LabCanvas width={720} height={340} draw={draw} label="Finite differences on a grid" />;
}

export const stencilScene: SceneDef = {
  View,
  focusKeys: ["result", "curve"],
  readout: (v) => {
    const r = v.ratio ?? 0.5;
    return `dt ÷ (dx²/2α) = ${r.toFixed(2)} · ${r <= 1 ? "stable" : "unstable"}`;
  },
};
