/**
 * Euler and RK4 for any system dy/dt = f(t, y), y a list of numbers.
 * Same shape as Stephane's step_RK4: only the derivative function changes.
 */
export type Deriv = (t: number, y: number[]) => number[];

/** One Euler step: y + h·f(t, y). */
export function stepEuler(f: Deriv, t: number, y: number[], h: number): number[] {
  const k = f(t, y);
  return y.map((v, i) => v + h * k[i]);
}

/** One fourth-order Runge–Kutta step. */
export function stepRK4(f: Deriv, t: number, y: number[], h: number): number[] {
  const add = (a: number[], b: number[], s: number) => a.map((v, i) => v + s * b[i]);
  const k1 = f(t, y);
  const k2 = f(t + h / 2, add(y, k1, h / 2));
  const k3 = f(t + h / 2, add(y, k2, h / 2));
  const k4 = f(t + h, add(y, k3, h));
  return y.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

/** Spring x'' = −x, state [x, v]. Exact solution from x = 1, v = 0: x = cos t. */
export const spring: Deriv = (_t, [x, v]) => [v, -x];

/** Energy of the spring per unit mass: ½v² + ½x². Constant in reality. */
export const springEnergy = ([x, v]: number[]) => 0.5 * v * v + 0.5 * x * x;

/** Run a method from t = 0 to tEnd, returning every state. */
export function integrate(
  method: "euler" | "rk4",
  f: Deriv,
  y0: number[],
  h: number,
  tEnd: number,
): { t: number; y: number[] }[] {
  const step = method === "euler" ? stepEuler : stepRK4;
  const out = [{ t: 0, y: y0 }];
  let y = y0;
  const n = Math.round(tEnd / h);
  for (let i = 1; i <= n; i++) {
    y = step(f, (i - 1) * h, y, h);
    out.push({ t: i * h, y });
  }
  return out;
}
