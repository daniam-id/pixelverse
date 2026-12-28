import { KINGDOM } from '@/game/world/kingdom/layout';
import { SANCTUARY } from '@/game/world/sanctuary/layout';

export type DistrictNearWhich = 'sanctuary' | 'kingdom';

export interface DistrictNearState {
  heroShot: string | null;
  district: string;
  x: number;
  z: number;
}

/** True when the traveler is in (or a hero shot frames) the district. */
export function districtNearInitial(which: DistrictNearWhich, rt: DistrictNearState): boolean {
  if (which === 'kingdom') return rt.heroShot === 'kingdom' || rt.district === 'kingdom' || rt.district === 'bridge';
  return rt.heroShot === 'sanctuary' || rt.district === 'sanctuary' || rt.district === 'stair';
}

/** Hysteresis for the lazy district modules: mount when close, unmount only once clearly far away. */
export function districtNear(which: DistrictNearWhich, rt: DistrictNearState, was: boolean): boolean {
  if (which === 'kingdom') {
    const inD = districtNearInitial('kingdom', rt);
    const away = rt.district === 'sanctuary' || rt.district === 'stair';
    const d = Math.hypot(rt.x - KINGDOM.x, rt.z - KINGDOM.z);
    return inD || (!away && d < (was ? 46 : 34));
  }
  const inD = districtNearInitial('sanctuary', rt);
  const away = rt.district === 'kingdom' || rt.district === 'bridge';
  const d = Math.hypot(rt.x - SANCTUARY.x, rt.z - SANCTUARY.z);
  return inD || (!away && d < (was ? 36 : 30));
}
