import type { HouseDesign } from "@/types/design.types";
import { near } from "@/engine/geometry/bounds";
import { segmentLength, type WallSegment } from "./segments";

/** Narrowest strip of wall kept beside an opening (m). */
export const MIN_PIER = 0.1;

/** The part of a segment an opening may use, clear of the walls and columns at its ends. */
function usableRange(seg: WallSegment, design: HouseDesign): [number, number] {
  const s = design.structure;
  const length = seg.axis === "x" ? design.footprint.width : design.footprint.depth;
  const gap = (u: number) =>
    near(u, 0) || near(u, length)
      ? s.exteriorWallThickness + s.plasterThickness
      : Math.max(s.interiorWallThickness / 2 + s.plasterThickness, s.columnSize / 2);
  return [seg.start + gap(seg.start), seg.end - gap(seg.end)];
}

/** Centres an opening on the segment, narrowed to fit; null if even `min` does not fit. */
export function place(seg: WallSegment, desired: number, min: number, design: HouseDesign) {
  const [u0, u1] = usableRange(seg, design);
  const width = Math.min(desired, u1 - u0 - 2 * MIN_PIER);
  return width >= min ? { at: (u0 + u1) / 2, width } : null;
}

export const longest = (segments: WallSegment[]) =>
  segments.reduce((best, s) => (segmentLength(s) > segmentLength(best) ? s : best));
