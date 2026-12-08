/**
 * World conventions used across the engine:
 * - Units are metres.
 * - Y is up. The ground is the plane y = 0.
 * - The plot is centred on the origin: width runs along X, depth along Z.
 * - The front of the plot (street side) faces +Z.
 */

export type Vec3 = [number, number, number];

/** Minimum distances (m) from each plot boundary that the house must keep clear. */
export interface Setbacks {
  front: number;
  rear: number;
  left: number;
  right: number;
}

export interface PlotConfig {
  /** Plot size along X (m). */
  width: number;
  /** Plot size along Z (m). */
  depth: number;
  setbacks: Setbacks;
}

/**
 * The house's outer outline on the ground. By default it is centred left–right in the
 * buildable area, with its front wall on the front setback line. The offsets shift it from
 * there: +X moves it right, -Z moves it back from the street.
 */
export interface FootprintConfig {
  width: number;
  depth: number;
  offsetX: number;
  offsetZ: number;
}

export interface StoreyConfig {
  name: string;
  /** Floor-to-floor height (m): from the top of this level's structure to the top of the next. */
  height: number;
}

/** Reinforced-concrete frame: plinth, columns and a slab at the top of every storey. */
export interface StructureConfig {
  /** Height of the plinth (raised base) above ground (m). */
  plinthHeight: number;
  /** How far the foundation goes below ground (m). */
  foundationDepth: number;
  slabThickness: number;
  /** Tile / screed layer laid on top of the structure on each level (m). */
  floorFinishThickness: number;
  /** Square column side (m). */
  columnSize: number;
  /** Largest allowed distance between column centres (m); the generator adds columns to stay under it. */
  maxColumnSpacing: number;
  /** Exterior walls sit on this strip around the edge; the floor finish stops inside it (m). */
  exteriorWallThickness: number;
}

export interface HouseConfig {
  plot: PlotConfig;
  footprint: FootprintConfig;
  /** From the ground floor upwards. */
  storeys: StoreyConfig[];
  structure: StructureConfig;
}

/** Axis-aligned rectangle on the ground plane. */
export interface Bounds2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

// ---- Generated model -------------------------------------------------------
// Generators turn a HouseConfig into plain data. The viewer only draws that data.

export type StructureMaterial = "plinth" | "concrete" | "floorFinish";

export type StructureElementKind = "foundation" | "column" | "slab" | "floorFinish";

/** A box-shaped building element. */
export interface BoxElement {
  id: string;
  kind: StructureElementKind;
  material: StructureMaterial;
  /** Index into HouseConfig.storeys; absent for the foundation. */
  storey?: number;
  center: Vec3;
  /** Full size along X, Y, Z (m). */
  size: Vec3;
}

export interface Level {
  name: string;
  /** Finished floor level: height of the walking surface above ground (m). */
  floorLevel: number;
}

export interface StructureModel {
  footprint: Bounds2D;
  levels: Level[];
  elements: BoxElement[];
  /** Height of the top of the structure above ground (m). */
  totalHeight: number;
}
