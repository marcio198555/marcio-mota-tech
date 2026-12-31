// 4.0: the land in real 3D of a stage (one at a time: the next box in the same land finds it there).
// 5.0: besides the meadow the landscapes of the races (egg-land.ts): 'snow:0' is the first place for an egg in the snow.

import { EggLand, eggLand } from './egg-land';
import type { EggScene } from './egg-land';
import { Land3D } from './land3d';
import type { ToyStage } from './toy3d';

let kept: { stage: ToyStage; id: string; land: Land3D | EggLand } | null = null;

/** The land `id`, loaded on this stage. Null: it cannot be shown here (the painted landscape stays). */
export async function land3Of(stage: ToyStage, id: string): Promise<EggScene | null> {
  const [name, n = '0'] = id.split(':');
  if (kept && kept.stage === stage && kept.id === id && kept.land.ready) return kept.land;
  if (kept && !(kept.land instanceof Land3D && kept.stage === stage && name === 'meadow')) {
    kept.land.free();
    kept = null;
  }
  if (name === 'meadow') {
    kept ??= { stage, id, land: new Land3D(stage.gl) };
    return (await (kept.land as Land3D).load(id)) ? kept.land : null;
  }
  const land = await eggLand(stage, name, Number(n)).catch(() => null);
  if (land) kept = { stage, id, land };
  return land;
}
