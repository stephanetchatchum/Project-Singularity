import { describe, expect, it } from "vitest";
import { AcademyDB, resetAll } from "./db";
import { PROJECTS, PROJECTS_BY_LEVEL } from "./projects";
import { SPEC_ISSUES } from "./specIssues";

describe("project catalogue", () => {
  it("numbers projects 1 to 8 in difficulty order, keeping the old numbers", () => {
    expect(PROJECTS_BY_LEVEL.map((p) => p.level)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(PROJECTS_BY_LEVEL.map((p) => p.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(PROJECTS_BY_LEVEL.map((p) => p.previousNumber)).toEqual([1, 8, 5, 2, 3, 4, 7, 6]);
  });

  it("keeps Black Hole before Rocket to Orbit: that spec reuses step_RK4 from the black hole project", () => {
    const level = (id: string) => PROJECTS.find((p) => p.id === id)!.level;
    expect(level("p2-black-hole")).toBeLessThan(level("p3-rocket-orbit"));
    expect(level("p3-rocket-orbit")).toBeLessThan(level("p4-ai-pilot")); // AI Pilot Stage 13 links to it
  });

  it("has exactly eight projects numbered 1 to 8", () => {
    expect(PROJECTS.map((p) => p.number).sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("matches the stage counts in the original specs", () => {
    const counts = Object.fromEntries(PROJECTS.map((p) => [p.number, p.stageCount]));
    expect(counts).toEqual({ 1: 12, 2: 14, 3: 10, 4: 12, 5: 13, 6: 14, 7: 15, 8: 15 });
  });

  it("shows Earth Observation as Project 2 (formerly 8; its source document says Project 5)", () => {
    const eo = PROJECTS.find((p) => p.id === "p8-earth-obs")!;
    expect(eo.number).toBe(2);
    expect(eo.previousNumber).toBe(8);
    expect(eo.specFiles[0]).toMatch(/source_labelled_Project5/);
  });
});

describe("first-run database", () => {
  it("starts every project at zero (reset requested 2026-11-24)", async () => {
    const db = new AcademyDB(`test-${Math.random()}`);
    const states = await db.projectState.toArray();
    expect(states).toHaveLength(8);
    expect(states.every((s) => s.status === "planned")).toBe(true);
    expect(states.every((s) => s.note === undefined)).toBe(true);
    expect(await db.stageState.count()).toBe(0);
    expect(await db.lessonRuns.count()).toBe(0);
    await db.delete();
  });
});

describe("reset button", () => {
  it("erases all progress and keeps the eight projects", async () => {
    const db = new AcademyDB(`test-${Math.random()}`);
    await db.projectState.update("p1-slingshot", { status: "completed" });
    await db.stageState.add({
      key: "p2-black-hole:1",
      projectId: "p2-black-hole",
      stageId: "1",
      status: "done",
      statusSource: "verified",
      updatedAt: 1,
    });
    await db.lessonRuns.add({ lessonId: "x", finishedAt: 1, narrator: "x", tasks: [] });
    await resetAll(db);
    expect((await db.projectState.toArray()).every((s) => s.status === "planned")).toBe(true);
    expect(await db.projectState.count()).toBe(8);
    expect(await db.stageState.count()).toBe(0);
    expect(await db.lessonRuns.count()).toBe(0);
    expect(await db.meta.get("resetAt")).toBeDefined();
    await db.delete();
  });
});

describe("spec issues", () => {
  it("records Stephane's decisions (approved 12 Dec 2026)", () => {
    expect(SPEC_ISSUES.map((i) => [i.id, i.status])).toEqual([
      ["ISSUE-P1-01", "approved"],
      ["ISSUE-P5-01", "approved"],
      ["ISSUE-P6-01", "approved"],
    ]);
  });

  it("states numbers that are actually correct", () => {
    // P1: 0.447 is below the circular speed sqrt(0.2), so the orbit is an ellipse.
    const ratio = (0.447 / Math.sqrt(0.2)) ** 2;
    const closest = (5 * ratio) / (2 - ratio);
    expect(5 - closest).toBeGreaterThan(0.009);
    // P3: sqrt(2) x 7,788 vs escape speed from the surface radius
    const mu = 3.986e14;
    const R = 6.371e6;
    expect(Math.SQRT2 * 7788).toBeCloseTo(11014, -1);
    expect(Math.sqrt(mu / R)).toBeCloseTo(7910, -1);
    expect(Math.sqrt((2 * mu) / R)).toBeCloseTo(11186, -1);
    // P4: burn height for a 1,000 m drop with net braking 2g: g(1000 - h) = 2g h
    const h = 1000 / 3;
    expect(h).toBeCloseTo(333.3, 1);
    expect(Math.sqrt(2 * 9.81 * 500)).toBeCloseTo(99.0, 0);
  });
});

describe("upgrade from an older database", () => {
  it("resets existing installs to zero once", async () => {
    const { default: Dexie } = await import("dexie");
    const name = `upgrade-${Math.random()}`;
    const old = new Dexie(name);
    old.version(3).stores({
      projectState: "id, status",
      meta: "key",
      lessonRuns: "++id, lessonId, finishedAt",
      stageState: "key, projectId",
    });
    await old.table("projectState").put({ id: "p1-slingshot", status: "completed" });
    await old.table("stageState").put({ key: "p5-em-field:4.1", projectId: "p5-em-field" });
    await old.table("lessonRuns").add({ lessonId: "p2-light-flat-space", finishedAt: 1 });
    old.close();

    const db = new AcademyDB(name);
    expect((await db.projectState.toArray()).every((s) => s.status === "planned")).toBe(true);
    expect(await db.stageState.count()).toBe(0);
    expect(await db.lessonRuns.count()).toBe(0);
    await db.delete();
  });
});
