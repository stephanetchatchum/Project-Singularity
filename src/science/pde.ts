/**
 * 1D heat and wave equations on [0, 1], ends held at zero (P7).
 * Heat:  u_new[i] = u[i] + α dt (u[i+1] − 2u[i] + u[i−1]) / dx²   (explicit)
 * Wave:  leapfrog, u_next = 2u − u_prev + (c dt / dx)² (u[i+1] − 2u[i] + u[i−1])
 */

export const grid = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);

/** One explicit heat step. Stable only when dt ≤ dx² / (2α). */
export function heatStep(u: number[], alpha: number, dt: number, dx: number): number[] {
  const r = (alpha * dt) / (dx * dx);
  const out = u.slice();
  for (let i = 1; i < u.length - 1; i++) out[i] = u[i] + r * (u[i + 1] - 2 * u[i] + u[i - 1]);
  out[0] = 0;
  out[u.length - 1] = 0;
  return out;
}

export const heatStableDt = (alpha: number, dx: number) => (dx * dx) / (2 * alpha);

/** Exact heat solution from u = sin(πx): sin(πx) e^(−α π² t). */
export const heatExact = (x: number, t: number, alpha: number) =>
  Math.sin(Math.PI * x) * Math.exp(-alpha * Math.PI * Math.PI * t);

/** Run the heat solver to time T from u = sin(πx). */
export function solveHeat(n: number, alpha: number, dt: number, T: number): number[] {
  const dx = 1 / n;
  let u = grid(n).map((x) => Math.sin(Math.PI * x));
  const steps = Math.round(T / dt);
  for (let k = 0; k < steps; k++) u = heatStep(u, alpha, dt, dx);
  return u;
}

/** One leapfrog wave step. Stable only when c dt / dx ≤ 1 (CFL). */
export function waveStep(
  u: number[],
  uPrev: number[],
  c: number,
  dt: number,
  dx: number,
): number[] {
  const s = ((c * dt) / dx) ** 2;
  const out = u.slice();
  for (let i = 1; i < u.length - 1; i++)
    out[i] = 2 * u[i] - uPrev[i] + s * (u[i + 1] - 2 * u[i] + u[i - 1]);
  out[0] = 0;
  out[u.length - 1] = 0;
  return out;
}

/** Start a wave at rest: the first step uses u_prev = u_next (zero initial speed). */
export function waveStart(u0: number[], c: number, dt: number, dx: number): number[] {
  const s = ((c * dt) / dx) ** 2;
  const u1 = u0.slice();
  for (let i = 1; i < u0.length - 1; i++)
    u1[i] = u0[i] + 0.5 * s * (u0[i + 1] - 2 * u0[i] + u0[i - 1]);
  return u1;
}
