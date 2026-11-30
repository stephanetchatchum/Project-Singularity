import { beforeEach, expect, it } from "vitest";
import { db, resetAll } from "./db";
import { setFocusProject } from "./focus";

beforeEach(async () => {
  await db.open();
  await resetAll(db);
});

it("remembers any chosen project and can clear the choice", async () => {
  await setFocusProject("p6-fluid-cpp"); // the hardest one: allowed
  expect((await db.meta.get("focusProject"))?.value).toBe("p6-fluid-cpp");
  await setFocusProject(null);
  expect(await db.meta.get("focusProject")).toBeUndefined();
});
