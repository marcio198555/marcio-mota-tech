// 4.0: the land in real 3D of a stage (one at a time: the next egg in the same land finds it there).
// 5.0: besides the meadow the landscapes of the races (egg-land.ts): 'snow:0' is the first place for an egg in the snow.

import { EggLand, eggLand } from './egg-land';
import type { EggScene } from './egg-land';
import { entered, left } from './kept';
import { Land3D } from './land3d';
import type { ToyStage } from './toy3d';

let kept: { stage: ToyStage; id: string; land: Land3D | EggLand } | null = null;
/** The one that is being loaded: whoever asks for the same waits with the first; a newer wish makes it superfluous. */
let coming: { id: string; stage: ToyStage; land: Promise<EggLand | null> } | null = null;

/** The land `id`, loaded on this stage. Null: it cannot be shown here (the painted landscape stays). */
export async function land3Of(stage: ToyStage, id: string): Promise<EggScene | null> {
  entered('egg');
  const [name, n = '0'] = id.split(':');
  if (kept && kept.stage === stage && kept.id === id && kept.land.ready) return kept.land;
  if (name !== 'meadow') {
    if (!coming || coming.id !== id || coming.stage !== stage) {
      drop();
      const mine: typeof coming = { id, stage, land: Promise.resolve(null) };
      coming = mine;
      mine.land = eggLand(stage, name, Number(n)).then(
        (land) => {
          if (coming !== mine) {
            land?.free();
            return null;
          }
          coming = null;
          if (land) kept = { stage, id, land };
          return land;
        },
        () => {
          if (coming === mine) coming = null;
          return null;
        },
      );
    }
    const land = await coming.land;
    if (land) return land;
  }
  if (!kept || kept.stage !== stage || !(kept.land instanceof Land3D)) {
    drop();
    kept = { stage, id, land: new Land3D(stage.gl) };
  }
  const land = kept.land as Land3D;
  return (await land.load('meadow')) ? land : null;
}

/** The page of the egg is closed: its land stays for a moment, for the next one (kept.ts). */
export function land3Left(): void {
  if (kept || coming) left('egg', () => {
    coming = null; // (what is still on its way is given back when it arrives)
    drop();
  });
}

/** Gives the last one back to the phone. */
function drop(): void {
  kept?.land.free();
  kept = null;
}
