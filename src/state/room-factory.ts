import { ROOM_TYPES, type RoomType } from "@/catalog/rooms";
import type { RoomDesign } from "@/types/design.types";

export interface NewRoom {
  type: RoomType;
  storey: number;
  x: number;
  z: number;
  width: number;
  depth: number;
}

const newId = () => `room-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** "Bedroom", then "Bedroom 2", "Bedroom 3"… for rooms of the same type. */
export function nextRoomName(type: RoomType, existing: RoomDesign[]): string {
  const label = ROOM_TYPES[type].label;
  const count = existing.filter((r) => r.type === type).length;
  return count === 0 ? label : `${label} ${count + 1}`;
}

/** A room with the type's default name and finishes. */
export function createRoom(input: NewRoom, existing: RoomDesign[], overrides: Partial<RoomDesign> = {}): RoomDesign {
  const spec = ROOM_TYPES[input.type];
  return {
    id: newId(),
    name: nextRoomName(input.type, existing),
    floorFinish: spec.floor,
    wallPaint: spec.paint,
    ...input,
    ...overrides,
  };
}
