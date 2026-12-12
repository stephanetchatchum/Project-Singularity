import { writeFileSync } from "node:fs";
import { PROJECTS_BY_LEVEL } from "../../src/data/projects";
import { buildGuide } from "../../src/build/guide";
import { SPECS } from "../../src/specs/specs";
import { SPEC_ISSUES } from "../../src/data/specIssues";
import { LESSONS } from "../../src/lessons/registry";
const out = PROJECTS_BY_LEVEL.map((p) => ({
  meta: p,
  guide: buildGuide(p.id),
  spec: SPECS[p.id],
  issues: SPEC_ISSUES.filter((i) => i.projectId === p.id),
  lessons: LESSONS.filter((l) => l.projectId === p.id).map((l) => ({ id: l.id, title: l.title, prepares: l.prepares, recap: l.recap })),
}));
writeFileSync("/tmp/docs/data.json", JSON.stringify(out, null, 1));
console.log("ok", out.length);
