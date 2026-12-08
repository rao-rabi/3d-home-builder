/**
 * World conventions used across the engine:
 * - Units are metres. Y is up; the ground is the plane y = 0.
 * - The plot is centred on the origin: width runs along X, depth along Z.
 * - The front of the plot (street side) faces +Z.
 *
 * Footprint coordinates (used for rooms in a design):
 * - Origin at the house's rear-left corner, as seen from the street.
 * - Same axes as the world: x runs left → right (0 … footprint width),
 *   z runs rear → front (0 … footprint depth). The front wall is at z = depth.
 */

export type Vec3 = [number, number, number];

/** A point on the ground plan: [x, z]. */
export type Point2 = [number, number];

export type Axis = "x" | "z";

/** A direction on the ground plan, e.g. the way a staircase climbs. */
export type Direction = "+x" | "-x" | "+z" | "-z";

/** Axis-aligned rectangle on the ground plane. */
export interface Bounds2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}
