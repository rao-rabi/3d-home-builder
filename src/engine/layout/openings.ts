import { ROOM_TYPES, type RoomType } from "@/catalog/rooms";
import type { HouseDesign, RoomDesign } from "@/types/design.types";
import type { OpeningType } from "@/types/model.types";
import { near } from "@/engine/geometry/bounds";
import { sharedWallSides } from "./footprint";
import type { IssueLog } from "@/engine/issues";
import { isRoom, segmentLength, type PlanEdge, type WallSegment } from "./segments";
import { planDoors } from "./access";
import { place } from "./placement";

/** An opening chosen for a wall segment; `at` is its centre along the wall. */
export interface PlannedOpening {
  segment: WallSegment;
  type: OpeningType;
  at: number;
  width: number;
  height: number;
  sill: number;
  /** The house's main entrance. */
  main?: boolean;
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
  /** Upper storeys: the rooms you step into at the top of the stairs. */
  arrivalRooms: RoomDesign[];
  log: IssueLog;
}

const ENTRANCE_ROOMS: RoomType[] = ["hallway", "living", "dining"];

function entrance(ctx: OpeningContext): PlannedOpening | null {
  const front = ctx.segments.filter(
    (s) =>
      s.exterior &&
      s.axis === "x" &&
      near(s.line, ctx.design.footprint.depth) &&
      isRoom(s.neg) &&
      ENTRANCE_ROOMS.includes(s.neg.type),
  );
  const rank = (s: WallSegment) => {
    const i = ENTRANCE_ROOMS.indexOf((s.neg as RoomDesign).type);
    return i < 0 ? ENTRANCE_ROOMS.length : i;
  };
  front.sort((p, q) => rank(p) - rank(q) || segmentLength(q) - segmentLength(p));

  for (const segment of front) {
    const spot = place(segment, 1.1, 0.9, ctx.design);
    if (spot) return { segment, type: "door", ...spot, height: 2.3, sill: 0, main: true };
  }
  if (ctx.rooms.length > 0) {
    ctx.log.error(
      front.length === 0
        ? "The house has no front door: it must open into a hallway, living or dining room on the front wall. " +
            "Leave space along the front for an entrance hall, or draw a hallway or living room there."
        : "No ground-floor room has enough front wall for the main entrance door.",
    );
  }
  return null;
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

const circulation = (rooms: RoomDesign[]) => rooms.filter((r) => ROOM_TYPES[r.type].circulation);

/**
 * Where doors are planned from: the entrance room on the ground floor (placing the front
 * door on the way), the top of the stairs above it. If neither exists the problem is
 * reported and the living spaces are used instead, so the rest of the plan stays sensible.
 */
function doorRoots(ctx: OpeningContext, take: (o: PlannedOpening | null) => void): [RoomDesign[], string] {
  if (ctx.storey === 0) {
    const door = entrance(ctx);
    take(door);
    const room = door ? door.segment.neg : null;
    return [isRoom(room) ? [room] : circulation(ctx.rooms), "the front door"];
  }
  // Missing stairs or landings are reported when the stairs are planned.
  return [ctx.arrivalRooms.length > 0 ? ctx.arrivalRooms : circulation(ctx.rooms), "the stairs"];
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

  planDoors(ctx, ...doorRoots(ctx, take)).forEach(take);
  windows(ctx, used).forEach(take);
  return result;
}
