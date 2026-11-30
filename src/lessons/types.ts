/**
 * Lesson format. A lesson is a list of short beats; each beat is ONE spoken
 * sentence plus what the screen should show while it is spoken.
 *
 * The scene is a pure function of (beat, progress within beat), so pausing,
 * replaying or skipping always shows the right picture. Each lesson names its
 * scene (src/scenes/registry.tsx); layers and values are that scene's own.
 */

export interface SceneState {
  /** Layers of the lesson's scene to draw. */
  show: string[];
  /** One layer to draw in the "being explained" colour. */
  focus?: string;
  /** Fixed values for this beat, e.g. { r: 5 }. */
  set?: Record<string, number>;
  /** A value that moves from `from` to `to` while the sentence is spoken. */
  anim?: { name: string; from: number; to: number };
  /** Ray scene shorthand: the photon angle φ moves from `from` to `to`. */
  photon?: { from: number; to: number };
}

export interface EquationState {
  /** KaTeX source; terms wrapped as \htmlClass{term-ID}{...} can be highlighted. */
  tex: string;
  highlight: string[];
}

export interface Beat {
  id: string;
  /** Section name for navigation (several beats share one). */
  section: string;
  /** On-screen caption, also the default spoken text. */
  text: string;
  /** Spoken version, when it should differ from the caption. */
  speech?: string;
  scene: SceneState;
  equation?: EquationState;
}

export interface ChoiceTask {
  kind: "choice";
  id: string;
  prompt: string;
  options: { id: string; text: string }[];
  correct: string;
  /** Hints, from gentle to direct. Never the answer itself until the last. */
  hints: string[];
  /** Spoken feedback for each wrong option: explains the mistake. */
  why: Record<string, string>;
  explain: string;
}

export interface NumberTask {
  kind: "number";
  id: string;
  prompt: string;
  unit: string;
  /** Name of a live computation in src/lessons/checks.ts; never a stored answer. */
  check: string;
  /** Read the answer as an angle ("pi/2", "180°") or a plain number. */
  parse?: "angle" | "number";
  tolerance: number;
  hints: string[];
  /** Spoken when the answer is below / above the correct value. */
  tooLow: string;
  tooHigh: string;
  explain: string;
}

export type Task = ChoiceTask | NumberTask;

export interface Explore {
  prompt: string;
  /** The scene value the slider changes. */
  param: string;
  label: string;
  min: number;
  max: number;
  step: number;
  start: number;
  /** Layers shown while exploring. */
  show: string[];
  /** Other fixed values while exploring. */
  set?: Record<string, number>;
}

export interface Lesson {
  id: string;
  projectId: string;
  title: string;
  /** Which spec stage this lesson prepares. */
  prepares: string;
  minutes: number;
  /** Scene id from src/scenes/registry.tsx. */
  scene: string;
  /** Scene values before any beat changes them. */
  sceneDefaults?: Record<string, number>;
  /** Is the demonstration a checked numerical result or only an illustration? */
  demoKind: "validated" | "illustrative";
  demoNote: string;
  beats: Beat[];
  explore: Explore;
  tasks: Task[];
  recap: string;
}

/** Scene values for one moment: defaults, then the beat's fixed values, then its animation. */
export function sceneValues(lesson: Lesson, beat: Beat, progress: number): Record<string, number> {
  const vals: Record<string, number> = { ...lesson.sceneDefaults, ...beat.scene.set };
  const a = beat.scene.anim ?? (beat.scene.photon && { name: "phi", ...beat.scene.photon });
  if (a) vals[a.name] = a.from + (a.to - a.from) * progress;
  return vals;
}
