/**
 * The concept map: mathematics, physics and computing ideas, each linked to
 * the project stages, lessons and lab experiments that use it.
 */
import data from "../content/knowledge.json";

export interface Concept {
  id: string;
  title: string;
  area: "Mathematics" | "Physics" | "Computing";
  summary: string;
  speech?: string;
  prereqs: string[];
  usedIn: { projectId: string; stages: string[] }[];
  lessons: string[];
  lab: string[];
}

export const CONCEPTS = data.concepts as Concept[];

/** Depth = length of the longest chain of prerequisites below a concept. */
export function depths(concepts: Concept[] = CONCEPTS): Record<string, number> {
  const byId = new Map(concepts.map((c) => [c.id, c]));
  const memo: Record<string, number> = {};
  const visit = (id: string, seen: Set<string>): number => {
    if (memo[id] !== undefined) return memo[id];
    if (seen.has(id)) throw new Error(`Prerequisite loop at ${id}`);
    seen.add(id);
    const c = byId.get(id)!;
    const d = c.prereqs.length ? 1 + Math.max(...c.prereqs.map((p) => visit(p, seen))) : 0;
    seen.delete(id);
    memo[id] = d;
    return d;
  };
  concepts.forEach((c) => visit(c.id, new Set()));
  return memo;
}

/** Concepts that list `id` as a prerequisite: what it unlocks. */
export function unlocks(id: string): Concept[] {
  return CONCEPTS.filter((c) => c.prereqs.includes(id));
}
