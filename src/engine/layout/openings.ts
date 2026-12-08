import { ROOM_TYPES, type RoomType } from "@/catalog/rooms";
import type { HouseDesign, RoomDesign } from "@/types/design.types";
import type { OpeningType } from "@/types/model.types";
import { near } from "@/engine/geometry/bounds";
import { sharedWallSides } from "./footprint";
import type { IssueLog } from "@/engine/issues";
import { isRoom, segmentLength, type PlanEdge, type WallSegment } from "./segments";

/** An opening chosen for a wall segment; `at` is its centre along the wall. */
export interface PlannedOpening {
  segment: WallSegment;
  type: OpeningType;
  at: number;
  width: number;
  height: number;
  sill: number;
}

export interface OpeningContext {
  storey: number;
  segments: WallSegment[];
  rooms: RoomDesign[];
  design: HouseDesign;
  /** Finished floor to ceiling (m). */
  clearHeight: number;
  /** Stairs on this storey can only be entered at the foot of the flight. */
  stairEntries: Map<string, PlanEdge>;
  log: IssueLog;
}

/** Narrowest strip of wall kept beside an opening (m). */
export const MIN_PIER = 0.1;
const ENTRANCE_ROOMS: RoomType[] = ["hallway", "living", "dining"];

interface Link {
  a: RoomDesign;
  b: RoomDesign;
  segments: WallSegment[];
}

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

function place(seg: WallSegment, desired: number, min: number, design: HouseDesign) {
  const [u0, u1] = usableRange(seg, design);
  const width = Math.min(desired, u1 - u0 - 2 * MIN_PIER);
  return width >= min ? { at: (u0 + u1) / 2, width } : null;
}

const longest = (segments: WallSegment[]) =>
  segments.reduce((best, s) => (segmentLength(s) > segmentLength(best) ? s : best));

function entrance(ctx: OpeningContext): PlannedOpening | null {
  const front = ctx.segments.filter(
    (s) => s.exterior && s.axis === "x" && near(s.line, ctx.design.footprint.depth) && isRoom(s.neg),
  );
  const rank = (s: WallSegment) => {
    const i = ENTRANCE_ROOMS.indexOf((s.neg as RoomDesign).type);
    return i < 0 ? ENTRANCE_ROOMS.length : i;
  };
  front.sort((p, q) => rank(p) - rank(q) || segmentLength(q) - segmentLength(p));

  for (const segment of front) {
    const spot = place(segment, 1.1, 0.9, ctx.design);
    if (spot) return { segment, type: "door", ...spot, height: 2.3, sill: 0 };
  }
  if (ctx.rooms.length > 0) {
    ctx.log.warn("No ground-floor room has enough front wall for the main entrance door.");
  }
  return null;
}

/** Stairs can only be reached through the wall at the foot of their flight. */
function canEnter(room: RoomDesign, seg: WallSegment, ctx: OpeningContext): boolean {
  const entry = ctx.stairEntries.get(room.id);
  return !entry || (entry.axis === seg.axis && near(entry.line, seg.line));
}

function roomLinks(ctx: OpeningContext): Link[] {
  const links = new Map<string, Link>();
  for (const seg of ctx.segments) {
    const { neg, pos } = seg;
    if (seg.exterior || !isRoom(neg) || !isRoom(pos)) continue;
    if (!canEnter(neg, seg, ctx) || !canEnter(pos, seg, ctx)) continue;
    const key = [neg.id, pos.id].sort().join("|");
    const link = links.get(key) ?? { a: neg, b: pos, segments: [] };
    link.segments.push(seg);
    links.set(key, link);
  }
  return [...links.values()];
}

/** How good a neighbour is to open a room onto: circulation first, washrooms last. */
function preference(room: RoomDesign, other: RoomDesign): number {
  const spec = ROOM_TYPES[other.type];
  if (spec.circulation) return 3;
  if (other.type === "washroom") return 1;
  if (room.type === "washroom" && spec.sleeping) return 2.5;
  return 2;
}

/**
 * One door for every room that is not a circulation space, onto its best neighbour; then an
 * open passage between neighbouring circulation spaces not yet connected.
 */
function roomDoors(ctx: OpeningContext): PlannedOpening[] {
  const links = roomLinks(ctx);
  const opened = new Set<Link>();
  const result: PlannedOpening[] = [];

  const open = (link: Link, type: OpeningType, width: number) => {
    const segment = longest(link.segments);
    const spot = place(segment, width, type === "passage" ? 0.8 : 0.6, ctx.design);
    if (!spot) return false;
    result.push({ segment, type, ...spot, height: type === "passage" ? 2.4 : 2.1, sill: 0 });
    opened.add(link);
    return true;
  };

  for (const room of ctx.rooms) {
    if (ROOM_TYPES[room.type].circulation) continue;
    const options = links
      .filter((l) => l.a === room || l.b === room)
      .map((link) => ({ link, other: link.a === room ? link.b : link.a }))
      .sort(
        (p, q) =>
          preference(room, q.other) - preference(room, p.other) ||
          segmentLength(longest(q.link.segments)) - segmentLength(longest(p.link.segments)),
      );
    const connected = options.some(
      (o) => opened.has(o.link) || open(o.link, "door", ROOM_TYPES[room.type].doorWidth),
    );
    if (!connected) ctx.log.warn(`${room.name} has no shared wall long enough for a door.`, room.id);
  }

  for (const link of links) {
    const bothCirculation = ROOM_TYPES[link.a.type].circulation && ROOM_TYPES[link.b.type].circulation;
    if (bothCirculation && !opened.has(link)) open(link, "passage", 1.4);
  }
  return result;
}

/** True for an outside wall built against a neighbour's house, where no window can go. */
function isSharedWall(seg: WallSegment, design: HouseDesign): boolean {
  if (!seg.exterior || seg.axis !== "z") return false;
  const side = near(seg.line, 0) ? "left" : near(seg.line, design.footprint.width) ? "right" : null;
  return side !== null && sharedWallSides(design).includes(side);
}

/** A window on each room's longest outside wall that is not shared, sized by the room type. */
function windows(ctx: OpeningContext, used: Set<WallSegment>): PlannedOpening[] {
  const result: PlannedOpening[] = [];
  for (const room of ctx.rooms) {
    const rule = ROOM_TYPES[room.type].window;
    if (!rule) continue;
    const candidates = ctx.segments
      .filter((s) => s.exterior && !used.has(s) && (s.neg === room || s.pos === room))
      .filter((s) => !isSharedWall(s, ctx.design))
      .sort((p, q) => segmentLength(q) - segmentLength(p));
    for (const segment of candidates) {
      const spot = place(segment, rule.width, 0.4, ctx.design);
      if (!spot) continue;
      result.push({ segment, type: "window", ...spot, height: rule.height, sill: rule.sill });
      break;
    }
  }
  return result;
}

/** Shortens an opening that would reach the ceiling. */
function fitUnderCeiling(o: PlannedOpening, clearHeight: number): PlannedOpening {
  const maxHeight = clearHeight - 0.05 - o.sill;
  return o.height <= maxHeight ? o : { ...o, height: Math.max(0.3, maxHeight) };
}

/** Chooses every door, passage and window of one storey. */
export function planOpenings(ctx: OpeningContext): PlannedOpening[] {
  const used = new Set<WallSegment>();
  const result: PlannedOpening[] = [];
  const take = (o: PlannedOpening | null) => {
    if (!o) return;
    used.add(o.segment);
    result.push(fitUnderCeiling(o, ctx.clearHeight));
  };

  if (ctx.storey === 0) take(entrance(ctx));
  roomDoors(ctx).forEach(take);
  windows(ctx, used).forEach(take);
  return result;
}
