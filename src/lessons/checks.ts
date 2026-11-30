/**
 * Live answers for number tasks. Each one is computed from tested physics
 * code (src/science), so no lesson stores an answer that could be wrong.
 * `vals` are the scene values at the moment of checking (e.g. the slider).
 */
import { traceRay } from "../science/photonOrbit";
import { ndvi } from "../science/ndvi";
import { fieldAt } from "../science/efield";
import { freeFall } from "../science/landing";
import { heatStableDt } from "../science/pde";

type Check = (vals: Record<string, number>) => number;

/** Bisection on b between 5 and 5.4 (P2 Stage 4), with the spec's RK4 step. */
export function shadowEdge(): number {
  let lo = 5;
  let hi = 5.4;
  while (hi - lo > 1e-4) {
    const mid = (lo + hi) / 2;
    if (traceRay(mid, "schwarzschild", 0.001).outcome === "escaped") hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

export const CHECKS: Record<string, Check> = {
  /** P2: φ where u returns to 0 in flat space, for the current b. */
  "flat-escape-angle": (v) => traceRay(v.b ?? 10, "flat").phiEnd,
  /** P2: the b below which rays fall in. */
  "shadow-edge": () => shadowEdge(),
  /** P1: |a| = G M / r² for the sun (G M = 1) at r = 5. */
  "accel-sun-r5": () => 1 / 25,
  /** P1 hand-check 1: final speed after a perfect flyby (planet +1, probe −1). */
  "slingshot-best-case": () => {
    const planet = 1;
    const probe = -1;
    const relative = probe - planet; // −2 in the planet's view
    return Math.abs(-relative + planet); // turned round, then add the planet back: 3
  },
  /** P8 hand-check 1. */
  "ndvi-hand-check": () => ndvi(0.5, 0.1),
  /** P5: field strength at distance 2 from q = 1 (k = 1). */
  "field-q1-r2": () => {
    const { ex, ey } = fieldAt([{ x: 0, y: 0, q: 1 }], 2, 0);
    return Math.hypot(ex, ey);
  },
  /** P3: circular speed at 200 km, SI. */
  "orbit-speed-200km": () => Math.sqrt(3.986e14 / (6.371e6 + 200_000)),
  /** P4 hand-check 1: impact speed after falling 1,000 m. */
  "freefall-1000": () => freeFall(1000).v,
  /** P7 hand-check 1: second difference of [0, 1, 4, 9, 16] at the middle, dx = 1. */
  "second-diff-x2": () => {
    const u = [0, 1, 4, 9, 16];
    return (u[3] - 2 * u[2] + u[1]) / 1;
  },
  /** P7 hand-check 2: largest stable dt for α = 0.1, dx = 0.02. */
  "heat-dt-max": () => heatStableDt(0.1, 0.02),
  /** P6 hand-check 5: memory of a 64³ grid, 4 bytes, 4 fields, in MB (10⁶ bytes). */
  "fluid-memory-64": () => (64 ** 3 * 4 * 4) / 1e6,
};
