import { describe, expect, it } from "vitest";
import { focusProject, nextLesson } from "./focus";
import { lessonsInOrder } from "../lessons/registry";

const lessons = lessonsInOrder();

describe("choosing what comes next", () => {
  it("with no focus, starts with the easiest unfinished project", () => {
    expect(focusProject(null, new Set())).toBe("p1-slingshot");
    expect(focusProject(null, new Set(["p1-slingshot"]))).toBe("p8-earth-obs");
  });

  it("follows any project Stephane chooses, even a hard one", () => {
    expect(focusProject("p6-fluid-cpp", new Set())).toBe("p6-fluid-cpp");
    expect(nextLesson("p6-fluid-cpp", lessons, new Set()).projectId).toBe("p6-fluid-cpp");
  });

  it("suggests the focus project's next unfinished lesson", () => {
    const first = nextLesson("p2-black-hole", lessons, new Set());
    expect(first.id).toBe("p2-light-flat-space");
    expect(nextLesson("p2-black-hole", lessons, new Set([first.id])).id).toBe("p2-bend-shadow");
  });

  it("moves on to another unfinished lesson when the focus has none left", () => {
    const done = new Set(lessons.filter((l) => l.projectId === "p5-em-field").map((l) => l.id));
    expect(nextLesson("p5-em-field", lessons, done).projectId).not.toBe("p5-em-field");
  });
});
