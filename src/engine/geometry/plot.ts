import type { Bounds2D, PlotConfig } from "@/types/house.types";
import { boundsSize } from "./bounds";

/** The plot boundary, centred on the origin. */
export function getPlotBounds(plot: PlotConfig): Bounds2D {
  const halfW = plot.width / 2;
  const halfD = plot.depth / 2;
  return { minX: -halfW, maxX: halfW, minZ: -halfD, maxZ: halfD };
}

/**
 * The area inside the setbacks where the house may be placed.
 * Front is +Z, rear is -Z, left is -X, right is +X.
 */
export function getBuildableBounds(plot: PlotConfig): Bounds2D {
  const b = getPlotBounds(plot);
  const { front, rear, left, right } = plot.setbacks;
  const buildable = {
    minX: b.minX + left,
    maxX: b.maxX - right,
    minZ: b.minZ + rear,
    maxZ: b.maxZ - front,
  };
  if (buildable.minX >= buildable.maxX || buildable.minZ >= buildable.maxZ) {
    throw new Error("Plot setbacks leave no buildable area.");
  }
  return buildable;
}

/**
 * Line-segment positions (x,y,z pairs) for a survey grid inside the bounds,
 * measured from the bounds' min corner. Line `i` sits at `min + i * step`.
 * The boundary lines themselves are left out. `include(i)` picks which lines to keep,
 * e.g. only every 5th line for section lines.
 */
export function gridLinePositions(
  b: Bounds2D,
  step: number,
  y: number,
  include: (i: number) => boolean = () => true,
): Float32Array {
  const { width, depth } = boundsSize(b);
  const nx = Math.ceil(width / step - 1e-6);
  const nz = Math.ceil(depth / step - 1e-6);
  const pts: number[] = [];
  for (let i = 1; i < nx; i++) {
    if (!include(i)) continue;
    const x = b.minX + i * step;
    pts.push(x, y, b.minZ, x, y, b.maxZ);
  }
  for (let i = 1; i < nz; i++) {
    if (!include(i)) continue;
    const z = b.minZ + i * step;
    pts.push(b.minX, y, z, b.maxX, y, z);
  }
  return new Float32Array(pts);
}
