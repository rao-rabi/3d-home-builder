import type { Bounds2D } from "@/types/geometry.types";
import type { HouseDesign } from "@/types/design.types";
import { boundsCenter, containsBounds, near } from "@/engine/geometry/bounds";
import { getBuildableBounds, getPlotBounds, neighbourSides, type PlotSide } from "@/engine/geometry/plot";
import type { IssueLog } from "@/engine/issues";

/**
 * Where the house outline sits on the plot, in world bounds. Its front wall is on the front
 * setback line. Left–right it is centred in the buildable area, or built against the
 * neighbour's wall when the plot has one; the design's offsets then shift it.
 */
export function footprintBounds(design: HouseDesign): Bounds2D {
  const { width, depth, offsetX, offsetZ } = design.footprint;
  const anchor = getBuildableBounds(design.plot) ?? getPlotBounds(design.plot);
  const shared = neighbourSides(design.plot.kind);

  let minX = boundsCenter(anchor).x - width / 2;
  if (shared.includes("left")) minX = anchor.minX;
  else if (shared.includes("right")) minX = anchor.maxX - width;
  minX += offsetX;

  const frontZ = anchor.maxZ + offsetZ;
  return { minX, maxX: minX + width, minZ: frontZ - depth, maxZ: frontZ };
}

/** Plot sides where the house's outside wall stands on the boundary against a neighbour. */
export function sharedWallSides(design: HouseDesign): PlotSide[] {
  const plot = getPlotBounds(design.plot);
  const house = footprintBounds(design);
  return neighbourSides(design.plot.kind).filter((side) =>
    side === "left" ? near(house.minX, plot.minX) : near(house.maxX, plot.maxX),
  );
}

/** Places the house outline and reports where it breaks the plot's rules. */
export function placeFootprint(design: HouseDesign, log: IssueLog): Bounds2D {
  const footprint = footprintBounds(design);
  const buildable = getBuildableBounds(design.plot);
  const { width, depth } = design.footprint;

  if (!buildable) {
    log.error("The setbacks leave no room to build. Reduce them in the Plot step.");
  } else if (!containsBounds(buildable, footprint)) {
    log.warn(
      `The house outline (${width} × ${depth} m) goes past the setbacks. ` +
        "Make it smaller or move it in the House step.",
    );
  }
  const missing = neighbourSides(design.plot.kind).length - sharedWallSides(design).length;
  if (buildable && missing > 0) {
    log.warn(
      "The house does not reach the neighbour's wall, leaving a narrow gap. " +
        "Widen it in the House step so it fills the plot from side to side.",
    );
  }
  return footprint;
}
