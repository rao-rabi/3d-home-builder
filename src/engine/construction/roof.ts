import type { Bounds2D } from "@/types/geometry.types";
import type { HouseDesign } from "@/types/design.types";
import type { BoxElement } from "@/types/model.types";
import { COPING, paint } from "@/engine/surfaces";
import type { StoreyDatum } from "./levels";
import { boxElement } from "./box";

const PARAPET_HEIGHT = 0.9;
const PARAPET_THICKNESS = 0.15;

/** A low wall around the flat roof, standing on the edge of the top slab. */
export function parapet(design: HouseDesign, house: Bounds2D, top: StoreyDatum): BoxElement[] {
  const t = PARAPET_THICKNESS;
  const { minX, maxX, minZ, maxZ } = house;
  const plans: Bounds2D[] = [
    { minX, maxX, minZ, maxZ: minZ + t },
    { minX, maxX, minZ: maxZ - t, maxZ },
    { minX, maxX: minX + t, minZ: minZ + t, maxZ: maxZ - t },
    { minX: maxX - t, maxX, minZ: minZ + t, maxZ: maxZ - t },
  ];
  const surface = paint(design.exteriorPaint);
  return plans.map((plan, i) =>
    boxElement(`parapet-${i}`, "parapet", surface, plan, top.top, top.top + PARAPET_HEIGHT, {
      storey: top.index,
      faces: { py: COPING },
    }),
  );
}
