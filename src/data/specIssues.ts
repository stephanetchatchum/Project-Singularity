/**
 * Open questions about the original specs. Mirrors docs/spec-issues.md.
 * The specs themselves are never modified here.
 */
export interface SpecIssue {
  id: string;
  projectId: string;
  location: string;
  summary: string;
  status: "open" | "approved" | "rejected";
  /** Stage ids affected (shown on those stages in the roadmap). */
  stages: string[];
  /** Spec section headings affected (prefix match). */
  sections: string[];
}

export const SPEC_ISSUES: readonly SpecIssue[] = [
  {
    id: "ISSUE-P1-01",
    projectId: "p1-slingshot",
    location: "P1 · Stage 1 Done when",
    summary:
      "With speed exactly 0.447 the orbit is slightly oval: the distance drifts by about 0.0095, not under 0.001. The exact circular speed √0.2 = 0.44721… keeps it at 5.",
    status: "approved",
    stages: ["1"],
    sections: [],
  },
  {
    id: "ISSUE-P5-01",
    projectId: "p3-rocket-orbit",
    location: "P5 · Hand-check 5",
    summary:
      "√2 × 7,788 is 11,014, not 11,186. The 11,186 comes from the surface orbit speed, 7,910 m/s.",
    status: "approved",
    stages: [],
    sections: ["HAND-CHECKS"],
  },
  {
    id: "ISSUE-P6-01",
    projectId: "p4-ai-pilot",
    location: "P6 · Key numbers, Hand-check 2, Stage 4",
    summary:
      "From a 1,000 m drop the burn must start at about 333 m, not 500 m. 500 m assumes the rocket is already at 140 m/s.",
    status: "approved",
    stages: ["4"],
    sections: ["KEY NUMBERS", "HAND-CHECKS", "FINISH CHECKLIST"],
  },
];
