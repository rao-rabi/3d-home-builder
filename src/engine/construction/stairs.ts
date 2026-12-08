import type { Axis, Bounds2D, Direction, Point2 } from "@/types/geometry.types";
import type { HouseDesign, RoomDesign } from "@/types/design.types";
import type { BoxElement, WalkSurface } from "@/types/model.types";
import { translate } from "@/engine/geometry/bounds";
import type { IssueLog } from "@/engine/issues";
import { roomInterior, roomRect } from "@/engine/layout/rooms";
import type { PlanEdge } from "@/engine/layout/segments";
import { floor } from "@/engine/surfaces";
import type { StoreyDatum } from "./levels";
import { boxElement } from "./box";

const MAX_RISER = 0.18;
const MIN_GOING = 0.22;

/** A straight flight filling a stairs room, climbing to the storey above. */
export interface StairFlight {
  room: RoomDesign;
  storey: number;
  /** The room's floor inside its walls (footprint coordinates); also the opening above. */
  interior: Bounds2D;
  climbAxis: Axis;
  /** True if the flight climbs towards +x / +z. */
  ascending: boolean;
  steps: number;
  /** The wall at the foot of the flight: the only way in. */
  entry: PlanEdge;
  /** The edge at the top, on the storey above: left open to step off. */
  arrival: PlanEdge;
}

export const defaultClimb = (room: RoomDesign): Direction =>
  room.depth >= room.width ? "-z" : "+x";

/** Plans a flight for every stairs room below the top storey. */
export function planStairs(rooms: RoomDesign[], design: HouseDesign, log: IssueLog): StairFlight[] {
  const topStorey = design.storeys.length - 1;
  const flights: StairFlight[] = [];

  for (const room of rooms) {
    if (room.type !== "stairs") continue;
    if (room.storey >= topStorey) {
      log.warn(`${room.name} is on the top floor, so it has nowhere to lead.`, room.id);
      continue;
    }
    const climb = room.stairClimb ?? defaultClimb(room);
    const climbAxis: Axis = climb.endsWith("x") ? "x" : "z";
    const ascending = climb.startsWith("+");
    const interior = roomInterior(room, design);
    const run = climbAxis === "x" ? interior.maxX - interior.minX : interior.maxZ - interior.minZ;
    const steps = Math.ceil(design.storeys[room.storey].height / MAX_RISER - 1e-9);

    if (run / steps < MIN_GOING) {
      const needed = (steps * MIN_GOING + 0.3).toFixed(1);
      log.error(`${room.name} is too short for a staircase: it needs about ${needed} m in the climbing direction.`, room.id);
      continue;
    }
    const r = roomRect(room);
    const [low, high] = climbAxis === "x" ? [r.minX, r.maxX] : [r.minZ, r.maxZ];
    const wallAxis: Axis = climbAxis === "x" ? "z" : "x";
    flights.push({
      room,
      storey: room.storey,
      interior,
      climbAxis,
      ascending,
      steps,
      entry: { axis: wallAxis, line: ascending ? low : high },
      arrival: { axis: wallAxis, line: ascending ? high : low },
    });
  }
  return flights;
}

/** Solid steps from the structure up to each tread, in world coordinates. */
export function stairSteps(flight: StairFlight, datum: StoreyDatum, height: number, origin: Point2): BoxElement[] {
  const b = translate(flight.interior, origin[0], origin[1]);
  const alongX = flight.climbAxis === "x";
  const [u0, u1] = alongX ? [b.minX, b.maxX] : [b.minZ, b.maxZ];
  const going = (u1 - u0) / flight.steps;
  const riser = height / flight.steps;

  return Array.from({ length: flight.steps }, (_, k) => {
    const start = flight.ascending ? u0 + k * going : u1 - (k + 1) * going;
    const plan = alongX
      ? { ...b, minX: start, maxX: start + going }
      : { ...b, minZ: start, maxZ: start + going };
    const top = datum.floorLevel + (k + 1) * riser;
    return boxElement(`stair-${flight.room.id}-${k}`, "stair", floor(flight.room.floorFinish), plan, datum.base, top, {
      storey: flight.storey,
      roomId: flight.room.id,
    });
  });
}

/** The flight as a walkable slope from this floor level to the next. */
export function stairRamp(flight: StairFlight, datum: StoreyDatum, height: number, origin: Point2): WalkSurface {
  const [bottom, top] = [datum.floorLevel, datum.floorLevel + height];
  return {
    rect: translate(flight.interior, origin[0], origin[1]),
    axis: flight.climbAxis,
    low: flight.ascending ? bottom : top,
    high: flight.ascending ? top : bottom,
  };
}
