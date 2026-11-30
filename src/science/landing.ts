/**
 * A rocket falling straight down, then braking at full thrust (P4 world, 1D).
 * SI units. Constant mass and constant g, as in the P4 key numbers.
 */
export const G0 = 9.81; // m/s²

/** Free fall from height h: impact speed sqrt(2 g h) and time sqrt(2 h / g). */
export const freeFall = (h: number) => ({ v: Math.sqrt(2 * G0 * h), t: Math.sqrt((2 * h) / G0) });

/** Stopping distance at full thrust: d = v² / (2 a_net), a_net = (T/W − 1) g. */
export const stoppingDistance = (v: number, tw: number) => (v * v) / (2 * (tw - 1) * G0);

/**
 * Height to start the burn when dropped from rest at h0, so the speed reaches
 * zero exactly at the ground: g (h0 − hb) = a_net hb  →  hb = h0 / (T/W).
 */
export const idealBurnHeight = (h0: number, tw: number) => h0 / tw;

/** Simulate: fall from h0, full thrust from height hBurn. Returns the path and touchdown. */
export function simulateDrop(h0: number, tw: number, hBurn: number, dt = 0.01) {
  let h = h0;
  let v = 0; // upward positive
  let t = 0;
  const path: { t: number; h: number; v: number; burning: boolean }[] = [];
  for (let i = 0; i < 200_000; i++) {
    const burning = h <= hBurn;
    const a = burning ? (tw - 1) * G0 : -G0;
    // Constant acceleration within a step, so position and speed are exact.
    let step = dt;
    if (!burning) {
      // Shorten the step so the engine lights exactly at hBurn, not up to a step late.
      const hTry = h + v * dt + 0.5 * a * dt * dt;
      if (hTry < hBurn) {
        // Solve h + v·s + ½a·s² = hBurn for the smaller positive s.
        const disc = v * v - 2 * a * (h - hBurn);
        step = (-v - Math.sqrt(Math.max(0, disc))) / a;
      }
    }
    const hNext = h + v * step + 0.5 * a * step * step;
    const vNext = v + a * step;
    path.push({ t, h, v, burning });
    if (hNext <= 0) {
      // Interpolate to the moment of touchdown.
      const f = h / (h - hNext);
      return { path, touchdownSpeed: Math.abs(v + f * (vNext - v)), landed: true, hovering: false };
    }
    if (burning && vNext >= 0) {
      // Stopped within 10 cm of the ground: that is a landing at (almost) zero speed.
      if (hNext < 0.1) return { path, touchdownSpeed: 0, landed: true, hovering: false };
      // The burn stopped the fall above the ground: the rocket would hover or climb.
      return { path, touchdownSpeed: 0, landed: false, hovering: true, stopHeight: hNext };
    }
    h = hNext;
    v = vNext;
    t += step;
  }
  return { path, touchdownSpeed: NaN, landed: false, hovering: false };
}
