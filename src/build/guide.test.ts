import { describe, expect, it } from "vitest";
import { PROJECTS } from "../data/projects";
import { SPECS } from "../specs/specs";
import { buildGuide, nextPosition, stepKey } from "./guide";

describe("build guides", () => {
  it("covers set-up and every spec stage of every project", () => {
    for (const p of PROJECTS) {
      const g = buildGuide(p.id);
      expect(g[0].id).toBe("0");
      expect(g.slice(1).map((s) => s.id)).toEqual(SPECS[p.id].stages.map((s) => s.id));
      for (const stage of g) {
        expect(stage.steps.length).toBeGreaterThan(0);
        const ids = stage.steps.map((s) => s.id);
        expect(new Set(ids).size).toBe(ids.length);
      }
    }
  });

  it("ends every spec stage with check then commit", () => {
    for (const p of PROJECTS) {
      for (const stage of buildGuide(p.id).slice(1)) {
        expect(stage.steps.slice(-2).map((s) => s.kind)).toEqual(["check", "commit"]);
      }
    }
  });

  it("keeps each step to one short sitting", () => {
    for (const p of PROJECTS)
      for (const stage of buildGuide(p.id))
        for (const step of stage.steps) expect(step.minutes).toBeLessThanOrEqual(15);
  });

  it("uses the spec's own sub-steps where it has them", () => {
    const stage4 = buildGuide("p5-em-field").find((s) => s.id === "4")!;
    expect(stage4.steps.length).toBeGreaterThan(3);
  });

  it("walks forward one step at a time", () => {
    const g = buildGuide("p1-slingshot");
    const done = new Set<string>();
    expect(nextPosition(g, done, new Set())).toEqual({ stageIndex: 0, stepIndex: 0 });
    for (const s of g[0].steps) done.add(stepKey("0", s.id));
    expect(nextPosition(g, done, new Set())).toEqual({ stageIndex: 1, stepIndex: 0 });
    for (const s of g[1].steps) if (s.kind === "do") done.add(stepKey("1", s.id));
    const atCheck = nextPosition(g, done, new Set())!;
    expect(g[1].steps[atCheck.stepIndex].kind).toBe("check");
    // Verified stage: only the commit is left.
    const atCommit = nextPosition(g, done, new Set(["1"]))!;
    expect(g[1].steps[atCommit.stepIndex].kind).toBe("commit");
  });

  it("treats a stage verified elsewhere as done apart from its commit", () => {
    const g = buildGuide("p1-slingshot");
    const done = new Set(g[0].steps.map((s) => stepKey("0", s.id)));
    done.add(stepKey("1", "commit"));
    expect(nextPosition(g, done, new Set(["1"]))).toEqual({ stageIndex: 2, stepIndex: 0 });
  });
});

describe("spoken steps", () => {
  it("never reads out a hidden answer", async () => {
    const { stepSpeech } = await import("./guide");
    const paper = buildGuide("p1-slingshot")[1].steps[0];
    expect(paper.reveal).toBe(true);
    expect(stepSpeech(paper)).not.toContain(paper.see!);
  });
});
