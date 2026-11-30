import { useCallback, useMemo, useState } from "react";
import { integrate, spring, springEnergy } from "../../science/integrators";
import { LabCanvas, LabShell, Readout, Slider } from "../LabShell";
import { INK } from "../data";

const T_END = 20;

/** Euler and RK4 on a spring, against the exact x = cos t. */
export function Integrators() {
  const [h, setH] = useState(0.2);
  const [show, setShow] = useState({ euler: true, rk4: true });
  const euler = useMemo(() => integrate("euler", spring, [1, 0], h, T_END), [h]);
  const rk4 = useMemo(() => integrate("rk4", spring, [1, 0], h, T_END), [h]);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, hgt: number) => {
      const pad = 36;
      const X = (t: number) => pad + (t / T_END) * (w - pad - 12);
      const Y = (x: number) => hgt / 2 - (x / 2.6) * (hgt / 2 - 16);
      ctx.strokeStyle = INK.grid;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(pad, Y(k));
        ctx.lineTo(w - 12, Y(k));
        ctx.stroke();
      }
      ctx.fillStyle = INK.dim;
      ctx.font = "11px JetBrains Mono Variable, monospace";
      [-2, -1, 0, 1, 2].forEach((k) => ctx.fillText(String(k), 8, Y(k) + 4));
      ctx.fillText("t →", w - 40, hgt - 8);
      // Exact answer
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = INK.white;
      ctx.beginPath();
      for (let i = 0; i <= 400; i++) {
        const t = (i / 400) * T_END;
        if (i) ctx.lineTo(X(t), Y(Math.cos(t)));
        else ctx.moveTo(X(t), Y(Math.cos(t)));
      }
      ctx.stroke();
      ctx.setLineDash([]);
      const line = (pts: { t: number; y: number[] }[], color: string) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        pts.forEach((p, i) => {
          const y = Math.max(-2.6, Math.min(2.6, p.y[0]));
          if (i) ctx.lineTo(X(p.t), Y(y));
          else ctx.moveTo(X(p.t), Y(y));
        });
        ctx.stroke();
        ctx.lineWidth = 1;
      };
      if (show.euler) line(euler, INK.explain);
      if (show.rk4) line(rk4, INK.signal);
    },
    [euler, rk4, show],
  );

  const err = (r: typeof euler) => Math.abs(r[r.length - 1].y[0] - Math.cos(r[r.length - 1].t));
  const drift = (r: typeof euler) => (springEnergy(r[r.length - 1].y) / 0.5 - 1) * 100;

  return (
    <LabShell
      id="integrators"
      canvas={
        <LabCanvas
          width={720}
          height={360}
          draw={draw}
          label="Position against time: exact, Euler and RK4"
        />
      }
      controls={
        <>
          <Slider label="Time step h" value={h} min={0.01} max={0.5} step={0.01} onChange={setH} />
          <label className="ev-check">
            <input
              type="checkbox"
              checked={show.euler}
              onChange={(e) => setShow({ ...show, euler: e.target.checked })}
            />
            <span style={{ color: INK.explain }}>Euler</span>
          </label>
          <label className="ev-check">
            <input
              type="checkbox"
              checked={show.rk4}
              onChange={(e) => setShow({ ...show, rk4: e.target.checked })}
            />
            <span style={{ color: INK.signal }}>RK4</span>
          </label>
          <span className="small muted">Dashed white: the exact answer x = cos t.</span>
        </>
      }
      readouts={
        <>
          <Readout k="Steps to t = 20" v={String(euler.length - 1)} />
          <Readout k="Euler error at t = 20" v={err(euler).toExponential(2)} tone="warn" />
          <Readout k="RK4 error at t = 20" v={err(rk4).toExponential(2)} tone="ok" />
          <Readout
            k="Euler energy change"
            v={`${drift(euler) >= 0 ? "+" : ""}${drift(euler).toFixed(1)} %`}
            tone="warn"
          />
          <Readout k="RK4 energy change" v={`${drift(rk4).toFixed(4)} %`} tone="ok" />
        </>
      }
    />
  );
}
