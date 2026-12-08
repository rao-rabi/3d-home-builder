import { BoxGeometry } from "three";
import type { Vec3 } from "@/types/geometry.types";
import type { BoxFace } from "@/types/model.types";

/** three.js builds box faces in this order; material arrays follow it. */
export const FACE_ORDER: BoxFace[] = ["px", "nx", "py", "ny", "pz", "nz"];

/**
 * A box whose UVs are measured in metres, so a texture set to repeat every N metres looks the
 * same size on a small washroom floor as on a large living room.
 */
export function worldBoxGeometry([w, h, d]: Vec3): BoxGeometry {
  const geometry = new BoxGeometry(w, h, d);
  const uv = geometry.getAttribute("uv");
  // Face size along U and V, per face in FACE_ORDER.
  const dims: [number, number][] = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  dims.forEach(([du, dv], face) => {
    for (let v = 0; v < 4; v++) {
      const i = face * 4 + v;
      uv.setXY(i, uv.getX(i) * du, uv.getY(i) * dv);
    }
  });
  uv.needsUpdate = true;
  return geometry;
}
