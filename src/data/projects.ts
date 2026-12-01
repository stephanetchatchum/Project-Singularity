/**
 * Catalogue of the eight academy projects.
 *
 * Source of truth for technical content is the original specification file in
 * docs/specs/. This file holds only metadata needed by the interface: titles,
 * stage counts, technologies and the initial status Stephane reported.
 * Stage-level content is added in M2, copied verbatim from the specs.
 */

export type ProjectStatus = "completed" | "in-progress" | "planned";

export interface ProjectMeta {
  id: string;
  /** Project number in the academy: 1 = easiest, 8 = hardest (renumbered 2026-12-01). */
  number: number;
  /** Number used before 2026-12-01, and inside the original spec documents. */
  previousNumber: number;
  title: string;
  /** Two-word label for compact views. */
  shortName: string;
  /** One-line goal, taken from the GOAL section of the spec. */
  goal: string;
  /** Original spec file(s) in docs/specs/. */
  specFiles: string[];
  stageCount: number;
  /** The spec's own word for a step: "stage" or "phase". */
  stageUnit: "stage" | "phase";
  technologies: string[];
  /** Everything starts at "planned": Stephane reset all progress on 2026-11-24. */
  initialStatus: ProjectStatus;
  /** Free-text progress note as reported by Stephane (not verified). */
  initialNote?: string;
  /** Position in the learning path, easiest first (Stephane asked for this on 2026-11-30). */
  level: number;
  /** One line: why the project sits at this level. */
  levelWhy: string;
}

export const PROJECTS: readonly ProjectMeta[] = [
  {
    id: "p1-slingshot",
    level: 1,
    levelWhy: "Python and RK4 you already know; Newton's gravity.",
    shortName: "Slingshot",
    number: 1,
    previousNumber: 1,
    title: "3D Gravitational Slingshot",
    goal: "Aim a probe past a moving planet and steal its speed to reach a target.",
    specFiles: ["P1_3D_Slingshot_Game.docx"],
    stageCount: 12,
    stageUnit: "stage",
    technologies: ["Python", "NumPy", "RK4", "Ursina"],
    initialStatus: "planned",
  },
  {
    id: "p2-black-hole",
    level: 4,
    levelWhy: "One equation and your RK4, but a harder idea: bent light.",
    shortName: "Black hole",
    number: 4,
    previousNumber: 2,
    title: "Black Hole Ray Tracer",
    goal: "Follow light backwards from every pixel and bend it with RK4 to see a black hole.",
    specFiles: ["P2_BlackHole_RayTracer.md", "P2_Black_Hole_Ray_Tracer.docx"],
    stageCount: 12,
    stageUnit: "stage",
    technologies: ["Python", "NumPy", "Matplotlib", "RK4", "pytest", "ffmpeg"],
    initialStatus: "planned",
  },
  {
    id: "p3-rocket-orbit",
    level: 5,
    levelWhy: "Many physics pieces at once. The P3 spec reuses your RK4 from P2.",
    shortName: "Orbit launch",
    number: 5,
    previousNumber: 3,
    title: "Rocket Launch to Orbit",
    goal: "Fly a rocket from the ground into a stable circular orbit 200 km up.",
    specFiles: ["P3_Rocket_Launch_To_Orbit.md"],
    stageCount: 13,
    stageUnit: "stage",
    technologies: ["Python", "NumPy", "Matplotlib", "RK4", "pytest", "ffmpeg"],
    initialStatus: "planned",
  },
  {
    id: "p4-ai-pilot",
    level: 6,
    levelWhy: "Control theory, then reinforcement learning.",
    shortName: "AI pilot",
    number: 6,
    previousNumber: 4,
    title: "AI Pilot: Rocket Landing",
    goal: "Land a rocket softly, first with a hand-written pilot, then with a learning agent.",
    specFiles: ["P4_AI_Pilot_Rocket_Landing.md"],
    stageCount: 14,
    stageUnit: "stage",
    technologies: ["Python", "RK4", "Gymnasium", "Stable-Baselines3", "PPO"],
    initialStatus: "planned",
  },
  {
    id: "p5-em-field",
    level: 3,
    levelWhy: "Simple physics (Coulomb's law), but a new language: JavaScript and Three.js.",
    shortName: "EM field",
    number: 3,
    previousNumber: 5,
    title: "3D Electromagnetic Field Visualizer",
    goal: "Place charges in 3D and watch the electric field change, in a full-stack web app.",
    specFiles: ["P5_EM_Field_Visualizer_Build_Guide.pdf"],
    stageCount: 10,
    stageUnit: "phase",
    technologies: ["JavaScript", "Three.js", "Node.js", "Express", "SQLite", "JWT"],
    initialStatus: "planned",
  },
  {
    id: "p6-fluid-cpp",
    level: 8,
    levelWhy: "A new language (C++), Navier–Stokes, memory and parallel computing.",
    shortName: "Fluid C++",
    number: 8,
    previousNumber: 6,
    title: "3D Fluid Simulator in C++",
    goal: "Make smoke swirl and rise in 3D around obstacles, and render it as a video.",
    specFiles: ["P6_3D_Fluid_Simulator_CPP.md"],
    stageCount: 15,
    stageUnit: "stage",
    technologies: ["Python", "NumPy", "C++17", "CMake", "OpenMP", "ParaView"],
    initialStatus: "planned",
  },
  {
    id: "p7-julia-pde",
    level: 7,
    levelWhy: "A new language (Julia), partial differential equations, then neural networks.",
    shortName: "Heat & wave",
    number: 7,
    previousNumber: 7,
    title: "Heat and Wave Solver + Neural Surrogate",
    goal: "Solve heat and wave equations in Julia, then train a network that predicts them instantly.",
    specFiles: ["P7_Julia_PDE_Neural_Surrogate.md"],
    stageCount: 15,
    stageUnit: "stage",
    technologies: ["Julia", "Plots.jl", "BenchmarkTools", "PyTorch"],
    initialStatus: "planned",
  },
  {
    id: "p8-earth-obs",
    level: 2,
    levelWhy: "Light maths (one ratio, NDVI), but new tools: STAC, xarray, Docker.",
    shortName: "Earth obs.",
    number: 2,
    previousNumber: 8,
    title: "Earth Observation Pipeline",
    goal: "Measure vegetation health over Rwanda from real Sentinel-2 images, over time.",
    specFiles: ["P8_Earth_Observation_Pipeline__source_labelled_Project5.md"],
    stageCount: 14,
    stageUnit: "stage",
    technologies: ["Python", "STAC", "xarray", "rasterio", "Zarr", "Docker"],
    initialStatus: "planned",
  },
];

/** Projects in learning order: easiest first. */
export const PROJECTS_BY_LEVEL: readonly ProjectMeta[] = [...PROJECTS].sort(
  (a, b) => a.level - b.level,
);
