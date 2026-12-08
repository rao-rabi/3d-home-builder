import type { Bounds2D, HouseConfig } from "@/types/house.types";
import { boundsCenter, containsBounds } from "@/engine/geometry/bounds";
import { getBuildableBounds } from "@/engine/geometry/plot";

/**
 * Places the house footprint on the plot: centred left–right in the buildable area with its
 * front wall on the front setback line, then shifted by the configured offsets.
 * Throws if the result does not fit inside the setbacks.
 */
export function getFootprintBounds(config: HouseConfig): Bounds2D {
  const buildable = getBuildableBounds(config.plot);
  const { width, depth, offsetX, offsetZ } = config.footprint;

  if (width <= 0 || depth <= 0) {
    throw new Error("House footprint width and depth must be positive.");
  }

  const centerX = boundsCenter(buildable).x + offsetX;
  const frontZ = buildable.maxZ + offsetZ;
  const footprint = {
    minX: centerX - width / 2,
    maxX: centerX + width / 2,
    minZ: frontZ - depth,
    maxZ: frontZ,
  };

  if (!containsBounds(buildable, footprint)) {
    throw new Error(
      `House footprint ${width} × ${depth} m (offset ${offsetX}, ${offsetZ}) ` +
        "does not fit inside the plot's buildable area.",
    );
  }
  return footprint;
}
