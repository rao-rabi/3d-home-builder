import type { Bounds2D } from "@/types/geometry.types";

export const EPSILON = 1e-6;

export const near = (a: number, b: number, eps = EPSILON) => Math.abs(a - b) < eps;

export function rect(x: number, z: number, width: number, depth: number): Bounds2D {
  return { minX: x, maxX: x + width, minZ: z, maxZ: z + depth };
}

export function boundsSize(b: Bounds2D) {
  return { width: b.maxX - b.minX, depth: b.maxZ - b.minZ };
}

export function boundsCenter(b: Bounds2D) {
  return { x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 };
}

export const area = (b: Bounds2D) => (b.maxX - b.minX) * (b.maxZ - b.minZ);

/** True if `inner` lies completely inside `outer` (touching edges counts as inside). */
export function containsBounds(outer: Bounds2D, inner: Bounds2D): boolean {
  return (
    inner.minX >= outer.minX - EPSILON &&
    inner.maxX <= outer.maxX + EPSILON &&
    inner.minZ >= outer.minZ - EPSILON &&
    inner.maxZ <= outer.maxZ + EPSILON
  );
}

/** True if the point is strictly inside the rectangle. */
export function containsPoint(b: Bounds2D, x: number, z: number): boolean {
  return x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ;
}

/** The overlapping area of two rectangles, or null if they only touch or are apart. */
export function intersection(a: Bounds2D, b: Bounds2D): Bounds2D | null {
  const result = {
    minX: Math.max(a.minX, b.minX),
    maxX: Math.min(a.maxX, b.maxX),
    minZ: Math.max(a.minZ, b.minZ),
    maxZ: Math.min(a.maxZ, b.maxZ),
  };
  const overlaps = result.maxX - result.minX > EPSILON && result.maxZ - result.minZ > EPSILON;
  return overlaps ? result : null;
}

export const intersects = (a: Bounds2D, b: Bounds2D) => intersection(a, b) !== null;

/** Shrinks the bounds by `amount` on every side. */
export function insetBounds(b: Bounds2D, amount: number): Bounds2D {
  return {
    minX: b.minX + amount,
    maxX: b.maxX - amount,
    minZ: b.minZ + amount,
    maxZ: b.maxZ - amount,
  };
}

export function translate(b: Bounds2D, dx: number, dz: number): Bounds2D {
  return { minX: b.minX + dx, maxX: b.maxX + dx, minZ: b.minZ + dz, maxZ: b.maxZ + dz };
}

/** Closed outline of a rectangle at height y, as points for a line. */
export function rectangleOutline(b: Bounds2D, y = 0): [number, number, number][] {
  return [
    [b.minX, y, b.minZ],
    [b.maxX, y, b.minZ],
    [b.maxX, y, b.maxZ],
    [b.minX, y, b.maxZ],
    [b.minX, y, b.minZ],
  ];
}
