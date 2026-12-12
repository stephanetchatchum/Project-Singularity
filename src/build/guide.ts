/**
 * Build guides: every project as small steps, in the order the coach rules ask
 * for: paper first, then the test, then the function.
 *
 * A hand-written guide (src/content/build/<project>.json) is used where one
 * exists. Every other stage gets three steps built from its spec (paper, test,
 * build). Every stage ends with the same two steps: check and commit.
 */
import { SPECS, type SpecStage } from "../specs/specs";
import { PROJECTS, type ProjectMeta } from "../data/projects";
import p1 from "../content/build/p1-slingshot.json";
import computer from "../content/build/computer.json";
import p2 from "../content/build/p8-earth-obs.json";
import p3 from "../content/build/p5-em-field.json";
import p4 from "../content/build/p2-black-hole.json";
import p5 from "../content/build/p3-rocket-orbit.json";
import p6 from "../content/build/p4-ai-pilot.json";
import p7 from "../content/build/p7-julia-pde.json";
import p8 from "../content/build/p6-fluid-cpp.json";

/** A number (or a few numbers) a step expects him to type. */
export interface Expect {
  /** What to type, e.g. "Size of the pull". */
  label: string;
  value: number | number[];
  /** Matches when every number is within this of the target. */
  tol: number;
}

export interface BuildStep {
  /** Unique inside its stage. */
  id: string;
  kind: "do" | "check" | "commit";
  title: string;
  /** One instruction. */
  task: string;
  /** What he should see when it worked. */
  see?: string;
  /** Hide `see` until he has typed his own number: it is a paper answer. */
  reveal?: boolean;
  /** Terminal commands for Windows (Git Bash), one per line, each copyable. */
  commands?: string[];
  /** Mac/Linux versions, when they differ. */
  unix?: string[];
  /** Mac/Linux version of the task text, when it differs. */
  unixTask?: string;
  /** A short list shown under the task (e.g. rules). */
  list?: string[];
  /** The hint ladder: pointing question, concept, structure, at most 3 lines of code. */
  rungs?: string[];
  /** Fixes for common problems (set-up steps), shown when he asks. */
  tips?: string[];
  /** A number he types; the app says matches, close or wrong, and by how much. */
  expect?: Expect;
  /** pytest must show at least this many passed and none failed. */
  pytest?: number;
  /** A test-first step: pytest must show at least one failure (red before green). */
  red?: boolean;
  /** One line on why it matters, only when it helps. */
  why?: string;
  minutes: number;
  /** True when the step text was hand-written and has a recorded clip. */
  recorded?: boolean;
}

/** A 20-second primer for a prerequisite: what it is, one example, one question. */
export interface Primer {
  idea: string;
  example: string;
  question: { prompt: string; options: string[]; correct: number; why: string };
}

/** One dial, a prediction before running, then a comparison. */
export interface Experiment {
  /** What to change. */
  dial: string;
  /** How to run it (often in his previous stage's code, or a tiny script). */
  setup: string;
  commands?: string[];
  /** The prediction question. */
  predict: string;
  /** Number answer, checked like a step's expect. */
  answer: Expect;
  /** Shown after he compares: what the result means. */
  meaning: string;
  /** Up to three more things to try. */
  tries?: string[];
}

export interface BuildStage {
  /** "pc" is the computer, "0" the project set-up; the rest match the spec's stage ids. */
  id: string;
  title: string;
  steps: BuildStep[];
  primer?: Primer;
  experiment?: Experiment;
}

type AuthoredStep = Omit<BuildStep, "kind" | "minutes" | "recorded"> & { minutes?: number };

interface AuthoredStage {
  primer?: Primer;
  experiment?: Experiment;
  /** Replaces the stage's steps. Leave empty to keep the spec's own sub-steps. */
  steps: AuthoredStep[];
  /** Steps that go before the spec's own sub-steps (e.g. a paper check). */
  before?: AuthoredStep[];
}

interface AuthoredGuide {
  projectId: string;
  /** Empty: use the generic project set-up. */
  setup: AuthoredStep[];
  stages: Record<string, AuthoredStage>;
}

const AUTHORED: Record<string, AuthoredGuide> = {
  [p1.projectId]: p1 as unknown as AuthoredGuide,
  [p2.projectId]: p2 as unknown as AuthoredGuide,
  [p3.projectId]: p3 as unknown as AuthoredGuide,
  [p4.projectId]: p4 as unknown as AuthoredGuide,
  [p5.projectId]: p5 as unknown as AuthoredGuide,
  [p6.projectId]: p6 as unknown as AuthoredGuide,
  [p7.projectId]: p7 as unknown as AuthoredGuide,
  [p8.projectId]: p8 as unknown as AuthoredGuide,
};

/** Rung names, in order. */
export const RUNG_NAMES = [
  "A pointing question",
  "The concept",
  "The structure",
  "Up to 3 lines of code",
];

const doStep = (s: Omit<BuildStep, "kind" | "minutes"> & { minutes?: number }): BuildStep => ({
  minutes: 5,
  ...s,
  kind: "do",
});

/** A short folder name for the project, e.g. "slingshot". */
export function repoName(meta: ProjectMeta): string {
  return meta.shortName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

const NEW_LANGUAGE: Record<string, { name: string; list: string[]; hello: AuthoredStep }> = {
  julia: {
    name: "Julia",
    list: [
      "Indexing starts at 1, not 0. a[1] is the first element; a[end] is the last.",
      "It compiles each function the first time it runs, so the first call is slow and later calls are fast.",
      "Types are optional but real: 1 is an Int, 1.0 is a Float64. Mixing them can change the result type.",
      "Arrays are passed by reference. A function ending in ! (like sort!) changes its argument.",
      "Loops are fast. Unlike NumPy, you do not need to vectorise to get speed.",
    ],
    hello: {
      id: "hello-array",
      title: "Hello, array (Julia)",
      task: "In hello.jl make an array of the numbers 1 to 5, square each one with a loop, and print the sum. Run it.",
      commands: ["julia hello.jl"],
      expect: { label: "The sum it printed", value: 55, tol: 0 },
      rungs: [
        "In Python you would write range(1, 6). What is the Julia version, and does it include 5?",
        "1:5 includes both ends. A for loop is for x in a ... end.",
        "Start total = 0. Loop over 1:5, add x^2 to total. Print total.",
        "total = 0\nfor x in 1:5\n    global total += x^2",
      ],
      minutes: 8,
    },
  },
  "c++": {
    name: "C++",
    list: [
      "Every variable has a fixed type you write down: int, double, std::vector<double>.",
      "You compile first (cmake, then build), then run the program. Errors come at compile time.",
      "Indexing starts at 0, like Python. Reading past the end is not an error; it is undefined behaviour.",
      "Arguments are copied unless you pass a reference (const std::vector<double>& v).",
      "Memory for std::vector is managed for you. Avoid new and delete.",
    ],
    hello: {
      id: "hello-array",
      title: "Hello, array (C++)",
      task: "In hello.cpp make a std::vector<int> with 1 to 5, add up their squares in a loop, and print the sum. Compile and run.",
      commands: ["g++ -std=c++17 -O2 hello.cpp -o hello", "./hello"],
      expect: { label: "The sum it printed", value: 55, tol: 0 },
      rungs: [
        "Python's list becomes which C++ type? Which header do you include for it?",
        "#include <vector> and <iostream>; std::cout << total prints.",
        "Make the vector, set total to 0, loop over it adding v*v, print total, return 0.",
        "std::vector<int> a{1, 2, 3, 4, 5};\nint total = 0;\nfor (int v : a) total += v * v;",
      ],
      minutes: 10,
    },
  },
};

function genericSetup(meta: ProjectMeta): BuildStep[] {
  const name = repoName(meta);
  const tech = meta.technologies.join(" ").toLowerCase();
  const steps: BuildStep[] = [
    doStep({
      id: "folder",
      title: "Make the project folder",
      task: "Paste these two lines into Git Bash.",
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
        see: "(.venv) at the start of the prompt. Every new terminal needs the activate line again.",
        minutes: 3,
      }),
      doStep({
        id: "smoke",
        title: "Prove pytest runs",
        task: "Install the tools, then write one test whose only line is assert 1 + 1 == 2, and run pytest.",
        commands: ["pip install numpy pytest", "pip freeze > requirements.txt", "pytest"],
        pytest: 1,
        see: "1 passed.",
        minutes: 4,
      }),
    );
  }
  for (const [key, lang] of Object.entries(NEW_LANGUAGE)) {
    if (!tech.includes(key)) continue;
    const slug = key.replace(/\W/g, "");
    steps.push(
      doStep({
        id: `${slug}-vs-python`,
        title: `${lang.name} next to Python`,
        task: "Five differences that cause most early bugs. Read them once; the hints point back here.",
        list: lang.list,
        minutes: 3,
      }),
      doStep({ ...lang.hello, id: `${slug}-${lang.hello.id}` }),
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

const GENERIC_RUNGS = [
  "Which single number in the Done-when line will prove this stage works?",
  "Write that number down, then the smallest input that should produce it.",
  "Test first with that input and number. Then write only enough code to make it pass. Then the next number.",
];

/** Spec sub-steps (Goal / You'll see / Just enough / Your task) become build steps. */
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
        rungs: GENERIC_RUNGS,
        minutes: 10,
      }),
    );
}

/** Paper, test, build: the coach order, for a stage with no hand-written guide yet. */
function genericWork(stage: SpecStage): BuildStep[] {
  return [
    doStep({
      id: "paper",
      title: "Paper first",
      task: "Write down, on paper, the number or picture this stage must produce. If the spec has a hand-check for it, work it by hand now.",
      see: stage.doneWhen ? `The target, from the spec: ${stage.doneWhen}` : undefined,
      minutes: 5,
    }),
    doStep({
      id: "test",
      title: "Test first",
      task: "Write a test (or a printed check) that compares your code's result with that number. Run it and watch it fail.",
      commands: ["pytest"],
      red: true,
      see: "1 failed, because the code does not exist yet. That is correct.",
      rungs: GENERIC_RUNGS,
      minutes: 8,
    }),
    doStep({
      id: "build",
      title: stage.title,
      task: stage.body,
      see: "The test from the last step passes.",
      rungs: GENERIC_RUNGS,
      minutes: 10,
    }),
  ];
}

function closing(meta: ProjectMeta, stage: SpecStage): BuildStep[] {
  const unit = meta.stageUnit === "phase" ? "Phase" : "Stage";
  return [
    {
      id: "check",
      kind: "check",
      title: "Check it",
      task: stage.doneWhen
        ? `Show it is done: ${stage.doneWhen}`
        : "Show it is done with the evidence below.",
      minutes: 5,
    },
    {
      id: "commit",
      kind: "commit",
      title: "Commit",
      task: "Run the tests one last time, then save this stage in Git and push it.",
      commands: [
        "pytest",
        "git add .",
        `git commit -m "${unit} ${stage.id}: ${stage.title}"`,
        "git push",
      ],
      see: "(.venv) on the prompt, tests green, and the push ends with main -> main.",
      minutes: 2,
    },
  ];
}

/** Stage id of the one-time computer set-up, shared by every project. */
export const COMPUTER_STAGE = "pc";

/** The once-only computer set-up: the same steps at the start of every project. */
export function computerSteps(): BuildStep[] {
  return (computer.setup as AuthoredStep[]).map((s) => doStep({ ...s, recorded: true }));
}

/** The whole guide for a project: computer, project set-up, then every spec stage. */
export function buildGuide(projectId: string): BuildStage[] {
  const meta = PROJECTS.find((p) => p.id === projectId);
  const spec = SPECS[projectId];
  if (!meta || !spec) return [];
  const authored = AUTHORED[projectId];
  const setup = authored?.setup.length
    ? authored.setup.map((s) => doStep({ ...s, recorded: true }))
    : genericSetup(meta);
  const stages: BuildStage[] = [
    { id: COMPUTER_STAGE, title: "Set up your computer", steps: computerSteps() },
    { id: "0", title: "Set up the project", steps: setup },
  ];
  for (const stage of spec.stages) {
    const written = authored?.stages[stage.id];
    const before = (written?.before ?? []).map((s) => doStep({ ...s, recorded: true }));
    const main = written?.steps.length
      ? written.steps.map((s) => doStep({ ...s, recorded: true }))
      : stage.steps?.length
        ? fromSpecSteps(stage)
        : [];
    const work = main.length ? [...before, ...main] : before;
    stages.push({
      id: stage.id,
      title: stage.title,
      steps: [...(work.length ? work : genericWork(stage)), ...closing(meta, stage)],
      primer: written?.primer,
      experiment: written?.experiment,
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

export type Os = "win" | "unix";

/** Commands for the chosen system. */
export function commandsFor(step: BuildStep, os: Os): string[] {
  return (os === "unix" && step.unix) || step.commands || [];
}

/** Task text for the chosen system. */
export function taskFor(step: BuildStep, os: Os): string {
  return (os === "unix" && step.unixTask) || step.task;
}

/** Spoken text for a step: title, task, list, and what he should see (never a hidden answer). */
export function stepSpeech(step: BuildStep, os: Os = "win"): string {
  const see = step.see && !step.reveal ? `You should see: ${step.see}` : "";
  return [step.title + ".", taskFor(step, os), ...(step.list ?? []), see].filter(Boolean).join(" ");
}
