import { describe, expect, it } from "vitest";
import { LESSONS } from "../lessons/registry";
import { SPECS } from "../specs/specs";
import { PROJECTS } from "../data/projects";
import { buildGuide } from "../build/guide";
import {
  checkPytest,
  checkRed,
  compareNumbers,
  ledgerText,
  lessonForStage,
  pickWarmUp,
  reachesCheck,
  scheduleAfter,
  sessionSteps,
  stagesPrepared,
  BUILD_BUDGET,
} from "./session";

const DAY = 24 * 3600 * 1000;

describe("lessons and stages", () => {
  it("reads the stages a lesson prepares", () => {
    expect(stagesPrepared("P1 · Stage 1")).toEqual(["1"]);
    expect(stagesPrepared("P1 · Hand-check 1, Stages 4–5")).toEqual(["4", "5"]);
    expect(stagesPrepared("P8 · Stages 1–2, 5")).toEqual(["1", "2", "5"]);
    expect(stagesPrepared("P3 · Phase 4")).toEqual(["4"]);
  });

  it("finds a real stage for every lesson", () => {
    for (const l of LESSONS) {
      const ids = SPECS[l.projectId].stages.map((s) => s.id);
      const prepared = stagesPrepared(l.prepares);
      expect(prepared.length, l.id).toBeGreaterThan(0);
      for (const id of prepared) expect(ids, l.id).toContain(id);
      expect(lessonForStage(LESSONS, l.projectId, prepared[0])).toBeDefined();
    }
  });
});

describe("comparing numbers", () => {
  const e = { label: "pull", value: 0.04, tol: 0.0005 };
  it("says matches, close or wrong, and by how much", () => {
    expect(compareNumbers("0.04", e).verdict).toBe("matches");
    expect(compareNumbers("0.0403", e).verdict).toBe("matches");
    expect(compareNumbers("0.042", e).verdict).toBe("close");
    expect(compareNumbers("0.4", e)).toMatchObject({ verdict: "wrong" });
    expect(compareNumbers("0.4", e).diff).toBeCloseTo(0.36);
    expect(compareNumbers("hello", e).verdict).toBe("unreadable");
  });

  it("reads vectors and scientific notation", () => {
    const v = { label: "xyz", value: [0, -1, 2], tol: 0.0005 };
    expect(compareNumbers("(0, −1, 2)", v).verdict).toBe("matches");
    expect(compareNumbers("0, 1, 2", v).verdict).toBe("wrong");
    expect(compareNumbers("1.7e-13", { label: "drift", value: 0, tol: 1e-6 }).verdict).toBe(
      "matches",
    );
  });

  it("checks pytest output", () => {
    expect(checkPytest("==== 3 passed in 0.1s ====", 3).ok).toBe(true);
    expect(checkPytest("1 failed, 2 passed", 2).ok).toBe(false);
    expect(checkPytest("2 passed", 3).ok).toBe(false);
    expect(checkPytest("", 1).ok).toBe(false);
    expect(checkRed("1 failed, 2 passed").ok).toBe(true);
    expect(checkRed("3 passed").ok).toBe(false);
  });
});

describe("warm-up review", () => {
  it("brings a missed question back after 1, then 3, then 7 days", () => {
    let item = scheduleAfter(undefined, "q", false, 0);
    expect(item.due).toBe(DAY);
    item = scheduleAfter(item, "q", true, DAY);
    expect(item.due).toBe(DAY + 3 * DAY);
    item = scheduleAfter(item, "q", true, 4 * DAY);
    expect(item.due).toBe(4 * DAY + 7 * DAY);
    item = scheduleAfter(item, "q", true, 11 * DAY);
    expect(item.due).toBeNull();
    expect(item.wrong).toBe(1);
  });

  it("asks a due question first, the most-missed one first", () => {
    const items = {
      a: { key: "a", wrong: 1, level: 0, due: 5, lastAsked: 1 },
      b: { key: "b", wrong: 3, level: 0, due: 5, lastAsked: 2 },
      c: { key: "c", wrong: 0, level: 0, due: null, lastAsked: 0 },
    };
    expect(pickWarmUp(["a", "b", "c"], items, 10)).toBe("b");
    expect(pickWarmUp(["a", "b", "c"], items, 1)).toBe("c");
    expect(pickWarmUp([], items, 10)).toBeNull();
  });
});

describe("session plan", () => {
  it("fits build steps into the budget and stops at the stage's check", () => {
    const g = buildGuide("p1-slingshot");
    const stage1 = 2;
    const planned = sessionSteps(g, { stageIndex: stage1, stepIndex: 0 });
    const minutes = planned.reduce((n, j) => n + g[stage1].steps[j].minutes, 0);
    expect(planned.length).toBeGreaterThan(0);
    expect(minutes).toBeLessThanOrEqual(BUILD_BUDGET);
    for (const j of planned) expect(g[stage1].steps[j].kind).toBe("do");
    const lastDo = g[stage1].steps.filter((s) => s.kind === "do").length - 1;
    const tail = sessionSteps(g, { stageIndex: stage1, stepIndex: lastDo });
    expect(tail).toEqual([lastDo]);
    expect(reachesCheck(g[stage1], tail, new Set(), new Set())).toBe(false);
  });

  it("writes the ledger in the coach's format", () => {
    const text = ledgerText({
      where: "P1 · Stage 1 · step 3",
      verified: ["acceleration test passes"],
      reported: [],
      openQuestion: "why distance cubed?",
      wrongTwice: [],
      next: "write the RK4 step",
    });
    expect(text.split("\n")).toEqual([
      "LEDGER",
      "Project/stage: P1 · Stage 1 · step 3",
      "Verified (I pasted output): acceleration test passes",
      "Reported only: none",
      "Open questions: why distance cubed?",
      "Wrong twice (review next time): none",
      "Next step: write the RK4 step",
    ]);
  });
});

describe("coach rules in the guides", () => {
  it("keeps every step between 1 and 15 minutes", () => {
    for (const p of PROJECTS)
      for (const stage of buildGuide(p.id))
        for (const s of stage.steps) {
          expect(s.minutes).toBeGreaterThanOrEqual(1);
          expect(s.minutes).toBeLessThanOrEqual(15);
        }
  });

  it("never gives more than 4 rungs, and the code rung is at most 3 lines", () => {
    for (const p of PROJECTS)
      for (const stage of buildGuide(p.id))
        for (const s of stage.steps) {
          expect((s.rungs ?? []).length).toBeLessThanOrEqual(4);
          if (s.rungs?.[3]) expect(s.rungs[3].split("\n").length).toBeLessThanOrEqual(3);
        }
  });

  it("puts paper before the test, and the test before the function (Project 1)", () => {
    const g = buildGuide("p1-slingshot");
    for (const stage of g.slice(2, 6)) {
      const ids = stage.steps.map((s) => s.id);
      const firstPaper = ids.findIndex((id) => id.startsWith("paper"));
      const firstTest = ids.findIndex((id) => id.startsWith("test"));
      const firstPass = stage.steps.findIndex((s) => s.pytest);
      expect(firstPaper, stage.id).toBe(0);
      expect(firstTest, stage.id).toBeGreaterThan(firstPaper);
      expect(firstPass, stage.id).toBeGreaterThan(firstTest);
    }
  });

  it("hides every paper answer until he types his number", () => {
    for (const stage of buildGuide("p1-slingshot").slice(2, 6))
      for (const s of stage.steps)
        if (s.id.startsWith("paper")) {
          expect(s.reveal, s.id).toBe(true);
          expect(s.expect, s.id).toBeDefined();
        }
  });

  it("has written steps for every stage: no generic paper/test/build left", () => {
    for (const p of PROJECTS)
      for (const stage of buildGuide(p.id).slice(2)) {
        const ids = stage.steps.map((s) => s.id).slice(0, 3).join();
        expect(ids, `${p.id} stage ${stage.id}`).not.toBe("paper,test,build");
      }
  });

  it("starts Julia and C++ projects with a language comparison and a hello-array exercise", () => {
    for (const id of ["p7-julia-pde", "p6-fluid-cpp"]) {
      const setup = buildGuide(id)[1].steps.map((s) => s.id);
      expect(
        setup.some((s) => s.endsWith("-vs-python")),
        id,
      ).toBe(true);
      expect(
        setup.some((s) => s.endsWith("hello-array")),
        id,
      ).toBe(true);
    }
  });
});

describe("red before green", () => {
  it("asks for a failing run on every Project 1 test-first step, and never on a passing one", () => {
    for (const stage of buildGuide("p1-slingshot").slice(2, 6))
      for (const s of stage.steps) {
        expect(Boolean(s.red && s.pytest), s.id).toBe(false);
        if (s.id.startsWith("test") && !s.pytest) expect(s.red, s.id).toBe(true);
      }
  });
});
