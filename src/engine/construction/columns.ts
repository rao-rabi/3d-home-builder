import type { Axis, Point2 } from "@/types/house.types";

const EPS = 1e-6;
const MAX_SHIFTS = 10;

/** An opening's footprint on the plan, for keeping columns out of it. */
export interface PlanOpening {
  axis: Axis;
  /** Wall centreline on the other axis. */
  line: number;
  from: number;
  to: number;
  thickness: number;
}

export interface ColumnLayoutInput {
  width: number;
  depth: number;
  columnSize: number;
  maxSpacing: number;
  /** Points that need a column, such as where interior walls meet other walls. */
  anchors: Point2[];
  /** Openings on any storey: no column may stand in one. */
  openings: PlanOpening[];
}

/** Index of the coordinate a wall runs along (0 = x, 1 = z), and the one across it. */
const along = (axis: Axis) => (axis === "x" ? 0 : 1);
const across = (axis: Axis) => (axis === "x" ? 1 : 0);

function overlapsOpening(p: Point2, o: PlanOpening, half: number): boolean {
  const u = p[along(o.axis)];
  const v = p[across(o.axis)];
  return (
    u + half > o.from + EPS &&
    u - half < o.to - EPS &&
    Math.abs(v - o.line) < half + o.thickness / 2 - EPS
  );
}

/** Slides a column along the wall to the nearer side of any opening it stands in. */
function clearOfOpenings(p: Point2, openings: PlanOpening[], half: number): Point2 {
  const result: Point2 = [p[0], p[1]];
  for (let i = 0; i < MAX_SHIFTS; i++) {
    const hit = openings.find((o) => overlapsOpening(result, o, half));
    if (!hit) return result;
    const k = along(hit.axis);
    const before = hit.from - half;
    const after = hit.to + half;
    result[k] = Math.abs(result[k] - before) <= Math.abs(after - result[k]) ? before : after;
  }
  throw new Error(
    `No room for a column near (${p[0].toFixed(2)}, ${p[1].toFixed(2)}) between openings. ` +
      "Move an opening or a wall.",
  );
}

/**
 * Column positions (centres, footprint coordinates) for a frame that follows the walls:
 * 1. one at every corner and at every anchor (interior wall ends, pulled inside the footprint);
 * 2. extra columns along the outer walls so no gap exceeds `maxSpacing`;
 * 3. any column standing in an opening slides to the nearer side of it;
 * 4. columns that end up overlapping are merged.
 */
export function layoutColumns(input: ColumnLayoutInput): Point2[] {
  const { width: W, depth: D, columnSize, maxSpacing } = input;
  const half = columnSize / 2;
  const clamp = (v: number, max: number) => Math.min(Math.max(v, half), max - half);

  const points: Point2[] = [
    [half, half],
    [W - half, half],
    [half, D - half],
    [W - half, D - half],
    ...input.anchors.map(([x, z]): Point2 => [clamp(x, W), clamp(z, D)]),
  ];

  // Fill the outer walls: rear, front (along X) and left, right (along Z).
  const perimeter: { axis: Axis; line: number }[] = [
    { axis: "x", line: half },
    { axis: "x", line: D - half },
    { axis: "z", line: half },
    { axis: "z", line: W - half },
  ];
  const extra: Point2[] = [];
  for (const side of perimeter) {
    const k = along(side.axis);
    const stops = points
      .filter((p) => Math.abs(p[across(side.axis)] - side.line) < EPS)
      .map((p) => p[k])
      .sort((a, b) => a - b);
    for (let i = 1; i < stops.length; i++) {
      const gap = stops[i] - stops[i - 1];
      const spans = Math.ceil(gap / maxSpacing - EPS);
      for (let j = 1; j < spans; j++) {
        const u = stops[i - 1] + (gap * j) / spans;
        extra.push(side.axis === "x" ? [u, side.line] : [side.line, u]);
      }
    }
  }

  const placed = [...points, ...extra].map((p) => clearOfOpenings(p, input.openings, half));

  const merged: Point2[] = [];
  for (const p of placed) {
    const clash = merged.some(
      (q) => Math.abs(p[0] - q[0]) < columnSize - EPS && Math.abs(p[1] - q[1]) < columnSize - EPS,
    );
    if (!clash) merged.push(p);
  }
  return merged;
}
