import type { SceneDef } from "./types";
import { raySceneDef } from "./RaySceneDef";
import { gravityScene } from "./Gravity";
import { viewpointScene } from "./Viewpoint";
import { spectrumScene } from "./Spectrum";
import { fieldScene } from "./Field";
import { bendingScene } from "./Bending";
import { cannonScene } from "./Cannon";
import { dropScene } from "./Drop";
import { stencilScene } from "./Stencil";
import { divergenceScene } from "./Divergence";

/** Every lesson scene, by the id lessons use in their "scene" field. */
export const SCENES: Record<string, SceneDef> = {
  ray: raySceneDef,
  gravity: gravityScene,
  viewpoint: viewpointScene,
  spectrum: spectrumScene,
  field: fieldScene,
  bending: bendingScene,
  cannon: cannonScene,
  drop: dropScene,
  stencil: stencilScene,
  divergence: divergenceScene,
};
