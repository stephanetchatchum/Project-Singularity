/**
 * What each stage needs before it can be ticked, and the check itself.
 *
 * Requirements come from the specs, never from the UI:
 *  - attest:     the stage's own "Done when", confirmed point by point
 *  - values:     numbers the "Done when" names (content/evidence/checks.json)
 *  - test:       specs whose workflow says "A stage is only ticked when its test passes"
 *  - screenshot: specs whose workflow asks for "a screenshot of the result" in each PR
 *  - explain:    stages whose "Done when" asks for a sentence or an explanation
 *  - link:       a PR link is accepted as context only; it never ticks a stage
 */

import evidenceData from "../content/evidence/checks.json";
import { SPECS } from "../specs/specs";

export interface ValueCheck {
  id: string;
  label: string;
  unit: string;
  quote: string;
  where?: "doneWhen" | "handcheck" | "body";
  target?: number;
  tol?: number;
  precisionRule?: boolean;
  min?: number;
  max?: number;
  gt?: number;
  lt?: number;
  /** No pass/fail: the spec only asks for the number to be printed. */
  record?: boolean;
}

export interface Requirements {
  attest: string[];
  values: ValueCheck[];
  test: { required: boolean; reason: string };
  screenshot: { required: boolean; reason: string };
  explain: string | null;
}

export interface Submission {
  attested: boolean[];
  values: Record<string, string>;
  testOutput: string;
  screenshots: string[];
  explanation: string;
  prUrl: string;
}

const CHECKS = evidenceData.checks as Record<string, ValueCheck[]>;
const EXPLAIN = evidenceData.explain as Record<string, string>;
const WORKFLOW_SPECS = [
  "p2-black-hole",
  "p3-rocket-orbit",
  "p4-ai-pilot",
  "p6-fluid-cpp",
  "p7-julia-pde",
  "p8-earth-obs",
];

export function checksFor(projectId: string, stageId: string): ValueCheck[] {
  return CHECKS[`${projectId}:${stageId}`] ?? [];
}

/** Everything stage `stageId` of `projectId` needs before it can be ticked. */
export function requirementsFor(projectId: string, stageId: string): Requirements {
  const spec = SPECS[projectId];
  const stage = spec.stages.find((s) => s.id === stageId);
  if (!stage) throw new RangeError(`No stage ${stageId} in ${projectId}`);

  // Attest the "Done when"; P5 phases attest each step's "You'll see" instead.
  let attest: string[];
  if (stage.steps && stage.steps.length > 0)
    attest = stage.steps.map(
      (s) => `${s.id} ${s.title}: ${s.fields["You'll see"] ?? s.fields.Note ?? s.title}`,
    );
  else if (stage.doneWhen) attest = [stage.doneWhen];
  else attest = [stage.body || stage.title];

  const fromWorkflow = WORKFLOW_SPECS.includes(projectId);
  return {
    attest,
    values: checksFor(projectId, stageId),
    test: fromWorkflow
      ? { required: true, reason: "Your spec: “A stage is only ticked when its test passes.”" }
      : { required: false, reason: "This spec has no testing rule, so test output is optional." },
    screenshot: fromWorkflow
      ? { required: true, reason: "Your spec: each PR has “a screenshot of the result”." }
      : projectId === "p5-em-field"
        ? { required: true, reason: "Your guide: “Something moves on screen at every step.”" }
        : { required: false, reason: "Optional for this spec, but it helps your README." },
    explain: EXPLAIN[`${projectId}:${stageId}`] ?? null,
  };
}

/** Read a typed number: "0.0414", "-0.21", "1e-4", "5,000", "3.14159". */
export function parseNumber(raw: string): number | null {
  const s = raw
    .trim()
    .replace(/,(?=\d{3}\b)/g, "")
    .replace(/\s+/g, "")
    .replace("−", "-");
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
  return Number(s);
}

export type CheckResult = { ok: boolean; message: string };

/** Compare one measured value with what the spec asks for. */
export function checkValue(c: ValueCheck, raw: string): CheckResult {
  const v = parseNumber(raw);
  if (v === null) return { ok: false, message: "Enter a number, like 0.041 or 1e-4." };
  if (c.record) return { ok: true, message: "Recorded." };
  const fails: string[] = [];
  if (c.target !== undefined && c.tol !== undefined && Math.abs(v - c.target) > c.tol + 1e-12)
    fails.push(`needs ${c.target} ± ${round(c.tol)}`);
  if (c.min !== undefined && v < c.min) fails.push(`needs at least ${c.min}`);
  if (c.max !== undefined && v > c.max) fails.push(`needs at most ${c.max}`);
  if (c.gt !== undefined && !(v > c.gt)) fails.push(`needs more than ${c.gt}`);
  if (c.lt !== undefined && !(v < c.lt)) fails.push(`needs less than ${c.lt}`);
  return fails.length
    ? { ok: false, message: `Not yet: ${fails.join(", ")}.` }
    : { ok: true, message: "Matches the spec." };
}

/**
 * Does pasted test output show a clean pass? Understands pytest, Julia's Test,
 * Catch2, doctest and CTest summaries.
 */
export function checkTestOutput(raw: string): CheckResult {
  const t = raw.trim();
  if (!t) return { ok: false, message: "Paste the summary your test runner printed." };
  const failed =
    /\b[1-9]\d* (failed|errors?)\b/i.test(t) ||
    /\|\s*(Pass\s+)?(Fail|Error)\b/.test(t) ||
    /\btest cases?:.*\b[1-9]\d* failed/i.test(t) ||
    /Status: FAILURE/.test(t) ||
    /tests passed, [1-9]\d* tests? failed/.test(t);
  if (failed) return { ok: false, message: "The output shows failures or errors." };
  const passed =
    /\b\d+ passed\b/.test(t) ||
    (/Test Summary:/.test(t) && /\bPass\b/.test(t)) ||
    /All tests passed/.test(t) ||
    /Status: SUCCESS/.test(t) ||
    /100% tests passed/.test(t);
  return passed
    ? { ok: true, message: "Tests pass." }
    : { ok: false, message: "No test summary found (for pytest, the last line, like “5 passed”)." };
}

export interface Evaluation {
  ok: boolean;
  problems: string[];
  values: Record<string, CheckResult>;
}

/** Check a whole submission against a stage's requirements. */
export function evaluate(req: Requirements, sub: Submission): Evaluation {
  const problems: string[] = [];
  if (req.attest.some((_, i) => !sub.attested[i]))
    problems.push("Confirm each “Done when” point is true.");
  const values: Record<string, CheckResult> = {};
  for (const c of req.values) {
    values[c.id] = checkValue(c, sub.values[c.id] ?? "");
    if (!values[c.id].ok) problems.push(`${c.label}: ${values[c.id].message}`);
  }
  if (req.test.required) {
    const t = checkTestOutput(sub.testOutput);
    if (!t.ok) problems.push(`Tests: ${t.message}`);
  }
  if (req.screenshot.required && sub.screenshots.length === 0)
    problems.push("Add a screenshot of the result.");
  if (req.explain && sub.explanation.trim().split(/\s+/).length < 6)
    problems.push("Write your explanation (at least one full sentence).");
  // A PR link is context only. It is never counted towards ticking a stage.
  return { ok: problems.length === 0, problems, values };
}

function round(n: number) {
  return Number(n.toPrecision(3));
}
