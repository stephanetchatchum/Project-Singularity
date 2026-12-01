import { describe, expect, it } from "vitest";
import evidenceData from "../content/evidence/checks.json";
import { SPECS } from "../specs/specs";
import {
  checkTestOutput,
  checkValue,
  evaluate,
  parseNumber,
  requirementsFor,
  type Submission,
  type ValueCheck,
} from "./evidence";

const norm = (s: string) => s.replace(/\s+/g, " ");

/** All words of a spec: stages and every section. */
function specText(projectId: string) {
  const s = SPECS[projectId];
  const parts = [
    ...s.stages.flatMap((st) => [st.title, st.body, st.doneWhen ?? ""]),
    ...s.sections.flatMap((sec) =>
      sec.items.flatMap((i) => ("text" in i ? [i.text] : i.kind === "table" ? i.rows.flat() : [])),
    ),
  ];
  return norm(parts.join(" "));
}

describe("evidence checks come from the specs", () => {
  const all = Object.entries(evidenceData.checks as Record<string, ValueCheck[]>);

  it("refer only to real stages", () => {
    for (const [key] of all) {
      const [pid, sid] = key.split(":");
      expect(
        SPECS[pid]?.stages.some((s) => s.id === sid),
        key,
      ).toBe(true);
    }
  });

  it("quote the spec word for word", () => {
    for (const [key, checks] of all) {
      const [pid, sid] = key.split(":");
      const stage = SPECS[pid].stages.find((s) => s.id === sid)!;
      for (const c of checks) {
        const where =
          c.where === "handcheck"
            ? specText(pid)
            : c.where === "body"
              ? stage.body
              : stage.doneWhen!;
        expect(norm(where).includes(norm(c.quote)), `${key} ${c.id}: “${c.quote}”`).toBe(true);
      }
    }
  });

  it("take their target numbers from the quote", () => {
    const shown = (n: number) => [String(n), n.toLocaleString("en-US")];
    for (const [key, checks] of all) {
      for (const c of checks) {
        const nums = [c.target, c.min, c.max, c.gt, c.lt].filter(
          (n) => n !== undefined,
        ) as number[];
        for (const n of nums) {
          if (c.id === "phi" && n === 3.14159265) continue; // the spec writes π
          const ok =
            shown(n).some((s) => c.quote.includes(s)) ||
            c.quote.includes(String(n).replace("0.0001", "1e-4"));
          expect(ok, `${key} ${c.id}: ${n} not in “${c.quote}”`).toBe(true);
        }
      }
    }
  });

  it("explanation prompts belong to stages that ask for one", () => {
    for (const key of Object.keys(evidenceData.explain)) {
      const [pid, sid] = key.split(":");
      const done = SPECS[pid].stages.find((s) => s.id === sid)!.doneWhen!;
      expect(/sentence|explain|understand|see how/i.test(done), key).toBe(true);
    }
  });
});

describe("requirements", () => {
  it("P4 Stage 4 needs the shadow value, tests, a screenshot and the Done when", () => {
    const r = requirementsFor("p2-black-hole", "4");
    expect(r.attest).toEqual(["I find 5.196 within 0.01."]);
    expect(r.values.map((v) => v.id)).toEqual(["bcrit"]);
    expect(r.test.required).toBe(true);
    expect(r.screenshot.required).toBe(true);
  });

  it("P1 has no testing rule in its spec, so tests are optional there", () => {
    expect(requirementsFor("p1-slingshot", "1").test.required).toBe(false);
  });

  it("P3 phases are confirmed step by step from the guide's “You'll see”", () => {
    const r = requirementsFor("p5-em-field", "4");
    expect(r.attest).toHaveLength(7);
    expect(r.attest[1]).toContain("change arrowPosition from 2 to 1");
  });
});

describe("checking values", () => {
  const bcrit = requirementsFor("p2-black-hole", "4").values[0];
  it("accepts a shadow edge within 0.01 of 5.196 and refuses one outside", () => {
    expect(checkValue(bcrit, "5.199").ok).toBe(true);
    expect(checkValue(bcrit, "5.21").ok).toBe(false);
  });
  it("accepts 0.0414 for 'about 0.041' (the spec author's own run)", () => {
    const bend = requirementsFor("p2-black-hole", "2").values[0];
    expect(checkValue(bend, "0.0414").ok).toBe(true);
  });
  it("uses strict 'more than' for the 80% landing rate", () => {
    const rate = requirementsFor("p4-ai-pilot", "9").values[0];
    expect(checkValue(rate, "80").ok).toBe(false);
    expect(checkValue(rate, "81").ok).toBe(true);
  });
  it("reads scientific notation and thousands separators", () => {
    expect(parseNumber("1e-4")).toBe(0.0001);
    expect(parseNumber("5,000")).toBe(5000);
    expect(parseNumber("−0.21")).toBe(-0.21);
    expect(parseNumber("abc")).toBeNull();
  });
});

describe("test output", () => {
  it.each([
    ["===== 5 passed in 0.12s =====", true],
    ["== 1 failed, 4 passed in 0.3s ==", false],
    ["Test Summary: | Pass  Total\nheat 1D      |    3      3", true],
    ["Test Summary: | Pass  Fail  Total\nheat |  2  1  3", false],
    ["All tests passed (12 assertions in 3 test cases)", true],
    ["[doctest] Status: SUCCESS!", true],
    ["100% tests passed, 0 tests failed out of 4", true],
    ["hello world", false],
  ])("%s → %s", (out, ok) => {
    expect(checkTestOutput(out).ok).toBe(ok);
  });
});

describe("a PR link alone never ticks a stage", () => {
  it("fails with only a PR link", () => {
    const req = requirementsFor("p2-black-hole", "1");
    const sub: Submission = {
      attested: [false],
      values: {},
      testOutput: "",
      screenshots: [],
      explanation: "",
      prUrl: "https://github.com/stephanetchatchum/Project-Singularity/pull/9",
    };
    expect(evaluate(req, sub).ok).toBe(false);
  });

  it("passes with the real evidence", () => {
    const req = requirementsFor("p2-black-hole", "1");
    const sub: Submission = {
      attested: [true],
      values: { phi: "3.1416" },
      testOutput: "3 passed in 0.2s",
      screenshots: ["data:image/png;base64,AAAA"],
      explanation: "",
      prUrl: "",
    };
    expect(evaluate(req, sub)).toMatchObject({ ok: true, problems: [] });
  });
});
