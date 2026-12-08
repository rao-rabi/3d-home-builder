import type {
  BoxElement,
  HouseConfig,
  Level,
  StructureElementKind,
  StructureMaterial,
  StructureModel,
} from "@/types/house.types";
import { boundsCenter, boundsSize, insetBounds } from "@/engine/geometry/bounds";
import { getFootprintBounds } from "@/engine/construction/footprint";
import { columnGrid } from "@/engine/construction/columns";

/** A box from its plan centre/size and its bottom and top heights. */
function box(
  id: string,
  kind: StructureElementKind,
  material: StructureMaterial,
  plan: { x: number; z: number; width: number; depth: number },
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

function validate(config: HouseConfig) {
  const s = config.structure;
  if (config.storeys.length === 0) throw new Error("A house needs at least one storey.");
  for (const storey of config.storeys) {
    if (storey.height <= s.slabThickness + s.floorFinishThickness) {
      throw new Error(`Storey "${storey.name}" is too low for its slab and floor finish.`);
    }
  }
  const { width, depth } = config.footprint;
  if (2 * s.exteriorWallThickness >= Math.min(width, depth)) {
    throw new Error("Exterior walls are too thick for the house footprint.");
  }
}

/**
 * Generates the reinforced-concrete frame of the house:
 * - a concrete plinth from below ground up to plinth level;
 * - for every storey: a floor finish, a grid of columns, and a slab on top
 *   (the top storey's slab is the roof slab).
 */
export function generateStructure(config: HouseConfig): StructureModel {
  validate(config);

  const s = config.structure;
  const footprint = getFootprintBounds(config);
  const center = boundsCenter(footprint);
  const fullPlan = { ...center, ...boundsSize(footprint) };

  // The floor finish stops where the exterior walls will stand.
  const inner = insetBounds(footprint, s.exteriorWallThickness);
  const innerPlan = { ...boundsCenter(inner), ...boundsSize(inner) };

  const columns = columnGrid(footprint, s.columnSize, s.maxColumnSpacing);
  const elements: BoxElement[] = [];
  const levels: Level[] = [];

  elements.push(
    box("foundation", "foundation", "plinth", fullPlan, -s.foundationDepth, s.plinthHeight),
  );

  let base = s.plinthHeight; // top of the structure this storey stands on
  config.storeys.forEach((storey, i) => {
    const top = base + storey.height;
    const slabBottom = top - s.slabThickness;
    const finishTop = base + s.floorFinishThickness;

    elements.push(box(`floor-${i}`, "floorFinish", "floorFinish", innerPlan, base, finishTop, i));
    levels.push({ name: storey.name, floorLevel: finishTop });

    columns.forEach(([x, z], j) => {
      const plan = { x, z, width: s.columnSize, depth: s.columnSize };
      elements.push(box(`column-${i}-${j}`, "column", "concrete", plan, base, slabBottom, i));
    });

    elements.push(box(`slab-${i}`, "slab", "concrete", fullPlan, slabBottom, top, i));
    base = top;
  });

  return { footprint, levels, elements, totalHeight: base };
}
