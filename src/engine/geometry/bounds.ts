import type { Bounds2D } from "@/types/house.types";

const EPSILON = 1e-6;

export function boundsSize(b: Bounds2D) {
  return { width: b.maxX - b.minX, depth: b.maxZ - b.minZ };
}

export function boundsCenter(b: Bounds2D) {
  return { x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 };
}

/** True if `inner` lies completely inside `outer` (touching edges counts as inside). */
export function containsBounds(outer: Bounds2D, inner: Bounds2D): boolean {
  return (
    inner.minX >= outer.minX - EPSILON &&
    inner.maxX <= outer.maxX + EPSILON &&
    inner.minZ >= outer.minZ - EPSILON &&
    inner.maxZ <= outer.maxZ + EPSILON
  );
}

/** Shrinks the bounds by `amount` on every side. */
export function insetBounds(b: Bounds2D, amount: number): Bounds2D {
  return {
    minX: b.minX + amount,
    maxX: b.maxX - amount,
    minZ: b.minZ + amount,
    maxZ: b.maxZ - amount,
  };
}

/** Closed outline of a rectangle at height y, as points for a line. */
export function rectangleOutline(
  b: Bounds2D,
  y = 0,
): [number, number, number][] {
  return [
    [b.minX, y, b.minZ],
    [b.maxX, y, b.minZ],
    [b.maxX, y, b.maxZ],
    [b.minX, y, b.maxZ],
    [b.minX, y, b.minZ],
  ];
}
