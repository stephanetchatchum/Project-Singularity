import { useCallback, useState } from "react";
import { describeNdvi, ndvi } from "../../science/ndvi";
import { LabCanvas, LabShell, Readout, Slider } from "../LabShell";
import { INK } from "../data";

const PRESETS = [
  { name: "Hand-check 1", nir: 0.5, red: 0.1 },
  { name: "Water", nir: 0.02, red: 0.04 },
  { name: "Bare soil", nir: 0.3, red: 0.25 },
  { name: "Forest", nir: 0.45, red: 0.04 },
];

/** NIR and Red reflectance in, NDVI out, on the -1..1 scale. */
export function Ndvi() {
  const [nir, setNir] = useState(0.5);
  const [red, setRed] = useState(0.1);
  const value = ndvi(nir, red);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      // Two reflectance bars
      const bar = (x: number, v: number, color: string, label: string) => {
        const top = 40;
        const hMax = h * 0.45;
        ctx.fillStyle = "rgba(220,235,255,0.06)";
        ctx.fillRect(x, top, 70, hMax);
        ctx.fillStyle = color;
        ctx.fillRect(x, top + hMax * (1 - v), 70, hMax * v);
        ctx.fillStyle = INK.text;
        ctx.font = "12px Inter Variable, sans-serif";
        ctx.fillText(label, x, top + hMax + 18);
        ctx.font = "12px JetBrains Mono Variable, monospace";
        ctx.fillText(v.toFixed(2), x, top - 8);
      };
      bar(60, nir, "#c46cff", "Near-infrared");
      bar(170, red, "#ff5a5a", "Red");
      // NDVI scale from -1 to 1
      const x0 = 300;
      const x1 = w - 40;
      const y = h * 0.38;
      const X = (v: number) => x0 + ((v + 1) / 2) * (x1 - x0);
      const grad = ctx.createLinearGradient(x0, 0, x1, 0);
      grad.addColorStop(0, "#1d4ed8");
      grad.addColorStop(0.5, "#8a6d3b");
      grad.addColorStop(0.6, "#b7a03a");
      grad.addColorStop(0.85, "#3fa34d");
      grad.addColorStop(1, "#0f6b2f");
      ctx.fillStyle = grad;
      ctx.fillRect(x0, y - 10, x1 - x0, 20);
      ctx.fillStyle = INK.dim;
      ctx.font = "11px JetBrains Mono Variable, monospace";
      [-1, -0.5, 0, 0.5, 1].forEach((v) => ctx.fillText(String(v), X(v) - 8, y + 30));
      ctx.font = "11px Inter Variable, sans-serif";
      ctx.fillText("water", X(-0.6), y - 18);
      ctx.fillText("soil", X(0.05), y - 18);
      ctx.fillText("healthy plants", X(0.6), y - 18);
      if (!Number.isNaN(value)) {
        ctx.fillStyle = INK.white;
        ctx.beginPath();
        ctx.moveTo(X(value), y + 12);
        ctx.lineTo(X(value) - 7, y + 24);
        ctx.lineTo(X(value) + 7, y + 24);
        ctx.fill();
        ctx.font = "20px JetBrains Mono Variable, monospace";
        ctx.fillText(value.toFixed(3), X(value) - 30, y + 60);
      }
    },
    [nir, red, value],
  );

  return (
    <LabShell
      id="ndvi"
      canvas={
        <LabCanvas
          width={720}
          height={320}
          draw={draw}
          label={`NDVI ${Number.isNaN(value) ? "undefined" : value.toFixed(3)}`}
        />
      }
      controls={
        <>
          <Slider
            label="Near-infrared reflectance"
            value={nir}
            min={0}
            max={1}
            step={0.01}
            onChange={setNir}
            format={(v) => v.toFixed(2)}
          />
          <Slider
            label="Red reflectance"
            value={red}
            min={0}
            max={1}
            step={0.01}
            onChange={setRed}
            format={(v) => v.toFixed(2)}
          />
          <div className="row">
            {PRESETS.map((p) => (
              <button key={p.name} onClick={() => (setNir(p.nir), setRed(p.red))}>
                {p.name}
              </button>
            ))}
          </div>
        </>
      }
      readouts={
        <>
          <Readout k="NIR − Red" v={(nir - red).toFixed(3)} />
          <Readout k="NIR + Red" v={(nir + red).toFixed(3)} />
          <Readout
            k="NDVI"
            v={Number.isNaN(value) ? "undefined (0 ÷ 0)" : value.toFixed(3)}
            tone={Number.isNaN(value) ? "warn" : "ok"}
          />
          <Readout k="Reading" v={describeNdvi(value)} />
        </>
      }
    />
  );
}
