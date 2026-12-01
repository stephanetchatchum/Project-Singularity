/**
 * NDVI = (NIR − Red) / (NIR + Red), reflectance 0..1.
 * Returns NaN when NIR + Red = 0 (no light: nothing to say), never a silent 0.
 */
export function ndvi(nir: number, red: number): number {
  const sum = nir + red;
  return sum === 0 ? NaN : (nir - red) / sum;
}

/** Rough reading of an NDVI value, from the P2 key numbers. */
export function describeNdvi(v: number): string {
  if (Number.isNaN(v)) return "No signal";
  if (v < 0) return "Water (below 0)";
  if (v < 0.2) return "Bare soil or town (near 0.1)";
  if (v < 0.6) return "Sparse or stressed plants";
  return "Healthy plants (0.6 to 0.9)";
}
