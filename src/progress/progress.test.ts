import { beforeEach, describe, expect, it } from "vitest";
import { db, resetAll } from "../data/db";
import { submitEvidence, startStage } from "./progress";
import { backupProblem, exportBackup, importBackup } from "./backup";
import type { Submission } from "./evidence";

const good: Submission = {
  attested: [true],
  values: { bcrit: "5.197" },
  testOutput: "4 passed in 0.3s",
  screenshots: ["data:image/png;base64,AAAA"],
  explanation: "",
  prUrl: "",
};

beforeEach(async () => {
  await db.open();
  await resetAll(db);
});

describe("ticking stages", () => {
  it("ticks a stage only when the evidence passes", async () => {
    const bad = await submitEvidence("p2-black-hole", "4", { ...good, values: { bcrit: "5.3" } });
    expect(bad.ok).toBe(false);
    expect(await db.stageState.get("p2-black-hole:4")).toBeUndefined();

    const ok = await submitEvidence("p2-black-hole", "4", good);
    expect(ok.ok).toBe(true);
    expect(await db.stageState.get("p2-black-hole:4")).toMatchObject({
      status: "done",
      statusSource: "verified",
    });
    expect((await db.projectState.get("p2-black-hole"))?.status).toBe("in-progress");
  });

  it("starting a stage puts the project in progress", async () => {
    await startStage("p8-earth-obs", "1");
    expect((await db.projectState.get("p8-earth-obs"))?.status).toBe("in-progress");
  });
});

describe("backups", () => {
  it("round-trips everything", async () => {
    await submitEvidence("p2-black-hole", "4", good);
    await db.notes.add({ text: "Shadow edge is 3√3", createdAt: 1, updatedAt: 1 });
    const file = JSON.parse(JSON.stringify(await exportBackup()));
    await resetAll(db);
    expect(await db.notes.count()).toBe(0);
    await importBackup(file);
    expect(await db.notes.count()).toBe(1);
    expect(await db.stageState.get("p2-black-hole:4")).toMatchObject({ status: "done" });
    expect((await db.evidence.get("p2-black-hole:4"))?.screenshots).toHaveLength(1);
  });

  it("refuses files that are not academy backups", () => {
    expect(backupProblem({ hello: 1 })).toMatch(/not an academy backup/);
    expect(
      backupProblem({ app: "computational-science-academy", schema: 999, tables: {} }),
    ).toMatch(/newer/);
  });
});
