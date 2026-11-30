import { useCallback, useMemo, useState } from "react";
import { toXY, traceRay } from "../../science/photonOrbit";
import { LabCanvas, LabShell, Readout, Slider } from "../LabShell";
import { INK } from "../data";

/** A fan of rays with different b, bent by the black hole (P2 Stage 3). */
export function PhotonFan() {
  const [bMin, setBMin] = useState(3);
  const [bMax, setBMax] = useState(9);
  const [count, setCount] = useState(24);
  const [bend, setBend] = useState(true);
  const [probeB, setProbeB] = useState(5.3);

  const rays = useMemo(() => {
    const lo = Math.min(bMin, bMax - 0.05);
    return Array.from({ length: count }, (_, i) => {
      const b = lo + ((bMax - lo) * i) / Math.max(1, count - 1);
      return { b, r: traceRay(b, bend ? "schwarzschild" : "flat", 0.002, 20_000) };
    });
  }, [bMin, bMax, count, bend]);
  const probe = useMemo(() => traceRay(probeB, bend ? "schwarzschild" : "flat"), [probeB, bend]);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const s = Math.min(w, h) / 26;
      const cx = w / 2;
      const cy = h / 2;
      const circle = (r: number, color: string, dash: number[] = []) => {
        ctx.setLineDash(dash);
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.arc(cx, cy, r * s, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
      };
      // Rays: from far right (φ = 0), drawn in the plane
      for (const { b, r } of rays) {
        const captured = r.outcome === "captured";
        ctx.strokeStyle = captured
          ? "rgba(255,122,122,0.75)"
          : b < 5.6
            ? INK.explain
            : "rgba(95,227,196,0.8)";
        ctx.beginPath();
        let started = false;
        for (let i = 0; i < r.samples.length; i += 3) {
          const p = r.samples[i];
          if (p.u < 1 / 40) continue;
          const { x, y } = toXY(p.u, p.phi);
          if (!started) {
            ctx.moveTo(cx + x * s, cy - y * s);
            started = true;
          } else ctx.lineTo(cx + x * s, cy - y * s);
        }
        ctx.stroke();
      }
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.arc(cx, cy, 2 * s, 0, 2 * Math.PI);
      ctx.fill();
      circle(2, INK.white);
      circle(3, INK.explain, [4, 4]);
      circle(3 * Math.sqrt(3), INK.dim, [2, 6]);
      ctx.font = "11px JetBrains Mono Variable, monospace";
      ctx.fillStyle = INK.text;
      ctx.fillText("r = 2 horizon", cx + 2 * s + 4, cy + 14);
      ctx.fillStyle = INK.explain;
      ctx.fillText("r = 3 photon sphere", cx - 3 * s, cy - 3 * s - 6);
    },
    [rays],
  );

  const captured = rays.filter((r) => r.r.outcome === "captured").length;
  return (
    <LabShell
      id="photon-fan"
      canvas={
        <LabCanvas
          width={600}
          height={600}
          draw={draw}
          label="Fan of light rays bending around a black hole"
        />
      }
      controls={
        <>
          <Slider
            label="Smallest b"
            value={bMin}
            min={1}
            max={10}
            step={0.05}
            onChange={setBMin}
            format={(v) => v.toFixed(2)}
          />
          <Slider
            label="Largest b"
            value={bMax}
            min={1.1}
            max={12}
            step={0.05}
            onChange={setBMax}
            format={(v) => v.toFixed(2)}
          />
          <Slider
            label="Number of rays"
            value={count}
            min={4}
            max={40}
            step={1}
            onChange={setCount}
          />
          <label className="ev-check">
            <input type="checkbox" checked={bend} onChange={(e) => setBend(e.target.checked)} />
            <span>Bending on (the 3u² term)</span>
          </label>
          <div className="row">
            <button onClick={() => (setBMin(5.1), setBMax(5.35))}>Zoom on the edge</button>
            <button onClick={() => (setBMin(3), setBMax(9))}>Wide fan</button>
          </div>
          <Slider
            label="Probe one ray: b"
            value={probeB}
            min={1}
            max={100}
            step={0.1}
            onChange={setProbeB}
            format={(v) => v.toFixed(1)}
          />
        </>
      }
      readouts={
        <>
          <Readout k="Rays captured" v={`${captured} of ${rays.length}`} />
          <Readout k="Shadow edge 3√3" v={(3 * Math.sqrt(3)).toFixed(4)} />
          <Readout
            k={`Probe b = ${probeB.toFixed(1)}`}
            v={probe.outcome}
            tone={probe.outcome === "captured" ? "warn" : "ok"}
          />
          <Readout
            k="Bend = φ_end − π"
            v={probe.outcome === "escaped" ? `${(probe.phiEnd - Math.PI).toFixed(4)} rad` : "—"}
          />
          <Readout k="Weak-bend guess 4 ÷ b" v={`${(4 / probeB).toFixed(4)} rad`} />
        </>
      }
    />
  );
}
