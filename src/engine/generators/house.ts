import type { HouseConfig, HouseModel, Point2 } from "@/types/house.types";
import { getFootprintBounds } from "@/engine/construction/footprint";
import { storeyDatums } from "@/engine/construction/levels";
import { buildWall, storeyWalls } from "@/engine/construction/walls";
import { layoutColumns, type PlanOpening } from "@/engine/construction/columns";
import { generateStructure } from "./structure";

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
 * Turns a house description into a buildable model:
 * place the footprint → work out storey heights → lay out and check every wall →
 * place columns to suit the walls → generate the frame and the walls.
 */
export function generateHouse(config: HouseConfig): HouseModel {
  validate(config);
  const s = config.structure;

  const footprint = getFootprintBounds(config);
  const origin: Point2 = [footprint.minX, footprint.minZ];
  const datums = storeyDatums(config);
  const wallsByStorey = datums.map((d) => storeyWalls(config, d));

  // Columns must suit every storey: support every interior wall end, avoid every opening.
  const anchors = config.storeys.flatMap((st) => st.interiorWalls.flatMap((w) => [w.from, w.to]));
  const planOpenings: PlanOpening[] = wallsByStorey.flat().flatMap((wall) =>
    wall.openings.map((o) => ({
      axis: wall.axis,
      line: wall.line,
      from: o.at - o.width / 2,
      to: o.at + o.width / 2,
      thickness: wall.thickness,
    })),
  );
  const columns = layoutColumns({
    width: config.footprint.width,
    depth: config.footprint.depth,
    columnSize: s.columnSize,
    maxSpacing: s.maxColumnSpacing,
    anchors,
    openings: planOpenings,
  }).map(([x, z]): Point2 => [origin[0] + x, origin[1] + z]);

  const elements = generateStructure(config, footprint, datums, columns);
  const openings: HouseModel["openings"] = [];
  datums.forEach((d, i) => {
    for (const wall of wallsByStorey[i]) {
      const built = buildWall(wall, d, origin);
      elements.push(...built.elements);
      openings.push(...built.openings);
    }
  });

  return {
    footprint,
    levels: datums.map((d) => ({ name: d.name, floorLevel: d.floorLevel })),
    elements,
    openings,
    totalHeight: datums[datums.length - 1].top,
  };
}
