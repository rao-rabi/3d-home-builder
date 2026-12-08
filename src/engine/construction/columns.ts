import type { Bounds2D } from "@/types/house.types";

/**
 * Evenly spaced column centres along one axis, with the outer columns flush to the edges
 * and no gap between centres larger than `maxSpacing`.
 */
export function columnAxisPositions(
  min: number,
  max: number,
  columnSize: number,
  maxSpacing: number,
): number[] {
  const start = min + columnSize / 2;
  const end = max - columnSize / 2;
  const spans = Math.max(1, Math.ceil((end - start) / maxSpacing - 1e-6));
  return Array.from({ length: spans + 1 }, (_, i) => start + ((end - start) * i) / spans);
}

/** A regular grid of column centres [x, z] covering the footprint. */
export function columnGrid(
  footprint: Bounds2D,
  columnSize: number,
  maxSpacing: number,
): [number, number][] {
  const xs = columnAxisPositions(footprint.minX, footprint.maxX, columnSize, maxSpacing);
  const zs = columnAxisPositions(footprint.minZ, footprint.maxZ, columnSize, maxSpacing);
  return xs.flatMap((x) => zs.map((z): [number, number] => [x, z]));
}
