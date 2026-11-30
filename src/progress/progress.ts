/**
 * Writing progress: submitting evidence ticks a stage only when every
 * requirement passes. Project status follows its verified stages.
 */
import { db, type EvidenceRecord } from "../data/db";
import { SPECS } from "../specs/specs";
import { evaluate, requirementsFor, type Evaluation, type Submission } from "./evidence";

export async function submitEvidence(
  projectId: string,
  stageId: string,
  sub: Submission,
): Promise<Evaluation> {
  const result = evaluate(requirementsFor(projectId, stageId), sub);
  const now = Date.now();
  const record: EvidenceRecord = {
    key: `${projectId}:${stageId}`,
    projectId,
    stageId,
    ...sub,
    passed: result.ok,
    problems: result.problems,
    updatedAt: now,
  };
  await db.transaction("rw", [db.evidence, db.stageState, db.projectState], async () => {
    await db.evidence.put(record);
    if (result.ok) {
      await db.stageState.put({
        key: record.key,
        projectId,
        stageId,
        status: "done",
        statusSource: "verified",
        updatedAt: now,
      });
    }
    await refreshProjectStatus(projectId, now);
  });
  return result;
}

/** Mark a stage as started (no evidence needed to start). */
export async function startStage(projectId: string, stageId: string) {
  const now = Date.now();
  const key = `${projectId}:${stageId}`;
  const existing = await db.stageState.get(key);
  if (existing?.status === "done") return;
  await db.stageState.put({
    key,
    projectId,
    stageId,
    status: "in-progress",
    statusSource: "verified",
    updatedAt: now,
  });
  await refreshProjectStatus(projectId, now);
}

/** Planned → in progress → completed, from the stages that are verified done. */
async function refreshProjectStatus(projectId: string, now: number) {
  const stages = SPECS[projectId].stages;
  const rows = await db.stageState.where("projectId").equals(projectId).toArray();
  const done = stages.filter((s) =>
    rows.some((r) => r.stageId === s.id && r.status === "done"),
  ).length;
  const status = done === stages.length ? "completed" : rows.length > 0 ? "in-progress" : "planned";
  await db.projectState.put({ id: projectId, status, statusSource: "verified", updatedAt: now });
}
