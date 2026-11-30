import { useCallback, useMemo, useState } from "react";
import { circularSpeed, orbitEnergy, simulateOrbit } from "../../science/orbit";
import { LabCanvas, LabShell, Readout, Slider } from "../LabShell";
import { INK } from "../data";

const R0 = 5;
const SURFACE = 0.4;

/** Launch sideways from r = 5 and watch circle, ellipse, crash or escape. */
export function Orbits() {
  const [mu, setMu] = useState(1);
  const [speedFactor, setSpeedFactor] = useState(1);
  const vc = circularSpeed(mu, R0);
  const v0 = vc * speedFactor;
  const sim = useMemo(() => simulateOrbit(mu, [R0, 0, 0, v0], 0.02, 9000, SURFACE), [mu, v0]);
  const e0 = orbitEnergy(sim.path[0], mu);
  const e1 = orbitEnergy(sim.path[sim.path.length - 1], mu);
  const radii = sim.path.map(([x, y]) => Math.hypot(x, y));
  const fate = sim.crashed
    ? "falls into the centre"
    : e0 >= 0
      ? "escapes (energy ≥ 0)"
      : speedFactor === 1
        ? "circle"
        : "ellipse";

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const s = Math.min(w, h) / 2 / 13;
      const cx = w / 2 + 2 * s;
      const cy = h / 2;
      ctx.strokeStyle = INK.grid;
      for (let r = 2; r <= 12; r += 2) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * s, 0, 2 * Math.PI);
        ctx.stroke();
      }
      // Central mass
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 18);
      g.addColorStop(0, "#fff6dc");
      g.addColorStop(1, "rgba(255,181,71,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, 2 * Math.PI);
      ctx.fill();
      // Path
      ctx.strokeStyle = sim.crashed ? INK.danger : INK.signal;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      sim.path.forEach(([x, y], i) =>
        i ? ctx.lineTo(cx + x * s, cy - y * s) : ctx.moveTo(cx + x * s, cy - y * s),
      );
      ctx.stroke();
      ctx.lineWidth = 1;
      // Launch point and velocity arrow
      ctx.fillStyle = INK.white;
      ctx.beginPath();
      ctx.arc(cx + R0 * s, cy, 4, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = INK.explain;
      ctx.beginPath();
      ctx.moveTo(cx + R0 * s, cy);
      ctx.lineTo(cx + R0 * s, cy - v0 * 60);
      ctx.stroke();
      ctx.fillStyle = INK.explain;
      ctx.font = "12px JetBrains Mono Variable, monospace";
      ctx.fillText("v", cx + R0 * s + 6, cy - v0 * 60);
    },
    [sim, v0],
  );

  return (
    <LabShell
      id="orbits"
      canvas={<LabCanvas width={640} height={480} draw={draw} label={`Orbit path: ${fate}`} />}
      controls={
        <>
          <Slider
            label="mu = G × M"
            value={mu}
            min={0.3}
            max={2}
            step={0.05}
            onChange={setMu}
            format={(v) => v.toFixed(2)}
          />
          <Slider
            label="Launch speed ÷ circular speed"
            value={speedFactor}
            min={0.3}
            max={1.6}
            step={0.01}
            onChange={setSpeedFactor}
            format={(v) => `${v.toFixed(2)}×`}
          />
          <div className="row">
            <button onClick={() => setSpeedFactor(1)}>Circle</button>
            <button onClick={() => setSpeedFactor(Math.SQRT2)}>Escape speed</button>
          </div>
        </>
      }
      readouts={
        <>
          <Readout k="Circular speed √(mu / r)" v={vc.toFixed(4)} />
          <Readout k="Launch speed" v={v0.toFixed(4)} />
          <Readout k="Path" v={fate} tone={sim.crashed ? "warn" : "ok"} />
          <Readout
            k="Closest / farthest r"
            v={`${Math.min(...radii).toFixed(3)} / ${Math.max(...radii).toFixed(3)}`}
          />
          <Readout k="Energy ½v² − mu/r" v={e0.toFixed(5)} />
          <Readout
            k="Energy drift (RK4)"
            v={sim.crashed ? "—" : `${Math.abs((e1 - e0) / e0).toExponential(1)}`}
            tone="ok"
          />
        </>
      }
    />
  );
}
