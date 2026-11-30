import type { JSX } from "react";

/** What every lesson scene receives: layers to draw, the focus layer, and values. */
export interface SceneProps {
  show: string[];
  focus?: string;
  vals: Record<string, number>;
}

export interface SceneDef {
  View: (p: SceneProps) => JSX.Element;
  /** One line describing the explore state, shown under the slider. */
  readout?: (vals: Record<string, number>) => string;
  /** Things a beat may focus on that are not layers (e.g. one band of a chart). */
  focusKeys?: string[];
}

/** Theme colours for canvases (same tokens as design/global.css). */
export const C = {
  grid: "rgba(220,235,255,0.08)",
  axis: "rgba(220,235,255,0.25)",
  text: "#a3acb8",
  dim: "#6b7480",
  ink: "#e8ecf1",
  signal: "#5fe3c4",
  explain: "#ffb547",
  progress: "#6aa8ff",
  danger: "#ff7a7a",
  plus: "#ff5a5a",
  minus: "#4f8cff",
};

/** Colour for a layer: amber when it is the one being explained. */
export const tone = (focus: string | undefined, layer: string, base: string) =>
  focus === layer ? C.explain : base;

/** Arrow from (x0, y0) to (x1, y1) with a small head. */
export function arrow(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  width = 2,
) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const len = Math.hypot(x1 - x0, y1 - y0);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  if (len > 6) {
    const h = Math.min(10, len / 3);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - h * Math.cos(a - 0.4), y1 - h * Math.sin(a - 0.4));
    ctx.lineTo(x1 - h * Math.cos(a + 0.4), y1 - h * Math.sin(a + 0.4));
    ctx.closePath();
    ctx.fill();
  }
  ctx.lineWidth = 1;
}

export const MONO = "13px JetBrains Mono Variable, monospace";
export const SANS = "13px Inter Variable, sans-serif";
