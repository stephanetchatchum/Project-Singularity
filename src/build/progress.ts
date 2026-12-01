/** Which build steps are finished, stored per project in the meta table. */
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../data/db";

const key = (projectId: string) => `build:${projectId}`;

export async function setStepDone(projectId: string, step: string, done: boolean) {
  await db.transaction("rw", db.meta, async () => {
    const list = ((await db.meta.get(key(projectId)))?.value as string[] | undefined) ?? [];
    const next = done ? [...new Set([...list, step])] : list.filter((s) => s !== step);
    await db.meta.put({ key: key(projectId), value: next });
  });
}

export interface BuildProgress {
  doneSteps: Set<string>;
  doneStages: Set<string>;
}

export function useBuildProgress(projectId: string | undefined): BuildProgress | undefined {
  return useLiveQuery(async () => {
    if (!projectId) return undefined;
    const list = ((await db.meta.get(key(projectId)))?.value as string[] | undefined) ?? [];
    const stages = await db.stageState.where("projectId").equals(projectId).toArray();
    return {
      doneSteps: new Set(list),
      doneStages: new Set(stages.filter((s) => s.status === "done").map((s) => s.stageId)),
    };
  }, [projectId]);
}
