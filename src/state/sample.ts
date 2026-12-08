import { ROOM_TYPES, type RoomType } from "@/catalog/rooms";
import type { RoomDesign } from "@/types/design.types";

type Spec = [id: string, type: RoomType, name: string, x: number, z: number, width: number, depth: number];

const room = (storey: number, [id, type, name, x, z, width, depth]: Spec, extra: Partial<RoomDesign> = {}): RoomDesign => ({
  id,
  type,
  name,
  storey,
  x,
  z,
  width,
  depth,
  floorFinish: ROOM_TYPES[type].floor,
  wallPaint: ROOM_TYPES[type].paint,
  ...extra,
});

/**
 * A complete two-storey layout for the default 12 × 14 m house, to explore the builder with.
 * Positions are in footprint coordinates: x from the left, z from the rear (front wall at z = 14).
 */
export function sampleRooms(): RoomDesign[] {
  return [
    // Ground floor: living and dining on the left, entrance hall and stairs on the right.
    room(0, ["g-living", "living", "Living room", 0, 7, 7, 7]),
    room(0, ["g-dining", "dining", "Dining room", 0, 4, 7, 3]),
    room(0, ["g-kitchen", "kitchen", "Kitchen", 0, 0, 7, 4]),
    room(0, ["g-hall", "hallway", "Entrance hall", 7, 9, 5, 5]),
    room(0, ["g-stairs", "stairs", "Stairs", 7, 3, 2.2, 6], { stairClimb: "-z" }),
    room(0, ["g-guest", "guest", "Guest room", 9.2, 3, 2.8, 6]),
    room(0, ["g-store", "store", "Store", 7, 0, 2.2, 3]),
    room(0, ["g-wash", "washroom", "Guest washroom", 9.2, 0, 2.8, 3]),
    // First floor: bedrooms on the left; landing, corridor and lounge around the stair opening.
    room(1, ["f-landing", "hallway", "Landing", 7, 0, 5, 3]),
    room(1, ["f-corridor", "hallway", "Corridor", 9.2, 3, 2.8, 6]),
    room(1, ["f-lounge", "living", "Family lounge", 7, 9, 5, 5], { floorFinish: "wood-oak" }),
    room(1, ["f-bedroom", "bedroom", "Bedroom", 0, 0, 7, 6]),
    room(1, ["f-bath", "washroom", "Washroom", 0, 6, 7, 2]),
    room(1, ["f-master", "master", "Master bedroom", 0, 8, 7, 6]),
  ];
}
