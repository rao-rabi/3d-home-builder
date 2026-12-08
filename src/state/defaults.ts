import type { HouseDesign, StoreyDesign, StructureDesign } from "@/types/design.types";

export const DEFAULT_STRUCTURE: StructureDesign = {
  plinthHeight: 0.45,
  foundationDepth: 0.6,
  slabThickness: 0.15,
  floorFinishThickness: 0.05,
  columnSize: 0.23,
  maxColumnSpacing: 4.5,
  exteriorWallThickness: 0.23,
  interiorWallThickness: 0.115,
  plasterThickness: 0.012,
};

export const DEFAULT_STOREY_HEIGHT = 3.2;
export const MAX_STOREYS = 3;

const STOREY_NAMES = ["Ground floor", "First floor", "Second floor"];

export const storeyName = (index: number) => STOREY_NAMES[index] ?? `Floor ${index + 1}`;

export function makeStoreys(count: number, height = DEFAULT_STOREY_HEIGHT): StoreyDesign[] {
  return Array.from({ length: count }, (_, i) => ({ name: storeyName(i), height }));
}

/** A new, empty design: a plot and a two-storey shell with no rooms yet. */
export function defaultDesign(): HouseDesign {
  return {
    plot: {
      kind: "detached",
      width: 20,
      depth: 30,
      setbacks: { front: 5, rear: 4, left: 2, right: 2 },
    },
    footprint: { width: 12, depth: 14, offsetX: 0, offsetZ: 0 },
    storeys: makeStoreys(2),
    rooms: [],
    structure: DEFAULT_STRUCTURE,
    exteriorPaint: "ivory",
    site: { boundaryWall: true, parking: "left" },
  };
}
