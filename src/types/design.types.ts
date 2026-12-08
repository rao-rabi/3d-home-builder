import type { FloorFinishId, PaintId } from "@/catalog/finishes";
import type { RoomType } from "@/catalog/rooms";
import type { Direction } from "./geometry.types";

/**
 * Everything the user chooses in the builder. The engine turns a HouseDesign into a
 * HouseModel; the design itself holds no generated geometry.
 */

/** Minimum distances (m) from each plot boundary that the house must keep clear. */
export interface Setbacks {
  front: number;
  rear: number;
  left: number;
  right: number;
}

/**
 * Where the plot sits among its neighbours:
 * - detached: free on all sides;
 * - row: houses on both sides (shared walls left and right);
 * - corner-left / corner-right: a side street on the left / right, a neighbour on the other side.
 */
export type PlotKind = "detached" | "row" | "corner-left" | "corner-right";

export interface PlotDesign {
  kind: PlotKind;
  /** Plot size along X (m). */
  width: number;
  /** Plot size along Z (m). */
  depth: number;
  setbacks: Setbacks;
}

/**
 * The house's outline. By default it is centred left–right in the buildable area, with its
 * front wall on the front setback line; the offsets shift it (+X right, -Z away from the street).
 */
export interface FootprintDesign {
  width: number;
  depth: number;
  offsetX: number;
  offsetZ: number;
}

export interface StoreyDesign {
  name: string;
  /** Floor-to-floor height (m). */
  height: number;
}

/** A room drawn by the user: a rectangle in footprint coordinates on one storey. */
export interface RoomDesign {
  id: string;
  type: RoomType;
  name: string;
  /** Index into HouseDesign.storeys. */
  storey: number;
  x: number;
  z: number;
  width: number;
  depth: number;
  floorFinish: FloorFinishId;
  wallPaint: PaintId;
  /** Stairs only: the direction the flight climbs. Left out, the engine chooses. */
  stairClimb?: Direction;
  /**
   * Set by the engine, never by the user: space left between the drawn rooms, made into a
   * hallway. One open area can be several rectangles sharing the same id.
   */
  generated?: boolean;
}

/** Reinforced-concrete frame with brick infill walls. */
export interface StructureDesign {
  plinthHeight: number;
  foundationDepth: number;
  slabThickness: number;
  floorFinishThickness: number;
  columnSize: number;
  maxColumnSpacing: number;
  /** Masonry thickness without plaster (m). */
  exteriorWallThickness: number;
  interiorWallThickness: number;
  /** Plaster on each face of every wall (m). */
  plasterThickness: number;
}

/** Where the car is parked, in front of the house: beside the front path, or none. */
export type ParkingSide = "none" | "left" | "right";

/** Everything outside the house on the plot. */
export interface SiteDesign {
  /** A wall around the plot, with the main gate on the street. */
  boundaryWall: boolean;
  parking: ParkingSide;
}

export interface HouseDesign {
  plot: PlotDesign;
  footprint: FootprintDesign;
  /** From the ground floor upwards. */
  storeys: StoreyDesign[];
  rooms: RoomDesign[];
  structure: StructureDesign;
  exteriorPaint: PaintId;
  site: SiteDesign;
}
