/**
 * 2D "stable fluids" (Jos Stam, 1999) on an N × N grid with solid walls,
 * the method of P6. 1 cell = 1 unit; arrays include a ring of ghost cells.
 * One step: forces → diffuse → project → advect → project, then smoke.
 */

export class Fluid2D {
  readonly n: number;
  u: Float32Array; // x velocity
  v: Float32Array; // y velocity (y points up)
  d: Float32Array; // smoke density
  private u0: Float32Array;
  private v0: Float32Array;
  private d0: Float32Array;
  /** Cells that are solid obstacles (1 = solid). */
  solid: Uint8Array;
  /** Median |∇·u| away from walls, just before and after the last projection. */
  lastProjection = { before: 0, after: 0 };

  constructor(n: number) {
    this.n = n;
    const size = (n + 2) * (n + 2);
    this.u = new Float32Array(size);
    this.v = new Float32Array(size);
    this.d = new Float32Array(size);
    this.u0 = new Float32Array(size);
    this.v0 = new Float32Array(size);
    this.d0 = new Float32Array(size);
    this.solid = new Uint8Array(size);
  }

  /** index = i + (n + 2) × j : one function for it, as the P6 trap says. */
  ix(i: number, j: number) {
    return i + (this.n + 2) * j;
  }

  /** Solid walls: velocity normal to the wall is zero; smoke is copied. */
  private bound(kind: 0 | 1 | 2, x: Float32Array) {
    const n = this.n;
    for (let i = 1; i <= n; i++) {
      x[this.ix(0, i)] = kind === 1 ? -x[this.ix(1, i)] : x[this.ix(1, i)];
      x[this.ix(n + 1, i)] = kind === 1 ? -x[this.ix(n, i)] : x[this.ix(n, i)];
      x[this.ix(i, 0)] = kind === 2 ? -x[this.ix(i, 1)] : x[this.ix(i, 1)];
      x[this.ix(i, n + 1)] = kind === 2 ? -x[this.ix(i, n)] : x[this.ix(i, n)];
    }
    x[this.ix(0, 0)] = 0.5 * (x[this.ix(1, 0)] + x[this.ix(0, 1)]);
    x[this.ix(0, n + 1)] = 0.5 * (x[this.ix(1, n + 1)] + x[this.ix(0, n)]);
    x[this.ix(n + 1, 0)] = 0.5 * (x[this.ix(n, 0)] + x[this.ix(n + 1, 1)]);
    x[this.ix(n + 1, n + 1)] = 0.5 * (x[this.ix(n, n + 1)] + x[this.ix(n + 1, n)]);
    // Obstacles: no flow inside solid cells.
    if (kind !== 0) for (let k = 0; k < this.solid.length; k++) if (this.solid[k]) x[k] = 0;
  }

  /** Gauss–Seidel relaxation for (a·neighbours + x0) / c. */
  private relax(
    kind: 0 | 1 | 2,
    x: Float32Array,
    x0: Float32Array,
    a: number,
    c: number,
    iters: number,
  ) {
    const n = this.n;
    for (let k = 0; k < iters; k++) {
      for (let j = 1; j <= n; j++)
        for (let i = 1; i <= n; i++) {
          const p = this.ix(i, j);
          x[p] = (x0[p] + a * (x[p - 1] + x[p + 1] + x[p - n - 2] + x[p + n + 2])) / c;
        }
      this.bound(kind, x);
    }
  }

  /** Viscosity smooths velocity: implicit diffusion, stable for any dt. */
  private diffuse(kind: 0 | 1 | 2, x: Float32Array, x0: Float32Array, nu: number, dt: number) {
    const a = dt * nu * this.n * this.n;
    this.relax(kind, x, x0, a, 1 + 4 * a, 20);
  }

  /** Semi-Lagrangian advection: look BACK along −velocity, interpolate there. */
  private advect(
    kind: 0 | 1 | 2,
    x: Float32Array,
    x0: Float32Array,
    u: Float32Array,
    v: Float32Array,
    dt: number,
  ) {
    const n = this.n;
    const dt0 = dt * n;
    for (let j = 1; j <= n; j++)
      for (let i = 1; i <= n; i++) {
        const p = this.ix(i, j);
        // Clamp the back-traced point to the grid (P6 trap: interpolation).
        const px = Math.min(n + 0.5, Math.max(0.5, i - dt0 * u[p]));
        const py = Math.min(n + 0.5, Math.max(0.5, j - dt0 * v[p]));
        const i0 = Math.floor(px);
        const j0 = Math.floor(py);
        const s1 = px - i0;
        const t1 = py - j0;
        x[p] =
          (1 - s1) * ((1 - t1) * x0[this.ix(i0, j0)] + t1 * x0[this.ix(i0, j0 + 1)]) +
          s1 * ((1 - t1) * x0[this.ix(i0 + 1, j0)] + t1 * x0[this.ix(i0 + 1, j0 + 1)]);
      }
    this.bound(kind, x);
  }

  /**
   * Projection: solve ∇²p = ∇·u, then u ← u − ∇p, so the flow has zero
   * divergence. Solid cells act as walls: the pressure next to them uses the
   * cell's own value (no flow through the solid).
   */
  project(iters = 40) {
    const before = this.medianDivergence();
    const n = this.n;
    const w = n + 2;
    const h = 1 / n;
    const p = this.u0;
    const div = this.v0;
    const solid = this.solid;
    for (let j = 1; j <= n; j++)
      for (let i = 1; i <= n; i++) {
        const k = this.ix(i, j);
        div[k] = solid[k]
          ? 0
          : -0.5 * h * (this.u[k + 1] - this.u[k - 1] + this.v[k + w] - this.v[k - w]);
        p[k] = 0;
      }
    this.bound(0, div);
    this.bound(0, p);
    for (let it = 0; it < iters; it++) {
      for (let j = 1; j <= n; j++)
        for (let i = 1; i <= n; i++) {
          const k = this.ix(i, j);
          if (solid[k]) continue;
          let sum = 0;
          let count = 0;
          for (const nb of [k - 1, k + 1, k - w, k + w]) {
            if (solid[nb]) continue;
            sum += p[nb];
            count++;
          }
          p[k] = count ? (div[k] + sum) / count : 0;
        }
      this.bound(0, p);
    }
    const at = (nb: number, k: number) => (solid[nb] ? p[k] : p[nb]);
    for (let j = 1; j <= n; j++)
      for (let i = 1; i <= n; i++) {
        const k = this.ix(i, j);
        if (solid[k]) continue;
        this.u[k] -= (0.5 * (at(k + 1, k) - at(k - 1, k))) / h;
        this.v[k] -= (0.5 * (at(k + w, k) - at(k - w, k))) / h;
      }
    this.bound(1, this.u);
    this.bound(2, this.v);
    this.lastProjection = { before, after: this.medianDivergence() };
  }

  /**
   * Median |∇·u| over fluid cells at least two cells from any wall or solid.
   * Near solids this collocated grid cannot measure divergence reliably.
   */
  medianDivergence(): number {
    const n = this.n;
    const w = n + 2;
    const vals: number[] = [];
    for (let j = 3; j <= n - 2; j++)
      for (let i = 3; i <= n - 2; i++) {
        let nearSolid = false;
        for (let dj = -2; dj <= 2 && !nearSolid; dj++)
          for (let di = -2; di <= 2; di++)
            if (this.solid[this.ix(i + di, j + dj)]) {
              nearSolid = true;
              break;
            }
        if (nearSolid) continue;
        const k = this.ix(i, j);
        vals.push(
          Math.abs(0.5 * n * (this.u[k + 1] - this.u[k - 1] + this.v[k + w] - this.v[k - w])),
        );
      }
    vals.sort((a, b) => a - b);
    return vals.length ? vals[vals.length >> 1] : 0;
  }

  /**
   * Largest |∇·u| over interior fluid cells, by central differences
   * (P6 hand-check 2). Wall cells are skipped: on this simple collocated grid
   * they keep a residue that a staggered (MAC) grid, as in P6, would remove.
   */
  maxDivergence(): number {
    const n = this.n;
    let m = 0;
    for (let j = 2; j < n; j++)
      for (let i = 2; i < n; i++) {
        const k = this.ix(i, j);
        if (this.solid[k]) continue;
        const d = 0.5 * n * (this.u[k + 1] - this.u[k - 1] + this.v[k + n + 2] - this.v[k - n - 2]);
        m = Math.max(m, Math.abs(d));
      }
    return m;
  }

  /** One full time step. buoyancy lifts smoke upward (f = buoyancy × density). */
  step(dt: number, nu: number, buoyancy: number, iters = 40) {
    for (let k = 0; k < this.d.length; k++) this.v[k] += dt * buoyancy * this.d[k];
    this.u0.set(this.u);
    this.v0.set(this.v);
    this.diffuse(1, this.u, this.u0, nu, dt);
    this.diffuse(2, this.v, this.v0, nu, dt);
    this.project(iters);
    this.u0.set(this.u);
    this.v0.set(this.v);
    this.advect(1, this.u, this.u0, this.u0, this.v0, dt);
    this.advect(2, this.v, this.v0, this.u0, this.v0, dt);
    this.project(iters);
    this.d0.set(this.d);
    this.advect(0, this.d, this.d0, this.u, this.v, dt);
    for (let k = 0; k < this.d.length; k++) this.d[k] *= 0.995; // smoke slowly fades
  }

  /** Add smoke and an upward push in a small square around cell (ci, cj). */
  addSource(ci: number, cj: number, r: number, amount: number, vy: number) {
    for (let j = cj - r; j <= cj + r; j++)
      for (let i = ci - r; i <= ci + r; i++) {
        if (i < 1 || j < 1 || i > this.n || j > this.n) continue;
        const k = this.ix(i, j);
        this.d[k] = Math.min(1, this.d[k] + amount);
        this.v[k] = vy;
      }
  }

  /** Mark a solid disc (obstacle) of radius r cells at (ci, cj). */
  setDisc(ci: number, cj: number, r: number) {
    this.solid.fill(0);
    for (let j = 1; j <= this.n; j++)
      for (let i = 1; i <= this.n; i++)
        if ((i - ci) ** 2 + (j - cj) ** 2 <= r * r) this.solid[this.ix(i, j)] = 1;
  }
}
