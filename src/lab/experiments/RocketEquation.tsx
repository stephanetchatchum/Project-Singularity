import { useCallback, useState } from "react";
import { deltaV, fuelForStages } from "../../science/rocket";
import { LabCanvas, LabShell, Readout, Slider } from "../LabShell";
import { INK } from "../data";

const V_ORBIT = 7788; // m/s, P5 key numbers
const PAYLOAD = 1000; // kg
const TANK = 0.1; // empty tank = 10% of its fuel (assumption, shown in the UI)

/** delta_v from the rocket equation, and why staging helps. */
export function RocketEquation() {
  const [ve, setVe] = useState(3000);
  const [ratio, setRatio] = useState(10);
  const [target, setTarget] = useState(V_ORBIT);
  const dv = deltaV(ve, ratio, 1);
  const one = fuelForStages(target, ve, PAYLOAD, TANK, 1);
  const two = fuelForStages(target, ve, PAYLOAD, TANK, 2);
  const three = fuelForStages(target, ve, PAYLOAD, TANK, 3);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number) => {
      const max = 12000;
      const X = (v: number) => 40 + (v / max) * (w - 80);
      const bar = (y: number, v: number, color: string, label: string) => {
        ctx.fillStyle = "rgba(220,235,255,0.06)";
        ctx.fillRect(40, y, w - 80, 26);
        ctx.fillStyle = color;
        ctx.fillRect(40, y, X(Math.min(v, max)) - 40, 26);
        ctx.fillStyle = INK.white;
        ctx.font = "12px Inter Variable, sans-serif";
        ctx.fillText(label, 44, y - 6);
        ctx.font = "12px JetBrains Mono Variable, monospace";
        ctx.fillText(`${Math.round(v).toLocaleString()} m/s`, X(Math.min(v, max)) + 6, y + 18);
      };
      bar(50, dv, INK.signal, `One stage, mass ratio ${ratio.toFixed(1)}`);
      bar(120, 2 * dv, INK.progress, "Two such stages (ignoring the empty tank)");
      // Orbit speed line
      ctx.strokeStyle = INK.explain;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(X(V_ORBIT), 24);
      ctx.lineTo(X(V_ORBIT), 166);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = INK.explain;
      ctx.fillText("orbit speed 7,788 m/s", X(V_ORBIT) + 6, 176);
      // Fuel comparison
      const fuels = [
        ["1 stage", one],
        ["2 stages", two],
        ["3 stages", three],
      ] as const;
      const fmax = Math.max(...fuels.map(([, f]) => (Number.isFinite(f) ? f : 0)), 1);
      fuels.forEach(([label, f], i) => {
        const y = 220 + i * 34;
        ctx.fillStyle = INK.text;
        ctx.font = "12px Inter Variable, sans-serif";
        ctx.fillText(label, 40, y + 16);
        if (Number.isFinite(f)) {
          ctx.fillStyle = "rgba(255,181,71,0.8)";
          ctx.fillRect(120, y, ((w - 260) * f) / fmax, 22);
          ctx.fillStyle = INK.white;
          ctx.font = "12px JetBrains Mono Variable, monospace";
          ctx.fillText(
            `${Math.round(f).toLocaleString()} kg fuel`,
            126 + ((w - 260) * f) / fmax,
            y + 16,
          );
        } else {
          ctx.fillStyle = INK.danger;
          ctx.fillText("impossible: tank too heavy", 120, y + 16);
        }
      });
    },
    [dv, ratio, one, two, three],
  );

  return (
    <LabShell
      id="rocket-equation"
      canvas={
        <LabCanvas
          width={720}
          height={340}
          draw={draw}
          label="Delta-v bars and fuel needed for one, two and three stages"
        />
      }
      controls={
        <>
          <Slider
            label="Exhaust speed ve"
            value={ve}
            min={1500}
            max={4500}
            step={50}
            onChange={setVe}
            format={(v) => `${v} m/s`}
          />
          <Slider
            label="Mass ratio m0 / m1"
            value={ratio}
            min={1.5}
            max={20}
            step={0.5}
            onChange={setRatio}
            format={(v) => v.toFixed(1)}
          />
          <Slider
            label="Delta-v wanted (fuel bars)"
            value={target}
            min={3000}
            max={10000}
            step={50}
            onChange={setTarget}
            format={(v) => `${v} m/s`}
          />
          <button onClick={() => (setVe(3000), setRatio(10), setTarget(V_ORBIT))}>
            Hand-check 3
          </button>
          <span className="small muted">
            Fuel bars assume a {PAYLOAD.toLocaleString()} kg payload and an empty tank weighing{" "}
            {TANK * 100}% of its fuel. That is an assumption of this lab, not of your spec.
          </span>
        </>
      }
      readouts={
        <>
          <Readout k="delta_v = ve ln(m0/m1)" v={`${dv.toFixed(0)} m/s`} />
          <Readout
            k="Short of orbit speed"
            v={dv >= V_ORBIT ? "no, enough" : `${(V_ORBIT - dv).toFixed(0)} m/s short`}
            tone={dv >= V_ORBIT ? "ok" : "warn"}
          />
          <Readout k="ve = Isp × 9.81 → Isp" v={`${(ve / 9.81).toFixed(0)} s`} />
        </>
      }
    />
  );
}
