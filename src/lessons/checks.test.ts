import { describe, expect, it } from "vitest";
import { CHECKS } from "./checks";

/** The live answers reproduce the hand-checks in the specs. */
describe("live answers match the specs' hand-checks", () => {
  it.each([
    ["flat-escape-angle", Math.PI, 0.001, "P2 hand-check 1"],
    ["shadow-edge", 5.196, 0.01, "P2 Stage 4"],
    ["accel-sun-r5", 0.04, 1e-12, "P1 Stage 1"],
    ["slingshot-best-case", 3, 1e-12, "P1 hand-check 1"],
    ["ndvi-hand-check", 0.667, 0.0005, "P8 hand-check 1"],
    ["field-q1-r2", 0.25, 1e-12, "P5 cheat sheet: E = kq/r²"],
    ["orbit-speed-200km", 7788, 1, "P3 key numbers"],
    ["freefall-1000", 140.07, 0.01, "P4 hand-check 1"],
    ["second-diff-x2", 2, 1e-12, "P7 hand-check 1"],
    ["heat-dt-max", 0.002, 1e-12, "P7 hand-check 2"],
    ["fluid-memory-64", 4.19, 0.01, "P6 hand-check 5: about 4 MB"],
  ])("%s → %s (%s)", (name, expected, tol) => {
    expect(Math.abs(CHECKS[name]({ b: 10 }) - (expected as number))).toBeLessThanOrEqual(
      tol as number,
    );
  });
});
