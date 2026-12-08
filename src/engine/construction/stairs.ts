import type { Axis, Bounds2D, Direction, Point2 } from "@/types/geometry.types";
import type { HouseDesign, RoomDesign } from "@/types/design.types";
import type { BoxElement, WalkSurface } from "@/types/model.types";
import { ROOM_TYPES } from "@/catalog/rooms";
import { edgeContact, intersects, translate } from "@/engine/geometry/bounds";
import type { IssueLog } from "@/engine/issues";
import { roomInterior, roomRect, roomsOn } from "@/engine/layout/rooms";
import type { PlanEdge } from "@/engine/layout/segments";
import { floor } from "@/engine/surfaces";
import type { StoreyDatum } from "./levels";
import { boxElement } from "./box";

const MAX_RISER = 0.18;
const MIN_GOING = 0.22;
/** Narrowest flight (m, between the walls) that people and furniture can use. */
export const MIN_STAIR_WIDTH = 0.9;
/** Shortest stretch of wall (m) a room must share with the end of a flight to step through. */
const MIN_CONTACT = 0.8;
const DIRECTIONS: Direction[] = ["-z", "+z", "+x", "-x"];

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
  /** The rooms on the storey above that you step into at the top. */
  arrivalRooms: RoomDesign[];
}

export const defaultClimb = (room: RoomDesign): Direction =>
  room.depth >= room.width ? "-z" : "+x";

/** Rooms on `storey` that share at least MIN_CONTACT of the edge with the stairs room. */
function roomsAt(edge: PlanEdge, stairs: RoomDesign, storey: number, rooms: RoomDesign[]): RoomDesign[] {
  const r = roomRect(stairs);
  return roomsOn(rooms, storey).filter(
    (o) => o !== stairs && !intersects(roomRect(o), r) && edgeContact(roomRect(o), edge, r) >= MIN_CONTACT,
  );
}

function flightFor(room: RoomDesign, climb: Direction, design: HouseDesign, rooms: RoomDesign[]) {
  const climbAxis: Axis = climb.endsWith("x") ? "x" : "z";
  const ascending = climb.startsWith("+");
  const interior = roomInterior(room, design);
  const [sizeX, sizeZ] = [interior.maxX - interior.minX, interior.maxZ - interior.minZ];
  const [run, width] = climbAxis === "x" ? [sizeX, sizeZ] : [sizeZ, sizeX];
  const steps = Math.ceil(design.storeys[room.storey].height / MAX_RISER - 1e-9);
  const r = roomRect(room);
  const [low, high] = climbAxis === "x" ? [r.minX, r.maxX] : [r.minZ, r.maxZ];
  const wallAxis: Axis = climbAxis === "x" ? "z" : "x";
  const entry = { axis: wallAxis, line: ascending ? low : high };
  const arrival = { axis: wallAxis, line: ascending ? high : low };
  const flight: StairFlight = {
    room, storey: room.storey, interior, climbAxis, ascending, steps, entry, arrival,
    arrivalRooms: roomsAt(arrival, room, room.storey + 1, rooms),
  };
  return { flight, fits: run / steps >= MIN_GOING && width >= MIN_STAIR_WIDTH, needed: steps * MIN_GOING + 0.3 };
}

/** How well a flight connects: a hallway or living room at each end is best. */
function connection(f: StairFlight, rooms: RoomDesign[]): number {
  const score = (found: RoomDesign[]) =>
    found.length === 0 ? 0 : found.some((r) => ROOM_TYPES[r.type].circulation) ? 2 : 1;
  return score(roomsAt(f.entry, f.room, f.storey, rooms)) * 1.01 + score(f.arrivalRooms);
}

/**
 * Plans a flight for every stairs room below the top storey. Unless the user fixed the
 * direction, it is chosen so the foot opens onto a hallway or living room below and the
 * top arrives in one above; the room's longer side wins a tie.
 */
export function planStairs(rooms: RoomDesign[], design: HouseDesign, log: IssueLog): StairFlight[] {
  const topStorey = design.storeys.length - 1;
  const flights: StairFlight[] = [];

  for (const room of rooms) {
    if (room.type !== "stairs") continue;
    if (room.storey >= topStorey) {
      log.warn(`${room.name} is on the top floor, so it has nowhere to lead.`, room.id);
      continue;
    }
    const preferred = defaultClimb(room);
    const choices = room.stairClimb ? [room.stairClimb] : [preferred, ...DIRECTIONS.filter((d) => d !== preferred)];
    const options = choices.map((climb) => flightFor(room, climb, design, rooms));
    const fitting = options.filter((o) => o.fits).map((o) => o.flight);
    if (fitting.length === 0) {
      const needed = options[0].needed.toFixed(1);
      const wide = (MIN_STAIR_WIDTH + 0.3).toFixed(1);
      log.error(
        `${room.name} can't hold a staircase: it needs to be about ${needed} m long and at least ${wide} m wide.`,
        room.id,
      );
      continue;
    }
    const flight = fitting.reduce((best, f) => (connection(f, rooms) > connection(best, rooms) ? f : best));
    if (flight.arrivalRooms.length === 0) {
      log.error(
        `Nothing is drawn upstairs at the top of ${room.name}. Draw a landing or hallway on ` +
          `${design.storeys[room.storey + 1].name} right next to the top step.`,
        room.id,
      );
    }
    flights.push(flight);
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
