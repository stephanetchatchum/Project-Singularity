/**
 * The lab's physics, checked against the hand-checks in the project specs.
 */
import { describe, expect, it } from "vitest";
import { integrate, spring, springEnergy } from "./integrators";
import { circularSpeed, orbitEnergy, simulateOrbit } from "./orbit";
import { describeNdvi, ndvi } from "./ndvi";
import { fieldAt } from "./efield";
import { freeFall, idealBurnHeight, simulateDrop, stoppingDistance } from "./landing";
import { heatExact, heatStableDt, solveHeat, grid, waveStart, waveStep } from "./pde";
import { Fluid2D } from "./fluid";

describe("integrators (P1 foundation)", () => {
  it("RK4 error falls ~16× when the step halves (fourth order)", () => {
    const err = (h: number) => {
      const r = integrate("rk4", spring, [1, 0], h, 10);
      return Math.abs(r[r.length - 1].y[0] - Math.cos(10));
    };
    expect(err(0.1) / err(0.05)).toBeGreaterThan(14);
    expect(err(0.1) / err(0.05)).toBeLessThan(18);
  });
  it("Euler gains energy on a spring; RK4 barely drifts", () => {
    const e = (m: "euler" | "rk4") => {
      const r = integrate(m, spring, [1, 0], 0.05, 20);
      return springEnergy(r[r.length - 1].y) / 0.5 - 1;
    };
    expect(e("euler")).toBeGreaterThan(0.5);
    expect(Math.abs(e("rk4"))).toBeLessThan(1e-4);
  });
});

describe("orbits (P1 Stage 1 numbers)", () => {
  it("speed 0.447 at r = 5 around mu = 1 stays at r = 5 within 0.001 for one orbit", () => {
    const v = circularSpeed(1, 5);
    expect(v).toBeCloseTo(0.447, 3);
    const { path } = simulateOrbit(1, [5, 0, 0, v], 0.01, 7025);
    const worst = Math.max(...path.map(([x, y]) => Math.abs(Math.hypot(x, y) - 5)));
    expect(worst).toBeLessThan(0.001);
    expect(
      Math.abs(orbitEnergy(path[path.length - 1], 1) / orbitEnergy(path[0], 1) - 1),
    ).toBeLessThan(1e-6);
  });
});

describe("NDVI (P2 hand-checks 1 and 2)", () => {
  it("0.5 and 0.1 give 0.667", () => expect(ndvi(0.5, 0.1)).toBeCloseTo(0.667, 3));
  it("water is negative", () => expect(ndvi(0.02, 0.04)).toBeLessThan(0));
  it("never divides by zero silently", () => expect(describeNdvi(ndvi(0, 0))).toBe("No signal"));
});

describe("electric field (P3 cheat sheet)", () => {
  it("halves distance → 4× stronger, and points away from +", () => {
    const c = [{ x: 0, y: 0, q: 1 }];
    const near = fieldAt(c, 1, 0);
    const far = fieldAt(c, 2, 0);
    expect(near.ex / far.ex).toBeCloseTo(4, 6);
    expect(near.ex).toBeGreaterThan(0);
  });
  it("adds as vectors: equal and opposite charges cancel along the middle sideways", () => {
    const f = fieldAt(
      [
        { x: -1, y: 0, q: 1 },
        { x: 1, y: 0, q: 1 },
      ],
      0,
      0,
    );
    expect(Math.hypot(f.ex, f.ey)).toBeLessThan(1e-12);
  });
});

describe("landing (P6 hand-checks 1–3)", () => {
  it("free fall from 1,000 m: 140.07 m/s after 14.28 s", () => {
    const f = freeFall(1000);
    expect(f.v).toBeCloseTo(140.07, 2);
    expect(f.t).toBeCloseTo(14.28, 2);
  });
  it("stopping from 140 m/s at T/W 3 takes about 500 m", () => {
    expect(stoppingDistance(140, 3)).toBeCloseTo(499.6, 0);
  });
  it("burning at h0/(T/W) lands softly; burning at 500 m from a 1,000 m drop hovers (ISSUE-P6-01)", () => {
    expect(idealBurnHeight(1000, 3)).toBeCloseTo(333.3, 1);
    const good = simulateDrop(1000, 3, idealBurnHeight(1000, 3));
    expect(good.touchdownSpeed).toBeLessThan(2);
    const early = simulateDrop(1000, 3, 500);
    expect(early.hovering).toBe(true);
    expect(early.stopHeight).toBeCloseTo(250, -1);
  });
});

describe("heat and wave (P7 exact answers)", () => {
  it("heat peak at t = 1 with α = 0.1 is 0.373 within 0.5%", () => {
    const n = 50;
    const dt = heatStableDt(0.1, 1 / n) / 2;
    const u = solveHeat(n, 0.1, dt, 1);
    expect(Math.abs(u[25] / 0.373 - 1)).toBeLessThan(0.005);
    expect(heatExact(0.5, 1, 0.1)).toBeCloseTo(0.373, 3);
  });
  it("hand-check 2: α = 0.1, dx = 0.02 → max dt 0.002", () => {
    expect(heatStableDt(0.1, 0.02)).toBeCloseTo(0.002, 9);
  });
  it("the wave returns to its start after one period t = 2/c (within 1%)", () => {
    const n = 100;
    const dx = 1 / n;
    const c = 1;
    const dt = 0.5 * dx;
    const u0 = grid(n).map((x) => Math.sin(Math.PI * x));
    let prev = u0;
    let u = waveStart(u0, c, dt, dx);
    for (let k = 1; k < Math.round(2 / c / dt); k++) {
      const next = waveStep(u, prev, c, dt, dx);
      prev = u;
      u = next;
    }
    expect(Math.abs(u[50] - 1)).toBeLessThan(0.01);
  });
});

describe("stable fluids (P8)", () => {
  it("projection removes most of the divergence (illustrative grid, not P8's 1e-4)", () => {
    const f = new Fluid2D(32);
    for (let j = 1; j <= 32; j++)
      for (let i = 1; i <= 32; i++) {
        // A squeezing flow that is zero at the walls, like a real one.
        const x = i / 33;
        const y = j / 33;
        f.u[f.ix(i, j)] = Math.sin(Math.PI * x) ** 2 * Math.sin(Math.PI * y);
        f.v[f.ix(i, j)] = Math.sin(Math.PI * x) * Math.sin(Math.PI * y) ** 2;
      }
    const before = f.maxDivergence();
    f.project(400);
    expect(before).toBeGreaterThan(0.1);
    expect(f.maxDivergence()).toBeLessThan(before / 5);
  });
  it("more pressure iterations leave less squeeze (why P8 Stage 13 wants a better solver)", () => {
    const after = (iters: number) => {
      const f = new Fluid2D(48);
      f.setDisc(24, 26, 5);
      for (let k = 0; k < 40; k++) {
        f.addSource(24, 5, 2, 0.6, 1.2);
        f.step(0.06, 0.00005, 3, iters);
      }
      return f.lastProjection.after;
    };
    expect(after(300)).toBeLessThan(after(5) / 2);
  });

  it("smoke rises with buoyancy", () => {
    const f = new Fluid2D(32);
    const centreY = () => {
      let m = 0;
      let s = 0;
      for (let j = 1; j <= 32; j++)
        for (let i = 1; i <= 32; i++) {
          m += f.d[f.ix(i, j)];
          s += j * f.d[f.ix(i, j)];
        }
      return s / m;
    };
    f.addSource(16, 6, 2, 1, 0);
    const y0 = centreY();
    for (let k = 0; k < 30; k++) f.step(0.05, 0.0001, 4);
    expect(centreY()).toBeGreaterThan(y0 + 2);
  });
});

import { deltaV, fuelForStage, fuelForStages } from "./rocket";
describe("rocket equation (P5 hand-check 3)", () => {
  it("ve = 3,000 and mass ratio 10 give 6,908 m/s", () => {
    expect(deltaV(3000, 10, 1)).toBeCloseTo(6907.8, 1);
  });
  it("fuel for one stage reproduces its delta_v", () => {
    const f = fuelForStage(5000, 3000, 1000, 0.1);
    expect(deltaV(3000, 1000 + 1.1 * f, 1000 + 0.1 * f)).toBeCloseTo(5000, 6);
  });
  it("two stages need less fuel than one for the same delta_v (Stage 9)", () => {
    const one = fuelForStages(6500, 3000, 1000, 0.1, 1);
    const two = fuelForStages(6500, 3000, 1000, 0.1, 2);
    expect(two).toBeLessThan(one);
  });
  it("one stage with tanks at 10% of fuel cannot reach 7,788 m/s at ve = 3,000", () => {
    expect(fuelForStages(7788, 3000, 1000, 0.1, 1)).toBe(Infinity);
    expect(Number.isFinite(fuelForStages(7788, 3000, 1000, 0.1, 2))).toBe(true);
  });
});
