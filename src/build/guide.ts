/**
 * Build guides: each project broken into single, short steps Stephane can do
 * with his hands. One step is shown at a time.
 *
 * Where a hand-written guide exists (src/content/build/<project>.json) its steps
 * are used. Every other stage gets steps built from its spec: the spec's own
 * sub-steps when it has them, otherwise "do the stage" with a small-start hint.
 * Every stage ends with the same two steps: check (the evidence form) and commit.
 */
import { SPECS, type SpecStage } from "../specs/specs";
import { PROJECTS, type ProjectMeta } from "../data/projects";
import p1 from "../content/build/p1-slingshot.json";
import computer from "../content/build/computer.json";

export interface BuildStep {
  /** Unique inside its stage. */
  id: string;
  kind: "do" | "check" | "commit";
  title: string;
  /** One instruction. */
  task: string;
  /** What he should see when it worked. */
  see?: string;
  /** Hide `see` until he asks: it is the answer to a paper exercise. */
  reveal?: boolean;
  /** Terminal commands for Windows (Git Bash), one per line, each copyable. */
  commands?: string[];
  /** Mac/Linux versions, when they differ. */
  unix?: string[];
  /** Mac/Linux version of the task text, when it differs. */
  unixTask?: string;
  /** A short list shown under the task (e.g. rules). */
  list?: string[];
  /** Increasing help. The last hint is never finished code. */
  hints?: string[];
  /** Background, kept short. */
  why?: string;
  minutes: number;
  /** True when the step text was hand-written and has a recorded clip. */
  recorded?: boolean;
}

export interface BuildStage {
  /** "0" is set-up; the rest match the spec's stage ids. */
  id: string;
  title: string;
  steps: BuildStep[];
}

type AuthoredStep = Omit<BuildStep, "kind" | "minutes" | "recorded"> & { minutes?: number };

interface AuthoredGuide {
  projectId: string;
  setup: AuthoredStep[];
  stages: Record<string, AuthoredStep[]>;
}

const AUTHORED: Record<string, AuthoredGuide> = {
  [p1.projectId]: p1 as unknown as AuthoredGuide,
};

const doStep = (s: Omit<BuildStep, "kind" | "minutes"> & { minutes?: number }): BuildStep => ({
  minutes: 5,
  ...s,
  kind: "do",
});

/** A short folder name for the project, e.g. "slingshot". */
export function repoName(meta: ProjectMeta): string {
  return meta.shortName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

function genericSetup(meta: ProjectMeta): BuildStep[] {
  const name = repoName(meta);
  const tech = meta.technologies.join(" ").toLowerCase();
  const steps: BuildStep[] = [
    doStep({
      id: "folder",
      title: "Make the project folder",
      task: "Open Git Bash and paste these two lines.",
      commands: [`mkdir -p ~/projects/${name}`, `cd ~/projects/${name}`],
      see: `The prompt ends with ~/projects/${name}.`,
      minutes: 2,
    }),
    doStep({
      id: "git",
      title: "Start Git",
      task: "Turn the folder into a Git repository.",
      commands: ["git init -b main"],
      see: "Initialized empty Git repository.",
      minutes: 1,
    }),
  ];
  if (tech.includes("python")) {
    steps.push(
      doStep({
        id: "venv",
        title: "Make a virtual environment",
        task: "Create it, switch it on, and tell Git to ignore it.",
        commands: [
          "python -m venv .venv",
          "source .venv/Scripts/activate",
          'printf ".venv/\\n__pycache__/\\n" > .gitignore',
        ],
        unix: [
          "python3 -m venv .venv",
          "source .venv/bin/activate",
          'printf ".venv/\\n__pycache__/\\n" > .gitignore',
        ],
        see: "(.venv) at the start of the prompt.",
        minutes: 3,
      }),
    );
  }
  if (tech.includes("julia")) {
    steps.push(
      doStep({
        id: "julia",
        title: "Make a Julia project",
        task: "Start Julia inside this folder with its own environment, then leave with exit().",
        commands: ["julia --project=."],
        see: "The julia> prompt. Typing ] shows (" + name + ") pkg>.",
        minutes: 3,
      }),
    );
  }
  if (tech.includes("c++")) {
    steps.push(
      doStep({
        id: "cmake",
        title: "Check your compiler",
        task: "Make sure CMake and a C++ compiler answer.",
        commands: ["cmake --version", "g++ --version"],
        see: "Two version numbers. If either is missing, install it before going on.",
        hints: ["On Windows, MSYS2 or Visual Studio Build Tools give you a compiler."],
        minutes: 3,
      }),
    );
  }
  steps.push(
    doStep({
      id: "readme",
      title: "First commit",
      task: "Make a README with one line saying what this project is, then commit.",
      commands: [
        `echo "# ${meta.title}" > README.md`,
        "git add .",
        'git commit -m "Start project"',
      ],
      see: "1 file changed (or more).",
      minutes: 2,
    }),
  );
  return steps;
}

function fromSpecSteps(stage: SpecStage): BuildStep[] {
  return (stage.steps ?? [])
    .filter((st) => st.fields["Your task"])
    .map((st) =>
      doStep({
        id: `s${st.id}`,
        title: st.title,
        task: st.fields["Your task"],
        see: st.fields["You'll see"],
        why: [st.fields["Goal"], st.fields["Just enough"]].filter(Boolean).join(" "),
        minutes: 10,
      }),
    );
}

function genericDo(stage: SpecStage): BuildStep {
  return doStep({
    id: "do",
    title: stage.title,
    task: stage.body,
    see: stage.doneWhen ?? undefined,
    hints: [
      "Start smaller than feels useful: write on paper the one number you expect first.",
      "Write the smallest test that would prove that number, run it, and watch it fail.",
      "Now write only enough code to make that test pass. Then pick the next number.",
    ],
    minutes: 15,
  });
}

function closing(meta: ProjectMeta, stage: SpecStage): BuildStep[] {
  const unit = meta.stageUnit === "phase" ? "Phase" : "Stage";
  const steps: BuildStep[] = [];
  steps.push({
    id: "check",
    kind: "check",
    title: "Check it",
    task: stage.doneWhen
      ? `Show it is done: ${stage.doneWhen}`
      : "Show it is done with the evidence below.",
    minutes: 5,
  });
  steps.push({
    id: "commit",
    kind: "commit",
    title: "Commit",
    task: "Save this stage in Git, then push it.",
    commands: ["git add .", `git commit -m "${unit} ${stage.id}: ${stage.title}"`, "git push"],
    see: "The push ends with main -> main.",
    minutes: 2,
  });
  return steps;
}

/** Stage id of the one-time computer set-up, shared by every project. */
export const COMPUTER_STAGE = "pc";

/** The once-only computer set-up: the same steps at the start of every project. */
export function computerSteps(): BuildStep[] {
  return (computer.setup as AuthoredStep[]).map((s) => doStep({ ...s, recorded: true }));
}

/** The whole guide for a project: set-up, then every spec stage in order. */
export function buildGuide(projectId: string): BuildStage[] {
  const meta = PROJECTS.find((p) => p.id === projectId);
  const spec = SPECS[projectId];
  if (!meta || !spec) return [];
  const authored = AUTHORED[projectId];
  const setup = authored
    ? authored.setup.map((s) => doStep({ ...s, recorded: true }))
    : genericSetup(meta);
  const stages: BuildStage[] = [
    { id: COMPUTER_STAGE, title: "Set up your computer", steps: computerSteps() },
    { id: "0", title: "Set up the project", steps: setup },
  ];
  for (const stage of spec.stages) {
    const written = authored?.stages[stage.id];
    const work = written
      ? written.map((s) => doStep({ ...s, recorded: true }))
      : stage.steps?.length
        ? fromSpecSteps(stage)
        : [];
    stages.push({
      id: stage.id,
      title: stage.title,
      steps: [...(work.length ? work : [genericDo(stage)]), ...closing(meta, stage)],
    });
  }
  return stages;
}

/** Key used to store a finished step: "<stage>.<step>". */
export const stepKey = (stageId: string, stepId: string) => `${stageId}.${stepId}`;

export interface Position {
  stageIndex: number;
  stepIndex: number;
}

/** Whether one step is finished. A verified stage counts all its work as done. */
export function isStepDone(
  stage: BuildStage,
  step: BuildStep,
  doneSteps: ReadonlySet<string>,
  doneStages: ReadonlySet<string>,
): boolean {
  if (step.kind === "check") return doneStages.has(stage.id);
  if (step.kind === "do" && doneStages.has(stage.id)) return true;
  return doneSteps.has(stepKey(stage.id, step.id));
}

/** The first step not yet done, or null when the whole project is built. */
export function nextPosition(
  guide: BuildStage[],
  doneSteps: ReadonlySet<string>,
  doneStages: ReadonlySet<string>,
): Position | null {
  for (let i = 0; i < guide.length; i++) {
    const stage = guide[i];
    const j = stage.steps.findIndex((st) => !isStepDone(stage, st, doneSteps, doneStages));
    if (j >= 0) return { stageIndex: i, stepIndex: j };
  }
  return null;
}

/** Commands for the chosen system. */
export function commandsFor(step: BuildStep, os: Os): string[] {
  return (os === "unix" && step.unix) || step.commands || [];
}

/** Task text for the chosen system. */
export function taskFor(step: BuildStep, os: Os): string {
  return (os === "unix" && step.unixTask) || step.task;
}

export type Os = "win" | "unix";

/** Spoken text for a step: title, task, and what he should see (never a hidden answer). */
export function stepSpeech(step: BuildStep, os: Os = "win"): string {
  const see = step.see && !step.reveal ? `You should see: ${step.see}` : "";
  return [step.title + ".", taskFor(step, os), ...(step.list ?? []), see].filter(Boolean).join(" ");
}
