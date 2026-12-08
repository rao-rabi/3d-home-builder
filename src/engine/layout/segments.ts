import type { Axis, Bounds2D } from "@/types/geometry.types";
import type { RoomDesign } from "@/types/design.types";
import { near } from "@/engine/geometry/bounds";
import { uniqueSorted } from "@/engine/geometry/rects";
import { roomRect } from "./rooms";

/** What lies on one side of a wall: a room, a stair void, or nothing (outside / unassigned). */
export type Side = RoomDesign | "void" | null;

export const isRoom = (side: Side): side is RoomDesign => side !== null && side !== "void";

/** One space: the same room, or pieces of the same open area (which share an id). */
export const sameSide = (a: Side, b: Side) => a === b || (isRoom(a) && isRoom(b) && a.id === b.id);

/** A line on the plan: a wall running along `axis`, positioned at `line` on the other axis. */
export interface PlanEdge {
  axis: Axis;
  line: number;
}

/** The opening a staircase leaves in the floor above. Nothing is built along its arrival edge. */
export interface StairVoid {
  rect: Bounds2D;
  arrival: PlanEdge;
}

/**
 * A straight run of wall between two sides that differ, in footprint coordinates.
 * `neg` is the side with the lower coordinate across the wall, `pos` the higher one.
 */
export interface WallSegment extends PlanEdge {
  id: string;
  start: number;
  end: number;
  exterior: boolean;
  neg: Side;
  pos: Side;
}

const PROBE = 1e-3;

interface Area {
  side: Side;
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}

/** A rectangle expressed along (u) and across (v) the given wall axis. */
function inFrame(axis: Axis, b: Bounds2D) {
  return axis === "x"
    ? { u0: b.minX, u1: b.maxX, v0: b.minZ, v1: b.maxZ }
    : { u0: b.minZ, u1: b.maxZ, v0: b.minX, v1: b.maxX };
}

function sideAt(areas: Area[], u: number, v: number): Side {
  return areas.find((a) => u > a.u0 && u < a.u1 && v > a.v0 && v < a.v1)?.side ?? null;
}

function segmentsAlong(
  axis: Axis,
  rooms: RoomDesign[],
  voids: StairVoid[],
  length: number,
  span: number,
): WallSegment[] {
  const areas: Area[] = [
    ...rooms.map((room) => ({ side: room, ...inFrame(axis, roomRect(room)) })),
    ...voids.map((v) => ({ side: "void" as const, ...inFrame(axis, v.rect) })),
  ];
  const openEdges = voids
    .filter((v) => v.arrival.axis === axis)
    .map((v) => ({ line: v.arrival.line, ...inFrame(axis, v.rect) }));

  const lines = uniqueSorted([0, span, ...areas.flatMap((a) => [a.v0, a.v1])]);
  const cuts = uniqueSorted([0, length, ...areas.flatMap((a) => [a.u0, a.u1])]);
  const segments: WallSegment[] = [];

  for (const line of lines) {
    const exterior = near(line, 0) || near(line, span);
    let current: WallSegment | null = null;

    for (let i = 0; i < cuts.length - 1; i++) {
      const [a, b] = [cuts[i], cuts[i + 1]];
      const mid = (a + b) / 2;
      const neg = sideAt(areas, mid, line - PROBE);
      const pos = sideAt(areas, mid, line + PROBE);
      const open =
        (neg === "void" || pos === "void") &&
        openEdges.some((e) => near(e.line, line) && mid > e.u0 && mid < e.u1);

      if (open || (!exterior && sameSide(neg, pos))) {
        current = null;
        continue;
      }
      if (current && sameSide(current.neg, neg) && sameSide(current.pos, pos)) {
        current.end = b;
        continue;
      }
      current = { id: `${axis}${line.toFixed(3)}@${a.toFixed(3)}`, axis, line, start: a, end: b, exterior, neg, pos };
      segments.push(current);
    }
  }
  return segments;
}

/**
 * Derives every wall of one storey from its rooms. A wall stands wherever the space changes:
 * around the outline, and between two rooms or a room and unassigned space. Each segment
 * knows the room on either side, so each face can carry that room's paint.
 */
export function wallSegments(
  rooms: RoomDesign[],
  voids: StairVoid[],
  width: number,
  depth: number,
): WallSegment[] {
  return [
    ...segmentsAlong("x", rooms, voids, width, depth),
    ...segmentsAlong("z", rooms, voids, depth, width),
  ];
}

export const segmentLength = (s: WallSegment) => s.end - s.start;
