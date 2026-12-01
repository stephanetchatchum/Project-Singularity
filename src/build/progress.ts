/**
 * Which build steps are finished, stored in the meta table. Project steps are
 * kept per project; the computer set-up is kept once and shared by all.
 */
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../data/db";
import { COMPUTER_STAGE, computerSteps, stepKey, type Os } from "./guide";

const key = (projectId: string) => `build:${projectId}`;
const COMPUTER_KEY = "build:computer";
const OS_KEY = "os";

const storeFor = (projectId: string, step: string) =>
  step.startsWith(`${COMPUTER_STAGE}.`) ? COMPUTER_KEY : key(projectId);

async function update(store: string, change: (list: string[]) => string[]) {
  await db.transaction("rw", db.meta, async () => {
    const list = ((await db.meta.get(store))?.value as string[] | undefined) ?? [];
    await db.meta.put({ key: store, value: change(list) });
  });
}

export async function setStepDone(projectId: string, step: string, done: boolean) {
  await update(storeFor(projectId, step), (list) =>
    done ? [...new Set([...list, step])] : list.filter((s) => s !== step),
  );
}

/** "My computer is already set up": tick every computer step at once. */
export async function skipComputerSetup() {
  const all = computerSteps().map((s) => stepKey(COMPUTER_STAGE, s.id));
  await update(COMPUTER_KEY, (list) => [...new Set([...list, ...all])]);
}

export interface BuildProgress {
  doneSteps: Set<string>;
  doneStages: Set<string>;
}

export function useBuildProgress(projectId: string | undefined): BuildProgress | undefined {
  return useLiveQuery(async () => {
    if (!projectId) return undefined;
    const own = ((await db.meta.get(key(projectId)))?.value as string[] | undefined) ?? [];
    const pc = ((await db.meta.get(COMPUTER_KEY))?.value as string[] | undefined) ?? [];
    const stages = await db.stageState.where("projectId").equals(projectId).toArray();
    return {
      doneSteps: new Set([...own, ...pc]),
      doneStages: new Set(stages.filter((s) => s.status === "done").map((s) => s.stageId)),
    };
  }, [projectId]);
}

/** Windows (Git Bash) unless he switched to Mac/Linux. */
export function useOs(): Os {
  return useLiveQuery(async () => ((await db.meta.get(OS_KEY))?.value as Os) ?? "win", []) ?? "win";
}

export async function setOs(os: Os) {
  await db.meta.put({ key: OS_KEY, value: os });
}
