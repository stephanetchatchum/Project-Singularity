import labData from "../content/lab.json";

export type Experiment = (typeof labData.experiments)[number];
export const EXPERIMENTS: Experiment[] = labData.experiments;

/** Canvas colours, matching the theme tokens in design/global.css. */
export const INK = {
  grid: "rgba(220,235,255,0.08)",
  axis: "rgba(220,235,255,0.25)",
  text: "#a3acb8",
  dim: "#6b7480",
  signal: "#5fe3c4",
  explain: "#ffb547",
  progress: "#6aa8ff",
  danger: "#ff7a7a",
  white: "#e8ecf1",
};
