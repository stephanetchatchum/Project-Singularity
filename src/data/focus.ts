/**
 * The project Stephane chose to work on. Nothing is locked: any project can be
 * chosen at any time, in any order. With no choice, the easiest unfinished
 * project is suggested.
 */
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";
import { PROJECTS, PROJECTS_BY_LEVEL, type ProjectMeta } from "./projects";

const KEY = "focusProject";

export async function setFocusProject(projectId: string | null) {
  if (projectId) await db.meta.put({ key: KEY, value: projectId });
  else await db.meta.delete(KEY);
}

/** The chosen project, or the easiest one not completed. `chosen` says which. */
export function useFocusProject(): { project: ProjectMeta; chosen: boolean } | undefined {
  return useLiveQuery(async () => {
    const pick = (await db.meta.get(KEY))?.value;
    const chosen = PROJECTS.find((p) => p.id === pick);
    if (chosen) return { project: chosen, chosen: true };
    const states = await db.projectState.toArray();
    const easiest =
      PROJECTS_BY_LEVEL.find((p) => states.find((s) => s.id === p.id)?.status !== "completed") ??
      PROJECTS_BY_LEVEL[0];
    return { project: easiest, chosen: false };
  }, []);
}
