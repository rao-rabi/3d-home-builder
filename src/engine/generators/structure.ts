import type {
  Bounds2D,
  BoxElement,
  ElementKind,
  HouseConfig,
  MaterialId,
  Point2,
} from "@/types/house.types";
import { boundsCenter, boundsSize, insetBounds } from "@/engine/geometry/bounds";
import type { StoreyDatum } from "@/engine/construction/levels";

interface Plan {
  x: number;
  z: number;
  width: number;
  depth: number;
}

/** A box from its plan centre/size and its bottom and top heights. */
function box(
  id: string,
  kind: ElementKind,
  material: MaterialId,
  plan: Plan,
  bottom: number,
  top: number,
  storey?: number,
): BoxElement {
  return {
    id,
    kind,
    material,
    storey,
    center: [plan.x, (bottom + top) / 2, plan.z],
    size: [plan.width, top - bottom, plan.depth],
  };
}

const planOf = (b: Bounds2D): Plan => ({ ...boundsCenter(b), ...boundsSize(b) });

/**
 * The reinforced-concrete frame:
 * - a concrete plinth from below ground up to plinth level;
 * - for every storey: a floor finish, the columns, and a slab on top
 *   (the top storey's slab is the roof slab).
 * `columns` are column centres in world coordinates.
 */
export function generateStructure(
  config: HouseConfig,
  footprint: Bounds2D,
  datums: StoreyDatum[],
  columns: Point2[],
): BoxElement[] {
  const s = config.structure;
  const full = planOf(footprint);
  // The floor finish stops where the exterior walls stand.
  const inner = planOf(insetBounds(footprint, s.exteriorWallThickness));

  const elements: BoxElement[] = [
    box("foundation", "foundation", "plinth", full, -s.foundationDepth, s.plinthHeight),
  ];

  for (const d of datums) {
    const i = d.index;
    elements.push(box(`floor-${i}`, "floorFinish", "floorFinish", inner, d.base, d.floorLevel, i));
    columns.forEach(([x, z], j) => {
      const plan = { x, z, width: s.columnSize, depth: s.columnSize };
      elements.push(box(`column-${i}-${j}`, "column", "concrete", plan, d.base, d.ceiling, i));
    });
    elements.push(box(`slab-${i}`, "slab", "concrete", full, d.ceiling, d.top, i));
  }
  return elements;
}
