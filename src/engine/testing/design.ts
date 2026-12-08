import type { RoomType } from "@/catalog/rooms";
import { defaultDesign } from "@/state/defaults";
import { createRoom } from "@/state/room-factory";

/** Test helper: a room as [type, x, z, width, depth, storey]. Ids are r0, r1, … in order. */
export type Box = [type: RoomType, x: number, z: number, width: number, depth: number, storey?: number];

/** The default design with these rooms and the first `storeys` floors. */
export function design(boxes: Box[], storeys = 1) {
  const base = defaultDesign();
  const rooms = boxes.map(([type, x, z, width, depth, storey = 0], i) => ({
    ...createRoom({ type, storey, x, z, width, depth }, []),
    id: `r${i}`,
    name: `${type} ${i}`,
  }));
  return { ...base, storeys: base.storeys.slice(0, storeys), rooms };
}
