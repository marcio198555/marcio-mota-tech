// 4.0: the land in real 3D of a stage (one at a time: the next box in the same land finds it there).

import { Land3D } from './land3d';
import type { ToyStage } from './toy3d';

let kept: { stage: ToyStage; land: Land3D } | null = null;

/** The land `id`, loaded on this stage. Null: it cannot be shown here (the painted landscape stays). */
export async function land3Of(stage: ToyStage, id: string): Promise<Land3D | null> {
  if (!kept || kept.stage !== stage) {
    kept?.land.free();
    kept = { stage, land: new Land3D(stage.gl) };
  }
  return (await kept.land.load(id)) ? kept.land : null;
}
