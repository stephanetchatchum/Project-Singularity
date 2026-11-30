/**
 * Electric field of point charges in a plane, k = 1 (as in the P5 guide).
 * E = Σ q · (p − pᵢ) / |p − pᵢ|³  (superposition of k q / r² along r̂).
 */
export interface Charge {
  x: number;
  y: number;
  q: number;
}

export function fieldAt(charges: Charge[], x: number, y: number): { ex: number; ey: number } {
  let ex = 0;
  let ey = 0;
  for (const c of charges) {
    const dx = x - c.x;
    const dy = y - c.y;
    const r2 = dx * dx + dy * dy;
    if (r2 < 1e-12) continue; // the formula divides by zero at the charge itself
    const r3 = r2 * Math.sqrt(r2);
    ex += (c.q * dx) / r3;
    ey += (c.q * dy) / r3;
  }
  return { ex, ey };
}

/**
 * Follow a field line from (x, y): small steps along the field direction.
 * Stops near a negative charge, after maxSteps, or outside the box.
 */
export function traceFieldLine(
  charges: Charge[],
  x: number,
  y: number,
  ds = 0.02,
  maxSteps = 600,
  box = 6,
): [number, number][] {
  const pts: [number, number][] = [[x, y]];
  for (let i = 0; i < maxSteps; i++) {
    const { ex, ey } = fieldAt(charges, x, y);
    const m = Math.hypot(ex, ey);
    if (m < 1e-9) break;
    x += (ds * ex) / m;
    y += (ds * ey) / m;
    pts.push([x, y]);
    if (Math.abs(x) > box || Math.abs(y) > box) break;
    if (charges.some((c) => c.q < 0 && Math.hypot(x - c.x, y - c.y) < 0.12)) break;
  }
  return pts;
}
