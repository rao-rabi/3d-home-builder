import { ROOM_TYPES } from "@/catalog/rooms";
import type { RoomDesign } from "@/types/design.types";
import type { OpeningType } from "@/types/model.types";
import { near } from "@/engine/geometry/bounds";
import type { OpeningContext, PlannedOpening } from "./openings";
import { longest, place } from "./placement";
import { isRoom, segmentLength, type WallSegment } from "./segments";

interface Link {
  a: RoomDesign;
  b: RoomDesign;
  segments: WallSegment[];
}

/** Stairs can only be reached through the wall at the foot of their flight. */
function canEnter(room: RoomDesign, seg: WallSegment, ctx: OpeningContext): boolean {
  const entry = ctx.stairEntries.get(room.id);
  return !entry || (entry.axis === seg.axis && near(entry.line, seg.line));
}

/** Every pair of rooms sharing a wall a door could go through. */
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

/**
 * How good it is to walk from `from` into `to`, or null if `from` must not be walked through:
 * hallways and living areas lead anywhere; a bedroom leads only to its own washroom; a
 * washroom leads nowhere; kitchens, studies and stores lead on only as a last resort.
 */
function passScore(from: RoomDesign, to: RoomDesign): number | null {
  const spec = ROOM_TYPES[from.type];
  if (from.type === "stairs") return 0.5;
  if (spec.circulation) return 3;
  if (from.type === "washroom") return null;
  if (spec.sleeping) return to.type === "washroom" ? 2.5 : null;
  return 1;
}

const isCirculation = (room: RoomDesign) => ROOM_TYPES[room.type].circulation;

/**
 * Doors that make every room reachable. Starting from `roots` (the entrance room, or the
 * rooms at the top of the stairs), it repeatedly opens the best wall between a reached room
 * and one not yet reached. Then it opens passages between neighbouring living spaces, and
 * warns about any room still cut off.
 */
export function planDoors(ctx: OpeningContext, roots: RoomDesign[], from: string): PlannedOpening[] {
  const links = roomLinks(ctx);
  const reached = new Set(roots.map((r) => r.id));
  const done = new Set<Link>();
  const result: PlannedOpening[] = [];

  const open = (link: Link, to: RoomDesign) => {
    const passage = isCirculation(link.a) && isCirculation(link.b);
    const type: OpeningType = passage ? "passage" : "door";
    const segment = longest(link.segments);
    const spot = place(segment, passage ? 1.4 : ROOM_TYPES[to.type].doorWidth, passage ? 0.8 : 0.6, ctx.design);
    done.add(link);
    if (!spot) return false;
    result.push({ segment, type, ...spot, height: passage ? 2.4 : 2.1, sill: 0 });
    return true;
  };

  for (;;) {
    let best: { link: Link; to: RoomDesign; score: number } | null = null;
    for (const link of links) {
      if (done.has(link) || reached.has(link.a.id) === reached.has(link.b.id)) continue;
      const [a, b] = reached.has(link.a.id) ? [link.a, link.b] : [link.b, link.a];
      const pass = passScore(a, b);
      if (pass === null) continue;
      const score = pass * 100 + segmentLength(longest(link.segments));
      if (!best || score > best.score) best = { link, to: b, score };
    }
    if (!best) break;
    if (open(best.link, best.to)) reached.add(best.to.id);
  }

  for (const link of links) {
    const living = (r: RoomDesign) => isCirculation(r) && r.type !== "stairs";
    if (!done.has(link) && living(link.a) && living(link.b)) open(link, link.b);
  }

  for (const room of ctx.rooms) {
    if (reached.has(room.id)) continue;
    reached.add(room.id); // one warning per space, even when it is several rectangles
    ctx.log.warn(
      `${room.name} can't be reached from ${from}. Put it next to a hallway or living room ` +
        "(bedrooms and washrooms are never used as a way through).",
      room.id,
    );
  }
  return result;
}
