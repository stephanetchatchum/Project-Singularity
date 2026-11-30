import { describe, expect, it } from "vitest";
import { CONCEPTS, depths } from "./knowledge";
import { SPECS } from "../specs/specs";
import { LESSONS } from "../lessons/registry";
import { EXPERIMENTS } from "../lab/data";
import { PROJECTS } from "../data/projects";

describe("knowledge library links", () => {
  it("has unique ids and real prerequisites", () => {
    const ids = new Set(CONCEPTS.map((c) => c.id));
    expect(ids.size).toBe(CONCEPTS.length);
    for (const c of CONCEPTS)
      for (const p of c.prereqs) expect(ids.has(p), `${c.id} → ${p}`).toBe(true);
  });
  it("has no prerequisite loops", () => {
    expect(() => depths()).not.toThrow();
  });
  it("points only at real project stages", () => {
    for (const c of CONCEPTS)
      for (const u of c.usedIn)
        for (const s of u.stages)
          expect(
            SPECS[u.projectId]?.stages.some((x) => x.id === s),
            `${c.id}: ${u.projectId} ${s}`,
          ).toBe(true);
  });
  it("points only at real lessons and lab experiments", () => {
    for (const c of CONCEPTS) {
      for (const l of c.lessons)
        expect(
          LESSONS.some((x) => x.id === l),
          `${c.id}: ${l}`,
        ).toBe(true);
      for (const e of c.lab)
        expect(
          EXPERIMENTS.some((x) => x.id === e),
          `${c.id}: ${e}`,
        ).toBe(true);
    }
  });
  it("covers every project and every lesson", () => {
    for (const p of PROJECTS)
      expect(
        CONCEPTS.some((c) => c.usedIn.some((u) => u.projectId === p.id)),
        p.id,
      ).toBe(true);
    for (const l of LESSONS)
      expect(
        CONCEPTS.some((c) => c.lessons.includes(l.id)),
        l.id,
      ).toBe(true);
  });
  it("keeps summaries short enough to listen to", () => {
    for (const c of CONCEPTS) expect(c.summary.length, c.id).toBeLessThanOrEqual(220);
  });
});
