import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { grid, heatExact, heatStableDt, heatStep, waveStart, waveStep } from "../../science/pde";
import { LabShell, Readout, Slider } from "../LabShell";
import { INK } from "../data";
import { useLoop } from "../useLoop";

const N = 50;
const DX = 1 / N;
const XS = grid(N);
const W = 720;
const H = 340;

/** 1D heat (explicit) and wave (leapfrog), with their stability limits. */
export function HeatWave() {
  const [mode, setMode] = useState<"heat" | "wave">("heat");
  const [alpha, setAlpha] = useState(0.1);
  const [ratio, setRatio] = useState(0.5); // dt as a fraction of the stability limit (heat) or CFL number (wave)
  const [running, setRunning] = useState(false);
  // What the screen shows; the solver works in the ref and copies here each frame.
  const [snap, setSnap] = useState<{ t: number; u: number[] }>({ t: 0, u: [] });
  const st = useRef({ t: 0, u: [] as number[], prev: [] as number[] });
  const canvas = useRef<HTMLCanvasElement>(null);

  const dt = mode === "heat" ? ratio * heatStableDt(alpha, DX) : ratio * DX; // wave: c = 1
  const reset = useCallback(() => {
    const u0 = XS.map((x) => Math.sin(Math.PI * x));
    st.current = { t: 0, u: u0, prev: u0 };
    if (mode === "wave") st.current = { t: dt, u: waveStart(u0, 1, dt, DX), prev: u0 };
    setSnap({ t: st.current.t, u: st.current.u });
  }, [mode, dt]);

  useEffect(() => {
    const id = window.setTimeout(reset);
    return () => window.clearTimeout(id);
  }, [reset]);

  const tick = useCallback(() => {
    const s = st.current;
    const tStop = mode === "heat" ? 1 : 4;
    // Several solver steps per frame so motion is visible at small dt.
    const per = mode === "heat" ? Math.max(1, Math.round(0.004 / dt)) : 2;
    for (let k = 0; k < per && s.t < tStop - 1e-12; k++) {
      if (mode === "heat") s.u = heatStep(s.u, alpha, dt, DX);
      else {
        const next = waveStep(s.u, s.prev, 1, dt, DX);
        s.prev = s.u;
        s.u = next;
      }
      s.t += dt;
      if (s.u.some((v) => !Number.isFinite(v) || Math.abs(v) > 1e6)) break;
    }
    if (s.t >= tStop - 1e-12) setRunning(false);
    setSnap({ t: s.t, u: s.u });
  }, [mode, alpha, dt]);
  useLoop(running, tick);

  const s = snap;
  const exact = (x: number) =>
    mode === "heat" ? heatExact(x, s.t, alpha) : Math.sin(Math.PI * x) * Math.cos(Math.PI * s.t);
  const mid = s.u[N / 2] ?? 0;
  const err = Math.max(0, ...s.u.map((v, i) => Math.abs(v - exact(XS[i]))));
  const blownUp = s.u.some((v) => !Number.isFinite(v) || Math.abs(v) > 5);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = W * dpr;
    c.height = H * dpr;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const X = (x: number) => 40 + x * (W - 60);
    const Y = (u: number) => H / 2 - Math.max(-1.6, Math.min(1.6, u)) * (H / 2 - 30);
    ctx.strokeStyle = INK.grid;
    [-1, 0, 1].forEach((u) => {
      ctx.beginPath();
      ctx.moveTo(40, Y(u));
      ctx.lineTo(W - 20, Y(u));
      ctx.stroke();
    });
    ctx.fillStyle = INK.dim;
    ctx.font = "11px JetBrains Mono Variable, monospace";
    ctx.fillText("1", 24, Y(1) + 4);
    ctx.fillText("0", 24, Y(0) + 4);
    ctx.fillText("x = 0", 30, H - 6);
    ctx.fillText("x = 1", W - 50, H - 6);
    // Exact answer
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = INK.white;
    ctx.beginPath();
    XS.forEach((x, i) => (i ? ctx.lineTo(X(x), Y(exact(x))) : ctx.moveTo(X(x), Y(exact(x)))));
    ctx.stroke();
    ctx.setLineDash([]);
    // Numerical solution: points on the grid
    ctx.strokeStyle = blownUp ? INK.danger : mode === "heat" ? "#ff9b4a" : INK.progress;
    ctx.lineWidth = 2;
    ctx.beginPath();
    s.u.forEach((u, i) => (i ? ctx.lineTo(X(XS[i]), Y(u)) : ctx.moveTo(X(XS[i]), Y(u))));
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = ctx.strokeStyle;
    s.u.forEach((u, i) => ctx.fillRect(X(XS[i]) - 1.5, Y(u) - 1.5, 3, 3));
  });

  return (
    <LabShell
      id="heat-wave"
      canvas={
        <canvas
          ref={canvas}
          className="lab-canvas"
          style={{ aspectRatio: `${W} / ${H}` }}
          role="img"
          aria-label={`${mode} solution at t = ${s.t.toFixed(3)}`}
        />
      }
      controls={
        <>
          <div className="mode-switch" role="tablist">
            {(["heat", "wave"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => {
                  setRunning(false);
                  setMode(m);
                  setRatio(0.5);
                }}
              >
                {m === "heat" ? "Heat ∂u/∂t = α ∂²u/∂x²" : "Wave ∂²u/∂t² = c² ∂²u/∂x²"}
              </button>
            ))}
          </div>
          {mode === "heat" && (
            <Slider
              label="Diffusivity α"
              value={alpha}
              min={0.02}
              max={0.3}
              step={0.01}
              onChange={setAlpha}
            />
          )}
          <Slider
            label={mode === "heat" ? "dt ÷ stability limit dx²/(2α)" : "CFL number c dt / dx"}
            value={ratio}
            min={0.1}
            max={1.3}
            step={0.01}
            onChange={setRatio}
            format={(v) => v.toFixed(2)}
          />
          <div className="row">
            <button className="primary icon-text" onClick={() => setRunning((r) => !r)}>
              {running ? <Pause size={15} /> : <Play size={15} />} {running ? "Pause" : "Run"}
            </button>
            <button className="icon-text" onClick={() => (setRunning(false), reset())}>
              <RotateCcw size={15} /> Reset
            </button>
          </div>
          <span className="small muted">
            Dashed white: the exact answer. Dots: the grid, dx = {DX}.
          </span>
        </>
      }
      readouts={
        <>
          <Readout k="t" v={s.t.toFixed(3)} />
          <Readout k="dt" v={dt.toExponential(3)} />
          <Readout
            k={mode === "heat" ? "dt limit dx²/(2α)" : "Stable when"}
            v={mode === "heat" ? heatStableDt(alpha, DX).toExponential(3) : "c dt / dx ≤ 1"}
          />
          <Readout
            k="u at x = 0.5"
            v={blownUp ? "exploded" : mid.toFixed(4)}
            tone={blownUp ? "warn" : undefined}
          />
          <Readout k="Exact there" v={exact(0.5).toFixed(4)} />
          <Readout
            k="Largest error"
            v={blownUp ? "—" : err.toExponential(2)}
            tone={blownUp ? "warn" : "ok"}
          />
        </>
      }
    />
  );
}
