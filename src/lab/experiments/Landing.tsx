import { useCallback, useMemo, useState } from "react";
import { freeFall, idealBurnHeight, simulateDrop, stoppingDistance } from "../../science/landing";
import { LabCanvas, LabShell, Readout, Slider } from "../LabShell";
import { INK } from "../data";

/** Drop, then full thrust at a chosen height: hover, crash or soft landing. */
export function Landing() {
  const [h0, setH0] = useState(1000);
  const [tw, setTw] = useState(3);
  const [hb, setHb] = useState(500);
  const sim = useMemo(() => simulateDrop(h0, tw, Math.min(hb, h0)), [h0, tw, hb]);
  const ideal = idealBurnHeight(h0, tw);
  const soft = sim.landed && sim.touchdownSpeed < 2;
  const outcome = sim.hovering
    ? `stops at ${sim.stopHeight?.toFixed(0)} m, in mid-air`
    : soft
      ? `soft landing at ${sim.touchdownSpeed.toFixed(2)} m/s`
      : `hits the ground at ${sim.touchdownSpeed.toFixed(1)} m/s`;

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const pad = 44;
      const tMax = sim.path[sim.path.length - 1].t || 1;
      const X = (t: number) => pad + (t / tMax) * (w - pad - 20);
      const Y = (y: number) => h - 30 - (y / h0) * (h - 60);
      ctx.strokeStyle = INK.grid;
      ctx.beginPath();
      ctx.moveTo(pad, Y(0));
      ctx.lineTo(w - 20, Y(0));
      ctx.stroke();
      ctx.fillStyle = INK.dim;
      ctx.font = "11px JetBrains Mono Variable, monospace";
      ctx.fillText(`${h0} m`, 4, Y(h0) + 4);
      ctx.fillText("0", 28, Y(0) + 4);
      ctx.fillText("time →", w - 70, h - 8);
      // Burn height line and ideal line
      const hline = (y: number, color: string, label: string) => {
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.moveTo(pad, Y(y));
        ctx.lineTo(w - 20, Y(y));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = color;
        ctx.fillText(label, w - 190, Y(y) - 5);
      };
      hline(ideal, INK.signal, `ideal burn ${ideal.toFixed(0)} m`);
      hline(Math.min(hb, h0), INK.explain, `your burn ${Math.min(hb, h0).toFixed(0)} m`);
      // Height against time, coloured by engine state
      for (let i = 1; i < sim.path.length; i += 2) {
        const a = sim.path[i - 1];
        const b = sim.path[i];
        ctx.strokeStyle = b.burning ? "#ff9b4a" : INK.white;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(X(a.t), Y(a.h));
        ctx.lineTo(X(b.t), Y(b.h));
        ctx.stroke();
      }
      ctx.lineWidth = 1;
    },
    [sim, h0, hb, ideal],
  );

  const fall = freeFall(h0);
  return (
    <LabShell
      id="landing"
      canvas={
        <LabCanvas width={720} height={380} draw={draw} label={`Height against time: ${outcome}`} />
      }
      controls={
        <>
          <Slider
            label="Drop height h0"
            value={h0}
            min={200}
            max={2000}
            step={50}
            onChange={setH0}
            format={(v) => `${v} m`}
          />
          <Slider
            label="Thrust-to-weight T/W"
            value={tw}
            min={1.5}
            max={5}
            step={0.1}
            onChange={setTw}
            format={(v) => v.toFixed(1)}
          />
          <Slider
            label="Burn starts at"
            value={hb}
            min={0}
            max={2000}
            step={1}
            onChange={setHb}
            format={(v) => `${Math.min(v, h0)} m`}
          />
          <div className="row">
            <button onClick={() => (setH0(1000), setTw(3), setHb(500))}>Burn at 500 m</button>
            <button onClick={() => setHb(ideal)}>Burn at h0 ÷ (T/W)</button>
          </div>
          <span className="small muted">White: free fall. Orange: engine on.</span>
        </>
      }
      readouts={
        <>
          <Readout k="Outcome" v={outcome} tone={soft ? "ok" : "warn"} />
          <Readout
            k="Free fall to the ground"
            v={`${fall.v.toFixed(2)} m/s after ${fall.t.toFixed(2)} s`}
          />
          <Readout k="Net braking (T/W − 1) g" v={`${((tw - 1) * 9.81).toFixed(2)} m/s²`} />
          <Readout
            k="Stopping distance from full-fall speed"
            v={`${stoppingDistance(fall.v, tw).toFixed(0)} m`}
          />
          <Readout k="Ideal burn height h0 ÷ (T/W)" v={`${ideal.toFixed(1)} m`} tone="ok" />
        </>
      }
    />
  );
}
