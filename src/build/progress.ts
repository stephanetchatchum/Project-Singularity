/**
 * Build and session progress, stored in the meta table.
 * Project steps are kept per project; the computer set-up is kept once.
 * Each finished step is either "verified" (output matched) or "reported" (his word).
 */
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../data/db";
import { COMPUTER_STAGE, computerSteps, stepKey, type Os } from "./guide";
import type { WarmItem } from "../session/session";

const doneKey = (projectId: string) => `build:${projectId}`;
const verifiedKey = (projectId: string) => `buildv:${projectId}`;
const COMPUTER = "computer";
const OS_KEY = "os";
const WARM_KEY = "warmup";

const owner = (projectId: string, step: string) =>
  step.startsWith(`${COMPUTER_STAGE}.`) ? COMPUTER : projectId;

async function readList(key: string): Promise<string[]> {
  return ((await db.meta.get(key))?.value as string[] | undefined) ?? [];
}

async function update(key: string, change: (list: string[]) => string[]) {
  await db.transaction("rw", db.meta, async () => {
    await db.meta.put({ key, value: change(await readList(key)) });
  });
}

export type How = "verified" | "reported";

export async function setStepDone(projectId: string, step: string, done: boolean, how?: How) {
  const who = owner(projectId, step);
  await update(doneKey(who), (list) =>
    done ? [...new Set([...list, step])] : list.filter((s) => s !== step),
  );
  await update(verifiedKey(who), (list) =>
    done && how === "verified" ? [...new Set([...list, step])] : list.filter((s) => s !== step),
  );
}

/** "My computer is already set up": tick every computer step at once (reported). */
export async function skipComputerSetup() {
  const all = computerSteps().map((s) => stepKey(COMPUTER_STAGE, s.id));
  await update(doneKey(COMPUTER), (list) => [...new Set([...list, ...all])]);
}

export interface BuildProgress {
  doneSteps: Set<string>;
  verifiedSteps: Set<string>;
  doneStages: Set<string>;
  /** Stage ids whose experiment he has run. */
  experiments: Set<string>;
}

export function useBuildProgress(projectId: string | undefined): BuildProgress | undefined {
  return useLiveQuery(async () => {
    if (!projectId) return undefined;
    const [own, pc, ownV, pcV] = await Promise.all([
      readList(doneKey(projectId)),
      readList(doneKey(COMPUTER)),
      readList(verifiedKey(projectId)),
      readList(verifiedKey(COMPUTER)),
    ]);
    const stages = await db.stageState.where("projectId").equals(projectId).toArray();
    const prefix = expKey(projectId, "");
    const exps = await db.meta.where("key").startsWith(prefix).primaryKeys();
    return {
      experiments: new Set(exps.map((k) => String(k).slice(prefix.length))),
      doneSteps: new Set([...own, ...pc]),
      verifiedSteps: new Set([...ownV, ...pcV]),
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

/* ------------------------------------------------------------ warm-up memory */

export function useWarmItems(): Record<string, WarmItem> | undefined {
  return useLiveQuery(
    async () => ((await db.meta.get(WARM_KEY))?.value as Record<string, WarmItem>) ?? {},
    [],
  );
}

export async function saveWarmItem(item: WarmItem) {
  await db.transaction("rw", db.meta, async () => {
    const all = ((await db.meta.get(WARM_KEY))?.value as Record<string, WarmItem>) ?? {};
    await db.meta.put({ key: WARM_KEY, value: { ...all, [item.key]: item } });
  });
}

/* ------------------------------------------------------------ experiments */

const expKey = (projectId: string, stageId: string) => `exp:${projectId}:${stageId}`;

export async function markExperimentDone(projectId: string, stageId: string, record: unknown) {
  await db.meta.put({ key: expKey(projectId, stageId), value: record });
}
