import type { FloorFinishId, PaintId, StructureSurfaceId } from "@/catalog/finishes";
import type { Axis, Bounds2D, Vec3 } from "./geometry.types";

/**
 * The generated house: plain data in world coordinates, produced by the engine and
 * drawn by the viewer.
 */

/** What a surface looks like: a paint, a floor finish or bare structure. */
export type SurfaceId =
  | `paint:${PaintId}`
  | `floor:${FloorFinishId}`
  | `structure:${StructureSurfaceId}`;

export type ElementKind = "foundation" | "column" | "slab" | "floorFinish" | "wall" | "stair";

/** The six faces of a box: +X, −X, +Y, −Y, +Z, −Z. */
export type BoxFace = "px" | "nx" | "py" | "ny" | "pz" | "nz";

/** A box-shaped building element. */
export interface BoxElement {
  id: string;
  kind: ElementKind;
  /** Index of the storey it belongs to; absent for the foundation. */
  storey?: number;
  roomId?: string;
  center: Vec3;
  /** Full size along X, Y, Z (m). */
  size: Vec3;
  surface: SurfaceId;
  /** Per-face overrides, e.g. each side of a wall painted for its own room. */
  faces?: Partial<Record<BoxFace, SurfaceId>>;
}

export type OpeningType = "door" | "window" | "passage";

/** A hole left in a wall, ready for a door or window model. */
export interface OpeningModel {
  id: string;
  type: OpeningType;
  storey: number;
  exterior: boolean;
  /** The axis the wall runs along. */
  axis: Axis;
  center: Vec3;
  width: number;
  height: number;
  /** Finished wall thickness, plaster included (m). */
  thickness: number;
  /** The rooms on either side (one for outside walls). */
  roomIds: string[];
}

export interface Level {
  name: string;
  /** Finished floor level: height of the walking surface above ground (m). */
  floorLevel: number;
}

/**
 * A walkable rectangle. Its height runs linearly from `low` at the rect's min edge to `high`
 * at its max edge along `axis`; flat surfaces have low === high.
 */
export interface WalkSurface {
  rect: Bounds2D;
  axis: Axis;
  low: number;
  high: number;
}

/** A solid box the walker cannot pass through. */
export interface Collider {
  min: Vec3;
  max: Vec3;
}

export interface WalkData {
  surfaces: WalkSurface[];
  colliders: Collider[];
  /** Where the walkthrough begins (feet position) and what it looks at. */
  start: { position: Vec3; lookAt: Vec3 };
}

export interface HouseModel {
  /** The house outline in world coordinates. */
  footprint: Bounds2D;
  levels: Level[];
  elements: BoxElement[];
  openings: OpeningModel[];
  walk: WalkData;
  totalHeight: number;
}

export type IssueSeverity = "error" | "warning";

/** A problem in the design, explained for the user. */
export interface Issue {
  severity: IssueSeverity;
  message: string;
  roomId?: string;
}

export interface GenerateResult {
  model: HouseModel;
  issues: Issue[];
}
