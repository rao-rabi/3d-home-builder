import type { Bounds2D, Point2 } from "@/types/geometry.types";
import type { HouseDesign, RoomDesign } from "@/types/design.types";
import type { BoxElement } from "@/types/model.types";
import { translate } from "@/engine/geometry/bounds";
import { subtractRects } from "@/engine/geometry/rects";
import { roomInterior, roomsOn } from "@/engine/layout/rooms";
import { openAreaFloor } from "@/engine/layout/openAreas";
import { CONCRETE, floor, paint, PLASTER, PLINTH } from "@/engine/surfaces";
import type { StoreyDatum } from "./levels";
import type { StairFlight } from "./stairs";
import { boxElement } from "./box";

export interface FrameInput {
  design: HouseDesign;
  /** House outline, world coordinates. */
  footprint: Bounds2D;
  origin: Point2;
  datums: StoreyDatum[];
  /** Column centres, world coordinates. */
  columns: Point2[];
  rooms: RoomDesign[];
  flights: StairFlight[];
}

/** Openings in the slab on top of the given storey, world coordinates. */
export function stairHoles(flights: StairFlight[], storey: number, origin: Point2): Bounds2D[] {
  return flights
    .filter((f) => f.storey === storey)
    .map((f) => translate(f.interior, origin[0], origin[1]));
}

/**
 * The reinforced-concrete frame and the floors:
 * - a concrete plinth from below ground to plinth level;
 * - per storey: each room's floor finish, the columns, and the slab above
 *   (with openings over staircases; the top slab is the roof).
 */
export function frameElements(input: FrameInput): BoxElement[] {
  const { design, footprint, origin, datums, columns, rooms, flights } = input;
  const s = design.structure;
  const exterior = paint(design.exteriorPaint);

  const elements: BoxElement[] = [
    boxElement("foundation", "foundation", PLINTH, footprint, -s.foundationDepth, s.plinthHeight),
  ];

  for (const d of datums) {
    const storey = d.index;
    const holesBelow = stairHoles(flights, storey - 1, origin);

    const onStorey = roomsOn(rooms, storey);
    for (const room of onStorey) {
      const areas = room.generated ? openAreaFloor(room, onStorey, design) : [roomInterior(room, design)];
      const plans = areas.flatMap((a) => subtractRects(translate(a, origin[0], origin[1]), holesBelow));
      plans.forEach((plan, i) => {
        elements.push(
          boxElement(`floor-${room.id}-${room.x}-${room.z}-${i}`, "floorFinish", floor(room.floorFinish), plan, d.base, d.floorLevel, {
            storey,
            roomId: room.id,
          }),
        );
      });
    }

    const half = s.columnSize / 2;
    columns.forEach(([x, z], j) => {
      const plan = { minX: x - half, maxX: x + half, minZ: z - half, maxZ: z + half };
      elements.push(boxElement(`column-${storey}-${j}`, "column", PLASTER, plan, d.base, d.ceiling, { storey }));
    });

    const faces = { ny: PLASTER, px: exterior, nx: exterior, pz: exterior, nz: exterior };
    subtractRects(footprint, stairHoles(flights, storey, origin)).forEach((plan, i) => {
      elements.push(boxElement(`slab-${storey}-${i}`, "slab", CONCRETE, plan, d.ceiling, d.top, { storey, faces }));
    });
  }
  return elements;
}
