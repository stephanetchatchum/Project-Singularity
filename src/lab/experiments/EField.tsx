import { useCallback, useMemo, useState } from "react";
import { fieldAt, traceFieldLine, type Charge } from "../../science/efield";
import { LabCanvas, LabShell, Readout, Slider } from "../LabShell";
import { INK } from "../data";

const BOX = 5;

/** Two point charges: arrows, field lines, superposition. */
export function EField() {
  const [q1, setQ1] = useState(1);
  const [q2, setQ2] = useState(-1);
  const [gap, setGap] = useState(3);
  const [lines, setLines] = useState(true);
  const charges: Charge[] = useMemo(
    () => [
      { x: -gap / 2, y: 0, q: q1 },
      { x: gap / 2, y: 0, q: q2 },
    ],
    [q1, q2, gap],
  );
  const probe = fieldAt(charges, 0, 1);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const s = Math.min(w, h) / (2 * BOX);
      const X = (x: number) => w / 2 + x * s;
      const Y = (y: number) => h / 2 - y * s;
      // Field lines from small circles around positive charges
      if (lines) {
        ctx.strokeStyle = "rgba(95,227,196,0.55)";
        for (const c of charges.filter((c) => c.q > 0)) {
          const n = Math.round(10 * Math.min(2, Math.abs(c.q)));
          for (let k = 0; k < n; k++) {
            const a = (2 * Math.PI * k) / n;
            const pts = traceFieldLine(
              charges,
              c.x + 0.15 * Math.cos(a),
              c.y + 0.15 * Math.sin(a),
              0.03,
              500,
              BOX + 1,
            );
            ctx.beginPath();
            pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
            ctx.stroke();
          }
        }
      }
      // Arrow grid: direction from the field, brightness from strength (length capped)
      for (let gx = -BOX + 0.5; gx < BOX; gx += 0.7)
        for (let gy = -BOX + 0.5; gy < BOX; gy += 0.7) {
          const { ex, ey } = fieldAt(charges, gx, gy);
          const m = Math.hypot(ex, ey);
          if (m < 1e-6 || charges.some((c) => Math.hypot(gx - c.x, gy - c.y) < 0.3)) continue;
          const len = Math.min(0.28, 0.12 + 0.05 * Math.log10(1 + m * 10)) * s;
          const ux = ex / m;
          const uy = ey / m;
          const light = Math.min(1, 0.25 + m);
          ctx.strokeStyle = `rgba(232,236,241,${light * 0.7})`;
          const x = X(gx);
          const y = Y(gy);
          ctx.beginPath();
          ctx.moveTo(x - (ux * len) / 2, y + (uy * len) / 2);
          ctx.lineTo(x + (ux * len) / 2, y - (uy * len) / 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x + (ux * len) / 2, y - (uy * len) / 2, 1.6, 0, 2 * Math.PI);
          ctx.fillStyle = ctx.strokeStyle;
          ctx.fill();
        }
      for (const c of charges) {
        ctx.fillStyle = c.q > 0 ? "#ff5a5a" : c.q < 0 ? "#4f8cff" : INK.dim;
        ctx.beginPath();
        ctx.arc(X(c.x), Y(c.y), 9 + 3 * Math.abs(c.q), 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "14px Inter Variable, sans-serif";
        ctx.fillText(c.q > 0 ? "+" : c.q < 0 ? "−" : "0", X(c.x) - 4, Y(c.y) + 5);
      }
      // Probe point
      ctx.strokeStyle = INK.explain;
      ctx.beginPath();
      ctx.arc(X(0), Y(1), 5, 0, 2 * Math.PI);
      ctx.stroke();
    },
    [charges, lines],
  );

  return (
    <LabShell
      id="efield"
      canvas={
        <LabCanvas
          width={560}
          height={560}
          draw={draw}
          label="Electric field arrows and field lines of two charges"
        />
      }
      controls={
        <>
          <Slider label="Left charge q₁" value={q1} min={-2} max={2} step={0.5} onChange={setQ1} />
          <Slider label="Right charge q₂" value={q2} min={-2} max={2} step={0.5} onChange={setQ2} />
          <Slider
            label="Gap between charges"
            value={gap}
            min={1}
            max={6}
            step={0.5}
            onChange={setGap}
          />
          <label className="ev-check">
            <input type="checkbox" checked={lines} onChange={(e) => setLines(e.target.checked)} />
            <span>Show field lines (start on + charges)</span>
          </label>
        </>
      }
      readouts={
        <>
          <Readout
            k="E at the amber ring (0, 1)"
            v={`(${probe.ex.toFixed(3)}, ${probe.ey.toFixed(3)})`}
          />
          <Readout k="|E| there" v={Math.hypot(probe.ex, probe.ey).toFixed(4)} />
          <Readout k="Formula" v="E = Σ k q r̂ / r², k = 1" />
        </>
      }
    />
  );
}
