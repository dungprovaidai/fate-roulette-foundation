import React, { type ReactNode } from 'react';
import { add, clamp, f2, norm, type V3 } from '../core/math';
import type { DrawCtx, Layer, WeaponInfo } from '../core/types';

/**
 * Places a weapon either in the right hand (grip origin = right palm, +x along weapon axis)
 * or at its holster socket. Weapon art is authored in local space: origin = grip, +x = business end.
 */
export function weaponLayer(c: DrawCtx, info: WeaponInfo, which: 'primary' | 'secondary', art: (c: DrawCtx, inHand: boolean) => ReactNode): Layer {
  const { rig } = c;
  const inHand = c.equip === which;
  let origin, dirV: V3, z: number;
  if (inHand) {
    origin = rig.j.palmR; dirV = rig.wdir; z = (rig.j.shoulderR.d + rig.j.wristR.d) / 2 + 2.5;
  } else {
    const h = info.holster;
    const base = h.joint === 'chest' ? rig.j.chest.p : rig.j.pelvis.p;
    const fr = h.joint === 'chest' ? rig.fr.chest : rig.fr.pelvis;
    origin = rig.proj(add(base, fr(h.offset)));
    dirV = fr(norm([Math.sin(h.yaw) * Math.cos(h.pitch), Math.sin(h.pitch), Math.cos(h.yaw) * Math.cos(h.pitch)]));
    z = origin.d + (h.z ?? (h.offset[2] < 0 ? -3 : 3));
  }
  const pv = rig.proj(dirV);
  const ang = (Math.atan2(pv.y, pv.x) * 180) / Math.PI;
  const L = Math.hypot(pv.x, pv.y);
  const sx = clamp(L, 0.16, 1);
  const flipY = pv.x < 0 ? -1 : 1;
  const tx = origin.x + pv.x * info.len, ty = origin.y + pv.y * info.len;
  const inV = (x: number, y: number) => !c.cull || (x > c.cull[0] - 10 && x < c.cull[2] + 10 && y > c.cull[1] - 10 && y < c.cull[3] + 10);
  if (!inV(origin.x, origin.y) && !inV(tx, ty)) return { z, key: `w-${which}`, node: null };
  return {
    z, key: `w-${which}`,
    node: <g transform={`translate(${f2(origin.x)} ${f2(origin.y)}) rotate(${f2(ang)}) scale(${f2(sx)} ${flipY})`}>{art(c, inHand)}</g>,
  };
}
