import { useCallback } from "react";
import { LabCanvas } from "../lab/LabShell";
import { ndvi } from "../science/ndvi";
import { C, MONO, SANS, tone, type SceneDef, type SceneProps } from "./types";

/**
 * P8: how much light surfaces reflect at each wavelength. The curves are
 * typical shapes (illustrative), not measurements. Sentinel-2 bands: B04 red
 * near 665 nm, B08 near-infrared near 842 nm. Values: nir, red (bars mode).
 */
const curves: Record<string, (nm: number) => number> = {
  veg: (nm) => {
    if (nm < 500) return 0.05;
    if (nm < 600) return 0.05 + 0.07 * Math.sin(((nm - 500) / 100) * Math.PI);
    if (nm < 690) return 0.05 - 0.01 * Math.sin(((nm - 600) / 90) * Math.PI);
    if (nm < 760) return 0.04 + ((nm - 690) / 70) * 0.44; // the "red edge"
    return 0.48 + 0.02 * Math.sin(nm / 60);
  },
  soil: (nm) => 0.1 + ((nm - 400) / 600) * 0.22,
  water: (nm) => Math.max(0.005, 0.07 - ((nm - 400) / 350) * 0.065),
};
const NAMES: Record<string, string> = { veg: "healthy plants", soil: "bare soil", water: "water" };
const COLORS: Record<string, string> = { veg: "#3fbf5f", soil: "#c4955a", water: "#4f8cff" };

function View({ show, focus, vals }: SceneProps) {
  const has = (l: string) => show.includes(l);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      if (has("bars")) {
        const nir = vals.nir ?? 0.5;
        const red = vals.red ?? 0.1;
        const bar = (x: number, v: number, color: string, label: string) => {
          ctx.fillStyle = "rgba(220,235,255,0.06)";
          ctx.fillRect(x, 30, 80, h - 90);
          ctx.fillStyle = color;
          ctx.fillRect(x, 30 + (h - 90) * (1 - v), 80, (h - 90) * v);
          ctx.fillStyle = C.text;
          ctx.font = SANS;
          ctx.fillText(`${label} ${v.toFixed(2)}`, x, h - 40);
        };
        bar(80, nir, "#c46cff", "NIR");
        bar(200, red, "#ff5a5a", "Red");
        const v = ndvi(nir, red);
        ctx.fillStyle = C.ink;
        ctx.font = "28px JetBrains Mono Variable, monospace";
        ctx.fillText(`NDVI = ${Number.isNaN(v) ? "—" : v.toFixed(3)}`, 340, h / 2);
        return;
      }
      const X = (nm: number) => 50 + ((nm - 400) / 600) * (w - 80);
      const Y = (r: number) => h - 40 - (r / 0.6) * (h - 70);
      // Bands
      if (has("bands")) {
        const band = (a: number, b: number, color: string, label: string, key: string) => {
          ctx.fillStyle = focus === key ? "rgba(255,181,71,0.22)" : color;
          ctx.fillRect(X(a), 20, X(b) - X(a), h - 60);
          ctx.fillStyle = tone(focus, key, C.text);
          ctx.font = MONO;
          ctx.fillText(label, X(a) - 6, 16);
        };
        band(650, 680, "rgba(255,90,90,0.18)", "red B04", "red");
        band(785, 900, "rgba(196,108,255,0.16)", "NIR B08", "nir");
      }
      // Visible-light strip
      for (let nm = 400; nm < 700; nm += 4) {
        ctx.fillStyle = `hsl(${270 - ((nm - 400) / 300) * 270},80%,55%)`;
        ctx.fillRect(X(nm), h - 34, X(nm + 4) - X(nm) + 1, 6);
      }
      ctx.fillStyle = C.dim;
      ctx.font = MONO;
      [400, 500, 600, 700, 800, 900, 1000].forEach((nm) =>
        ctx.fillText(String(nm), X(nm) - 12, h - 12),
      );
      ctx.fillText("nm", w - 30, h - 12);
      ctx.fillText("reflectance", 4, 16);
      [0, 0.2, 0.4].forEach((r) => ctx.fillText(r.toFixed(1), 14, Y(r) + 4));
      for (const key of ["veg", "soil", "water"]) {
        if (!has(key)) continue;
        ctx.strokeStyle = focus === key ? C.explain : COLORS[key];
        ctx.lineWidth = focus === key ? 3 : 2;
        ctx.beginPath();
        for (let nm = 400; nm <= 1000; nm += 5) {
          if (nm === 400) ctx.moveTo(X(nm), Y(curves[key](nm)));
          else ctx.lineTo(X(nm), Y(curves[key](nm)));
        }
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.fillStyle = ctx.strokeStyle;
        ctx.font = SANS;
        ctx.fillText(NAMES[key], X(930), Y(curves[key](930)) - 8);
      }
      if (has("ndvi")) {
        ctx.font = MONO;
        let y = 40;
        for (const key of ["veg", "soil", "water"]) {
          const v = ndvi(curves[key](842), curves[key](665));
          ctx.fillStyle = COLORS[key];
          ctx.fillText(`${NAMES[key].padEnd(15)} NDVI ≈ ${v.toFixed(2)}`, X(420), y);
          y += 18;
        }
      }
    },
    [vals.nir, vals.red, focus, show], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return (
    <LabCanvas
      width={720}
      height={340}
      draw={draw}
      label="Reflectance of plants, soil and water against wavelength"
    />
  );
}

export const spectrumScene: SceneDef = {
  View,
  focusKeys: ["red", "nir"],
  readout: (v) => {
    const x = ndvi(v.nir ?? 0.5, v.red ?? 0.1);
    return `NIR ${(v.nir ?? 0.5).toFixed(2)} · Red ${(v.red ?? 0.1).toFixed(2)} · NDVI ${Number.isNaN(x) ? "undefined" : x.toFixed(3)}`;
  },
};
