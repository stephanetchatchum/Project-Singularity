/**
 * A small body orbiting a central mass in 2D, with RK4.
 * Units are toy units (as in P1): mu = G × M.
 */
import { stepRK4, type Deriv } from "./integrators";

/** State [x, y, vx, vy]. Acceleration = −mu · r / |r|³. */
export const gravity =
  (mu: number): Deriv =>
  (_t, [x, y, vx, vy]) => {
    const r3 = Math.pow(x * x + y * y, 1.5);
    return [vx, vy, (-mu * x) / r3, (-mu * y) / r3];
  };

/** Energy per unit mass: ½v² − mu / r. Constant without thrust or drag. */
export function orbitEnergy([x, y, vx, vy]: number[], mu: number): number {
  return 0.5 * (vx * vx + vy * vy) - mu / Math.hypot(x, y);
}

/** Circular orbit speed: sqrt(mu / r). */
export const circularSpeed = (mu: number, r: number) => Math.sqrt(mu / r);

/** Simulate; stops early if the body hits a sphere of radius `surface`. */
export function simulateOrbit(
  mu: number,
  state: number[],
  h: number,
  steps: number,
  surface = 0,
): { path: number[][]; crashed: boolean } {
  const f = gravity(mu);
  const path = [state];
  let y = state;
  for (let i = 0; i < steps; i++) {
    y = stepRK4(f, i * h, y, h);
    path.push(y);
    if (Math.hypot(y[0], y[1]) < surface) return { path, crashed: true };
  }
  return { path, crashed: false };
}
