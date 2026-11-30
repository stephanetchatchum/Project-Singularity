import { describe, expect, it } from "vitest";
import { LESSONS, lessonProblems } from "./registry";
import { PROJECTS } from "../data/projects";
import { estimateSeconds } from "../audio/narrators";

describe("lesson set", () => {
  it("has at least one lesson for every project", () => {
    for (const p of PROJECTS)
      expect(
        LESSONS.some((l) => l.projectId === p.id),
        p.id,
      ).toBe(true);
  });
  it("has unique lesson ids", () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
  });
});

describe("lesson content", () => {
  for (const lesson of LESSONS) {
    it(`${lesson.id} has no structural problems`, () => {
      expect(lessonProblems(lesson)).toEqual([]);
    });

    it(`${lesson.id} belongs to a real project`, () => {
      expect(PROJECTS.some((p) => p.id === lesson.projectId)).toBe(true);
    });

    it(`${lesson.id} fits a short session`, () => {
      const seconds = lesson.beats.reduce((s, b) => s + estimateSeconds(b.speech ?? b.text), 0);
      expect(seconds / 60).toBeLessThanOrEqual(lesson.minutes);
    });
  }
});
