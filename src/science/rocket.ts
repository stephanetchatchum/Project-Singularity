/**
 * Rocket equation and a simple staging model (P3, SI units).
 * delta_v = ve × ln(m0 / m1)
 */
export const deltaV = (ve: number, m0: number, m1: number) => ve * Math.log(m0 / m1);

/**
 * Fuel one stage needs to give `dv` to a load `payload`, when its empty tank
 * weighs `k` times its fuel. Infinity when no amount of fuel is enough
 * (the mass ratio can never exceed (1 + k) / k).
 */
export function fuelForStage(dv: number, ve: number, payload: number, k: number): number {
  const R = Math.exp(dv / ve);
  const denom = 1 + k - R * k;
  return denom <= 0 ? Infinity : (payload * (R - 1)) / denom;
}

/** Total fuel for n equal-delta_v stages, top stage first. Infinity if impossible. */
export function fuelForStages(
  dv: number,
  ve: number,
  payload: number,
  k: number,
  n: number,
): number {
  let load = payload;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const f = fuelForStage(dv / n, ve, load, k);
    if (!Number.isFinite(f)) return Infinity;
    total += f;
    load += f * (1 + k); // this stage (fuel + tank) is the payload of the stage below
  }
  return total;
}
