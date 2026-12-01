import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { db } from "../data/db";
import { computerSteps } from "./guide";
import { setStepDone, skipComputerSetup } from "./progress";

describe("build progress", () => {
  it("shares the computer set-up between projects and keeps project steps apart", async () => {
    await setStepDone("p1-slingshot", "pc.git", true);
    await setStepDone("p1-slingshot", "0.folder", true);
    expect((await db.meta.get("build:computer"))?.value).toEqual(["pc.git"]);
    expect((await db.meta.get("build:p1-slingshot"))?.value).toEqual(["0.folder"]);
    expect(await db.meta.get("build:p8-earth-obs")).toBeUndefined();
  });

  it("skips the whole computer set-up in one go", async () => {
    await skipComputerSetup();
    const list = (await db.meta.get("build:computer"))?.value as string[];
    expect(list.length).toBe(computerSteps().length);
  });
});
