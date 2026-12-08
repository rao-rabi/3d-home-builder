import type { Bounds2D } from "@/types/geometry.types";
import { containsPoint, EPSILON, intersection } from "./bounds";

/** Sorted values with near-duplicates removed. */
export function uniqueSorted(values: number[], eps = EPSILON): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.filter((v, i) => i === 0 || v - sorted[i - 1] > eps);
}

/**
 * Splits `outer` minus `holes` into non-overlapping rectangles.
 * Cuts the area into a grid along every hole edge, drops the cells inside a hole, then merges
 * neighbouring cells in each row so the result has few pieces.
 */
export function subtractRects(outer: Bounds2D, holes: Bounds2D[]): Bounds2D[] {
  const clipped = holes
    .map((h) => intersection(outer, h))
    .filter((h): h is Bounds2D => h !== null);
  if (clipped.length === 0) return [outer];

  const xs = uniqueSorted([outer.minX, outer.maxX, ...clipped.flatMap((h) => [h.minX, h.maxX])]);
  const zs = uniqueSorted([outer.minZ, outer.maxZ, ...clipped.flatMap((h) => [h.minZ, h.maxZ])]);
  const pieces: Bounds2D[] = [];

  for (let j = 0; j < zs.length - 1; j++) {
    const [minZ, maxZ] = [zs[j], zs[j + 1]];
    let runStart: number | null = null;
    const closeRun = (endX: number) => {
      if (runStart !== null) pieces.push({ minX: runStart, maxX: endX, minZ, maxZ });
      runStart = null;
    };
    for (let i = 0; i < xs.length - 1; i++) {
      const inHole = clipped.some((h) => containsPoint(h, (xs[i] + xs[i + 1]) / 2, (minZ + maxZ) / 2));
      if (inHole) closeRun(xs[i]);
      else runStart ??= xs[i];
    }
    closeRun(xs[xs.length - 1]);
  }
  return pieces;
}
