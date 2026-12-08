import type { Bounds2D } from "@/types/geometry.types";
import type { BoxElement, ElementKind, SurfaceId } from "@/types/model.types";

type Extra = Pick<BoxElement, "storey" | "roomId" | "faces">;

/** A box element from its plan rectangle (world coordinates) and its bottom and top heights. */
export function boxElement(
  id: string,
  kind: ElementKind,
  surface: SurfaceId,
  plan: Bounds2D,
  bottom: number,
  top: number,
  extra: Extra = {},
): BoxElement {
  return {
    id,
    kind,
    surface,
    ...extra,
    center: [(plan.minX + plan.maxX) / 2, (bottom + top) / 2, (plan.minZ + plan.maxZ) / 2],
    size: [plan.maxX - plan.minX, top - bottom, plan.maxZ - plan.minZ],
  };
}
