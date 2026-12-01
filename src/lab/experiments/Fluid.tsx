import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Fluid2D } from "../../science/fluid";
import { LabShell, Readout, Slider } from "../LabShell";
import { useLoop } from "../useLoop";

const N = 64;
const SIZE = 512;

/** Rising smoke around an obstacle: Stam's stable fluids, 2D. */
export function Fluid() {
  const [nu, setNu] = useState(0.00005);
  const [buoy, setBuoy] = useState(3);
  const [iters, setIters] = useState(30);
  const [running, setRunning] = useState(true);
  const [obstacle, setObstacle] = useState({ i: 32, j: 34 });
  const [stats, setStats] = useState({ before: 0, after: 0, ms: 0, steps: 0 });
  const fluid = useRef(new Fluid2D(N));
  const canvas = useRef<HTMLCanvasElement>(null);
  const image = useRef<ImageData | null>(null);

  useEffect(() => {
    fluid.current.setDisc(obstacle.i, obstacle.j, 6);
  }, [obstacle]);

  const draw = useCallback(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    if (!image.current) image.current = ctx.createImageData(N, N);
    const img = image.current;
    const f = fluid.current;
    for (let j = 1; j <= N; j++)
      for (let i = 1; i <= N; i++) {
        const k = f.ix(i, j);
        const p = 4 * (i - 1 + (N - j) * N); // y up on screen
        if (f.solid[k]) {
          img.data[p] = 70;
          img.data[p + 1] = 80;
          img.data[p + 2] = 95;
        } else {
          const d = Math.min(1, f.d[k]);
          img.data[p] = 12 + 230 * d;
          img.data[p + 1] = 14 + 200 * d * d;
          img.data[p + 2] = 18 + 160 * d * d * d;
        }
        img.data[p + 3] = 255;
      }
    ctx.putImageData(img, 0, 0);
  }, []);

  const tick = useCallback(() => {
    const f = fluid.current;
    const t0 = performance.now();
    f.addSource(N / 2, 5, 3, 0.6, 1.2);
    f.step(0.06, nu, buoy, iters);
    const ms = performance.now() - t0;
    draw();
    const { before, after } = f.lastProjection;
    setStats((s) => ({ before, after, ms: 0.9 * s.ms + 0.1 * ms, steps: s.steps + 1 }));
  }, [nu, buoy, iters, draw]);
  useLoop(running, tick);

  const reset = () => {
    fluid.current = new Fluid2D(N);
    fluid.current.setDisc(obstacle.i, obstacle.j, 6);
    setStats({ before: 0, after: 0, ms: 0, steps: 0 });
    draw();
  };

  return (
    <LabShell
      id="fluid"
      canvas={
        <canvas
          ref={canvas}
          width={N}
          height={N}
          className="lab-canvas pixelated"
          style={{ aspectRatio: "1 / 1", maxWidth: SIZE }}
          role="img"
          aria-label="Smoke rising around an obstacle"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const i = Math.round(((e.clientX - r.left) / r.width) * N);
            const j = Math.round((1 - (e.clientY - r.top) / r.height) * N);
            setObstacle({
              i: Math.max(8, Math.min(N - 8, i)),
              j: Math.max(14, Math.min(N - 8, j)),
            });
          }}
        />
      }
      controls={
        <>
          <Slider
            label="Viscosity ν"
            value={nu}
            min={0}
            max={0.001}
            step={0.00001}
            onChange={setNu}
            format={(v) => v.toExponential(1)}
          />
          <Slider
            label="Buoyancy (lift per smoke)"
            value={buoy}
            min={0}
            max={8}
            step={0.5}
            onChange={setBuoy}
          />
          <Slider
            label="Pressure iterations"
            value={iters}
            min={2}
            max={80}
            step={1}
            onChange={setIters}
          />
          <div className="row">
            <button className="primary icon-text" onClick={() => setRunning((r) => !r)}>
              {running ? <Pause size={15} /> : <Play size={15} />} {running ? "Pause" : "Run"}
            </button>
            <button className="icon-text" onClick={reset}>
              <RotateCcw size={15} /> Reset
            </button>
          </div>
          <span className="small muted">Click the picture to move the grey obstacle.</span>
        </>
      }
      readouts={
        <>
          <Readout k="Grid" v={`${N} × ${N} cells`} />
          <Readout k="Steps" v={String(stats.steps)} />
          <Readout k="Time per step" v={`${stats.ms.toFixed(1)} ms`} />
          <Readout k="Squeeze ∇·u before projection" v={stats.before.toFixed(3)} />
          <Readout k="After projection" v={stats.after.toFixed(3)} tone="ok" />
          <span className="small muted">
            Median, away from walls and the obstacle. More iterations → less squeeze. This simple
            grid stalls near 0.1.
          </span>
          <Readout k="P8 target (your C++ solver)" v="below 1e-4" />
        </>
      }
    />
  );
}
