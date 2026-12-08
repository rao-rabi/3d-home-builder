import type { Bounds2D } from "@/types/geometry.types";
import type { HouseDesign, RoomDesign } from "@/types/design.types";
import { containsBounds, intersects, near, rect } from "@/engine/geometry/bounds";
import type { IssueLog } from "@/engine/issues";

export const MIN_ROOM_SIZE = 1;

/** The room's rectangle in footprint coordinates; its edges are wall centrelines. */
export const roomRect = (room: RoomDesign): Bounds2D =>
  rect(room.x, room.z, room.width, room.depth);

export const roomsOn = (rooms: RoomDesign[], storey: number) =>
  rooms.filter((room) => room.storey === storey);

/**
 * The rooms that can be built: on an existing storey, at least 1 m each way, inside the house
 * outline, and not overlapping a room listed before them. The rest are reported and left out.
 */
export function acceptedRooms(design: HouseDesign, log: IssueLog): RoomDesign[] {
  const outline = rect(0, 0, design.footprint.width, design.footprint.depth);
  const accepted: RoomDesign[] = [];

  for (const room of design.rooms) {
    if (room.storey < 0 || room.storey >= design.storeys.length) continue;
    const bounds = roomRect(room);

    if (room.width < MIN_ROOM_SIZE || room.depth < MIN_ROOM_SIZE) {
      log.warn(`${room.name} is smaller than ${MIN_ROOM_SIZE} m, so it was left out.`, room.id);
      continue;
    }
    if (!containsBounds(outline, bounds)) {
      log.error(`${room.name} sticks out of the house outline.`, room.id);
      continue;
    }
    const clash = accepted.find((other) => other.storey === room.storey && intersects(roomRect(other), bounds));
    if (clash) {
      log.error(`${room.name} overlaps ${clash.name}.`, room.id);
      continue;
    }
    accepted.push(room);
  }
  return accepted;
}

/**
 * The room's floor inside its walls: each edge moves in by the wall that stands on it
 * (a thick exterior wall on the outline, half an interior wall elsewhere).
 */
export function roomInterior(room: RoomDesign, design: HouseDesign): Bounds2D {
  const { width: W, depth: D } = design.footprint;
  const s = design.structure;
  const outer = s.exteriorWallThickness + s.plasterThickness;
  const inner = s.interiorWallThickness / 2 + s.plasterThickness;
  const inset = (edge: number, max: number) => (near(edge, 0) || near(edge, max) ? outer : inner);

  const r = roomRect(room);
  return {
    minX: r.minX + inset(r.minX, W),
    maxX: r.maxX - inset(r.maxX, W),
    minZ: r.minZ + inset(r.minZ, D),
    maxZ: r.maxZ - inset(r.maxZ, D),
  };
}
