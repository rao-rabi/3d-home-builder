/**
 * World conventions used across the engine:
 * - Units are metres.
 * - Y is up. The ground is the plane y = 0.
 * - The plot is centred on the origin: width runs along X, depth along Z.
 * - The front of the plot (street side) faces +Z.
 *
 * Footprint coordinates (used for walls and openings in the config):
 * - Origin at the footprint's rear-left corner, as seen from the street.
 * - Same axes as the world: x runs left → right (0 … footprint width),
 *   z runs rear → front (0 … footprint depth). The front wall is at z = depth.
 */

export type Vec3 = [number, number, number];
/** A point on the ground plan: [x, z]. */
export type Point2 = [number, number];
export type Axis = "x" | "z";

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

export type ExteriorSide = "front" | "rear" | "left" | "right";

/** door: a hinged door goes here · window · passage: an open doorway with no door. */
export type OpeningType = "door" | "window" | "passage";

export interface OpeningConfig {
  type: OpeningType;
  /**
   * Centre of the opening along its wall, in footprint coordinates:
   * the x value for walls running along X (front, rear), the z value for walls along Z (left, right).
   */
  at: number;
  width: number;
  height: number;
  /** Height of the opening's bottom above the finished floor (m); 0 for doors. */
  sill: number;
}

export interface ExteriorOpeningConfig extends OpeningConfig {
  side: ExteriorSide;
}

/** A straight interior wall, given by its centreline in footprint coordinates. Must run along X or Z. */
export interface InteriorWallConfig {
  id: string;
  from: Point2;
  to: Point2;
  openings?: OpeningConfig[];
}

export interface StoreyConfig {
  name: string;
  /** Floor-to-floor height (m): from the top of this level's structure to the top of the next. */
  height: number;
  exteriorOpenings: ExteriorOpeningConfig[];
  interiorWalls: InteriorWallConfig[];
}

/** Reinforced-concrete frame with brick infill walls. */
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
  /** Largest allowed distance between columns along the outer walls (m). */
  maxColumnSpacing: number;
  /** Masonry thickness of exterior walls, without plaster (m). */
  exteriorWallThickness: number;
  /** Masonry thickness of interior walls, without plaster (m). */
  interiorWallThickness: number;
  /** Plaster on each face of every wall (m). */
  plasterThickness: number;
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
// Generators turn a HouseConfig into plain data in world coordinates.
// The viewer only draws that data.

export type MaterialId = "plinth" | "concrete" | "floorFinish" | "exteriorWall" | "interiorWall";

export type ElementKind = "foundation" | "column" | "slab" | "floorFinish" | "wall";

/** A box-shaped building element. */
export interface BoxElement {
  id: string;
  kind: ElementKind;
  material: MaterialId;
  /** Index into HouseConfig.storeys; absent for the foundation. */
  storey?: number;
  center: Vec3;
  /** Full size along X, Y, Z (m). */
  size: Vec3;
}

/** A hole left in a wall, ready for a door or window model to be placed in. */
export interface OpeningModel {
  id: string;
  type: OpeningType;
  storey: number;
  wallId: string;
  exterior: boolean;
  /** The axis the wall runs along. */
  axis: Axis;
  center: Vec3;
  width: number;
  height: number;
  /** Finished wall thickness, plaster included (m). */
  thickness: number;
}

export interface Level {
  name: string;
  /** Finished floor level: height of the walking surface above ground (m). */
  floorLevel: number;
}

export interface HouseModel {
  footprint: Bounds2D;
  levels: Level[];
  elements: BoxElement[];
  openings: OpeningModel[];
  /** Height of the top of the structure above ground (m). */
  totalHeight: number;
}
