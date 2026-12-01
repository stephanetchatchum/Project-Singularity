/**
 * One session = one short mission, in the coach's order:
 * warm-up review, lesson, experiment, build, check, commit, recap.
 * Everything here is pure so it can be tested.
 */
import type { BuildStage, Expect, Position } from "../build/guide";
import { isStepDone } from "../build/guide";
import type { Lesson } from "../lessons/types";

export const PHASES = [
  "review",
  "lesson",
  "experiment",
  "build",
  "check",
  "commit",
  "recap",
] as const;
export type Phase = (typeof PHASES)[number];

export const PHASE_NAMES: Record<Phase, string> = {
  review: "Warm-up",
  lesson: "Lesson",
  experiment: "Experiment",
  build: "Build",
  check: "Check",
  commit: "Commit",
  recap: "Recap",
};

/** Minutes of build steps in one session (the coach's 10 to 15). */
export const BUILD_BUDGET = 15;
/** Target and hard stop for a whole session. */
export const SESSION_TARGET_MIN = 25;
export const SESSION_STOP_MIN = 30;
/** Stuck this long on one step: write down what you tried, take a break. */
export const STUCK_MIN = 45;

/** Stage ids a lesson prepares, read from text like "P1 · Stage 1", "Stages 4–5", "Stages 1–2, 5", "Phase 4". */
export function stagesPrepared(prepares: string): string[] {
  const part = prepares.match(/(?:Stages?|Phases?)\s+([\d–\-, ]+)/);
  if (!part) return [];
  const out: string[] = [];
  for (const piece of part[1].split(",")) {
    if (!piece.trim()) continue;
    const [a, b] = piece.trim().split(/[–-]/).map(Number);
    if (Number.isNaN(a)) continue;
    for (let n = a; n <= (Number.isNaN(b) || b === undefined ? a : b); n++) out.push(String(n));
  }
  return out;
}

export function lessonForStage(
  lessons: readonly Lesson[],
  projectId: string,
  stageId: string,
): Lesson | undefined {
  return lessons.find(
    (l) => l.projectId === projectId && stagesPrepared(l.prepares).includes(stageId),
  );
}

/** The build steps for one session: from `start`, up to the budget, never past the stage's end. */
export function sessionSteps(
  guide: BuildStage[],
  start: Position,
  budget = BUILD_BUDGET,
): number[] {
  const stage = guide[start.stageIndex];
  const out: number[] = [];
  let used = 0;
  for (let j = start.stepIndex; j < stage.steps.length; j++) {
    const step = stage.steps[j];
    if (step.kind !== "do") break;
    if (out.length > 0 && used + step.minutes > budget) break;
    out.push(j);
    used += step.minutes;
  }
  return out;
}

/** Whether the session reaches the stage's check: all its "do" steps done after this session. */
export function reachesCheck(
  stage: BuildStage,
  planned: readonly number[],
  doneSteps: ReadonlySet<string>,
  doneStages: ReadonlySet<string>,
): boolean {
  return stage.steps.every(
    (s, j) => s.kind !== "do" || planned.includes(j) || isStepDone(stage, s, doneSteps, doneStages),
  );
}

export type Verdict = "matches" | "close" | "wrong";

export interface Comparison {
  verdict: Verdict | "unreadable";
  /** Largest absolute difference from the target. */
  diff: number;
  values: number[];
}

/** Read "0.04", "-1, 2", "(0, -1, 2)", "1e-13" into numbers. */
export function parseNumbers(text: string): number[] {
  const found = text.replace(/[−–]/g, "-").match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) ?? [];
  return found.map(Number).filter((n) => Number.isFinite(n));
}

/**
 * Compare typed numbers with the target. "matches" is within the tolerance;
 * "close" is within ten tolerances or 5% of the target; anything else is wrong.
 */
export function compareNumbers(text: string, expect: Expect): Comparison {
  const target = Array.isArray(expect.value) ? expect.value : [expect.value];
  const values = parseNumbers(text);
  if (values.length !== target.length) return { verdict: "unreadable", diff: NaN, values };
  const diffs = target.map((t, i) => Math.abs(values[i] - t));
  const diff = Math.max(...diffs);
  const tiny = 1e-12;
  if (diff <= expect.tol + tiny) return { verdict: "matches", diff, values };
  const close = target.every(
    (t, i) => diffs[i] <= 10 * expect.tol + tiny || diffs[i] <= 0.05 * Math.abs(t),
  );
  return { verdict: close ? "close" : "wrong", diff, values };
}

/** Plain words for a comparison: "matches", "close: off by 0.002", "wrong: off by 0.3". */
export function describeComparison(c: Comparison, expect: Expect): string {
  if (c.verdict === "unreadable") {
    const n = Array.isArray(expect.value) ? expect.value.length : 1;
    return `I need ${n} number${n === 1 ? "" : "s"}${n > 1 ? ", separated by commas" : ""}.`;
  }
  if (c.verdict === "matches") return "Matches.";
  return `${c.verdict === "close" ? "Close" : "Wrong"}: off by ${fmt(c.diff)} (tolerance ${fmt(expect.tol)}).`;
}

export function fmt(n: number): string {
  if (n === 0) return "0";
  const a = Math.abs(n);
  return a < 1e-3 || a >= 1e5 ? n.toExponential(2) : String(Number(n.toPrecision(4)));
}

/** Read pytest's summary: how many passed and failed. */
export function readPytest(text: string): { passed: number; failed: number } | null {
  const passed = text.match(/(\d+)\s+passed/);
  const failed = text.match(/(\d+)\s+(?:failed|errors?)/);
  if (!passed && !failed) return null;
  return { passed: passed ? Number(passed[1]) : 0, failed: failed ? Number(failed[1]) : 0 };
}

export function checkPytest(text: string, atLeast: number): { ok: boolean; message: string } {
  const r = readPytest(text);
  if (!r) return { ok: false, message: "Paste the last line pytest printed, like “3 passed”." };
  if (r.failed > 0) return { ok: false, message: `${r.failed} failed. Find the first red line.` };
  if (r.passed < atLeast)
    return { ok: false, message: `${r.passed} passed; this step needs at least ${atLeast}.` };
  return { ok: true, message: `${r.passed} passed, none failed.` };
}

/** Test first: the new test must fail before the code exists. */
export function checkRed(text: string): { ok: boolean; message: string } {
  const r = readPytest(text);
  if (!r) return { ok: false, message: "Paste pytest's last line, like “1 failed, 2 passed”." };
  if (r.failed === 0)
    return {
      ok: false,
      message: "Nothing failed. A new test should fail before its code exists: check it runs.",
    };
  return { ok: true, message: `${r.failed} failed: red first, as it should be.` };
}

/** The debug ladder, asked in order when a number is wrong. */
export const DEBUG_LADDER = [
  "What did you expect?",
  "What did you get?",
  "What is the smallest input where it fails?",
  "Print the values in between. Which is the first wrong one?",
  "Check signs, units, array shapes, off-by-one, and integer versus float.",
];

/* ------------------------------------------------------------ warm-up review */

/** Days until a missed question comes back: 1, then 3, then 7. */
export const REVIEW_DAYS = [1, 3, 7];
const DAY = 24 * 3600 * 1000;

export interface WarmItem {
  /** "task:<lesson>:<task>" or "primer:<project>:<stage>". */
  key: string;
  wrong: number;
  /** Index into REVIEW_DAYS for the next correct answer. */
  level: number;
  /** When it should be asked again; null when not scheduled. */
  due: number | null;
  lastAsked: number;
}

/** Update a question's schedule after an answer. */
export function scheduleAfter(
  item: WarmItem | undefined,
  key: string,
  correct: boolean,
  now: number,
): WarmItem {
  const base: WarmItem = item ?? { key, wrong: 0, level: 0, due: null, lastAsked: 0 };
  if (!correct) return { ...base, wrong: base.wrong + 1, level: 0, due: now + DAY, lastAsked: now };
  if (base.due === null) return { ...base, lastAsked: now };
  const level = base.level + 1;
  return {
    ...base,
    level,
    due: level < REVIEW_DAYS.length ? now + REVIEW_DAYS[level] * DAY : null,
    lastAsked: now,
  };
}

/**
 * Pick one warm-up question: a due one (most often missed first), else the
 * least recently asked of those available. Null when nothing has been learned yet.
 */
export function pickWarmUp(
  available: readonly string[],
  items: Readonly<Record<string, WarmItem>>,
  now: number,
): string | null {
  if (available.length === 0) return null;
  const due = available
    .filter((k) => items[k]?.due != null && items[k].due! <= now)
    .sort((a, b) => items[b].wrong - items[a].wrong);
  if (due.length) return due[0];
  return [...available].sort((a, b) => (items[a]?.lastAsked ?? 0) - (items[b]?.lastAsked ?? 0))[0];
}

/** Questions missed twice or more: they go in the ledger. */
export function wrongTwice(items: Readonly<Record<string, WarmItem>>): string[] {
  return Object.values(items)
    .filter((i) => i.wrong >= 2)
    .map((i) => i.key);
}

/* ------------------------------------------------------------ recap and ledger */

export interface LedgerInput {
  where: string;
  verified: string[];
  reported: string[];
  openQuestion: string;
  wrongTwice: string[];
  next: string;
}

/** The ledger block, in the coach prompt's exact format. */
export function ledgerText(l: LedgerInput): string {
  const list = (xs: string[]) => (xs.length ? xs.join("; ") : "none");
  return [
    "LEDGER",
    `Project/stage: ${l.where}`,
    `Verified (I pasted output): ${list(l.verified)}`,
    `Reported only: ${list(l.reported)}`,
    `Open questions: ${l.openQuestion.trim() || "none"}`,
    `Wrong twice (review next time): ${list(l.wrongTwice)}`,
    `Next step: ${l.next}`,
  ].join("\n");
}
