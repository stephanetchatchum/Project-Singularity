/**
 * What to suggest next, as pure functions (tested). Nothing is locked: any
 * project, stage, lesson or experiment can be opened at any time. The chosen
 * project is stored by src/data/focus.ts; null means "easiest unfinished".
 */
import { PROJECTS_BY_LEVEL } from "../data/projects";
import type { Lesson } from "../lessons/types";

/**
 * The project Mission works from: the chosen focus, or else the easiest
 * project that is not completed.
 */
export function focusProject(focus: string | null, completed: Set<string>): string {
  if (focus) return focus;
  return (PROJECTS_BY_LEVEL.find((p) => !completed.has(p.id)) ?? PROJECTS_BY_LEVEL[0]).id;
}

/**
 * Next lesson to suggest: the first unfinished lesson of the project, else
 * the first unfinished lesson anywhere (easiest first), else a replay.
 */
export function nextLesson(projectId: string, ordered: Lesson[], finished: Set<string>): Lesson {
  return (
    ordered.find((l) => l.projectId === projectId && !finished.has(l.id)) ??
    ordered.find((l) => !finished.has(l.id)) ??
    ordered.find((l) => l.projectId === projectId) ??
    ordered[0]
  );
}
