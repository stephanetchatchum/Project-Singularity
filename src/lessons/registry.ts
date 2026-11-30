import type { Lesson } from "./types";
import { PROJECTS } from "../data/projects";
import { CHECKS } from "./checks";
import { SCENES } from "../scenes/registry";
import lightFlatSpace from "../content/lessons/p2-light-flat-space.json";
import p1_gravity_pull from "../content/lessons/p1-gravity-pull.json";
import p1_slingshot_viewpoint from "../content/lessons/p1-slingshot-viewpoint.json";
import p8_ndvi_light from "../content/lessons/p8-ndvi-light.json";
import p5_field_arrows from "../content/lessons/p5-field-arrows.json";
import p2_bend_shadow from "../content/lessons/p2-bend-shadow.json";
import p3_orbit_speed from "../content/lessons/p3-orbit-speed.json";
import p4_free_fall_burn from "../content/lessons/p4-free-fall-burn.json";
import p7_finite_difference from "../content/lessons/p7-finite-difference.json";
import p6_divergence from "../content/lessons/p6-divergence.json";

/** All lessons, in teaching order. */
export const LESSONS: readonly Lesson[] = [
  p1_gravity_pull as Lesson,
  p1_slingshot_viewpoint as Lesson,
  p8_ndvi_light as Lesson,
  p5_field_arrows as Lesson,
  lightFlatSpace as Lesson,
  p2_bend_shadow as Lesson,
  p3_orbit_speed as Lesson,
  p4_free_fall_burn as Lesson,
  p7_finite_difference as Lesson,
  p6_divergence as Lesson,
];

/** Lessons by project difficulty (easiest first), keeping each project's own order. */
export function lessonsInOrder(): Lesson[] {
  const level = (l: Lesson) => PROJECTS.find((p) => p.id === l.projectId)?.level ?? 99;
  return LESSONS.map((l, i) => ({ l, i }))
    .sort((a, b) => level(a.l) - level(b.l) || a.i - b.i)
    .map((x) => x.l);
}

export function findLesson(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}

/** Problems that would break playback or mislead; empty means the lesson is valid. */
export function lessonProblems(lesson: Lesson): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  if (!SCENES[lesson.scene]) problems.push(`unknown scene ${lesson.scene}`);
  lesson.beats.forEach((b, i) => {
    if (ids.has(b.id)) problems.push(`beat ${i}: duplicate id ${b.id}`);
    ids.add(b.id);
    if (b.text.split(/[.!?](\s|$)/).filter((s) => s.trim()).length > 2)
      problems.push(`beat ${b.id}: more than two sentences; split it`);
    if (b.text.length > 160) problems.push(`beat ${b.id}: caption longer than 160 characters`);
    const extra = SCENES[lesson.scene]?.focusKeys ?? [];
    if (b.scene.focus && !b.scene.show.includes(b.scene.focus) && !extra.includes(b.scene.focus))
      problems.push(`beat ${b.id}: focus layer is not shown`);
    for (const h of b.equation?.highlight ?? [])
      if (!b.equation!.tex.includes(`{${h}}`))
        problems.push(`beat ${b.id}: highlight ${h} not in tex`);
  });
  for (const t of lesson.tasks) {
    if (t.hints.length === 0) problems.push(`task ${t.id}: needs at least one hint`);
    if (t.kind === "number" && !CHECKS[t.check])
      problems.push(`task ${t.id}: unknown check ${t.check}`);
    if (t.kind === "choice") {
      if (!t.options.some((o) => o.id === t.correct))
        problems.push(`task ${t.id}: correct option missing`);
      for (const o of t.options)
        if (o.id !== t.correct && !t.why[o.id])
          problems.push(`task ${t.id}: no feedback for ${o.id}`);
    }
  }
  return problems;
}
