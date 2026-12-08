import type { Axis, Bounds2D, Direction, Point2 } from "@/types/geometry.types";
import type { HouseDesign, RoomDesign } from "@/types/design.types";
import type { BoxElement, WalkSurface } from "@/types/model.types";
import { ROOM_TYPES } from "@/catalog/rooms";
import { containsPoint, edgeContact, intersects, translate } from "@/engine/geometry/bounds";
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
/** Depth of the landing at the top of a flight that ends against a wall (m). */
const LANDING = 1.0;
/** How far beyond a stair end to look for the space it opens into (m). */
const PROBE = 0.3;

/** A straight flight in a stairs room, climbing to the storey above. */
export interface StairFlight {
  room: RoomDesign;
  storey: number;
  /** Where the steps are (footprint coordinates); also the hole in the slab above. */
  interior: Bounds2D;
  /** The opening the flight leaves in the storey above: the room, less any top landing. */
  opening: Bounds2D;
  climbAxis: Axis;
  /** True if the flight climbs towards +x / +z. */
  ascending: boolean;
  steps: number;
  /** True if the flight ends on a landing inside the room, stepped off sideways. */
  landing: boolean;
  /** The wall at the foot of the flight: the only way in. */
  entry: PlanEdge;
  /** The edge at the top, on the storey above: left open to step off. */
  arrival: PlanEdge;
  /** The spaces on the storey above that you step into at the top (set by linkArrivals). */
  arrivalRooms: RoomDesign[];
}

export const defaultClimb = (room: RoomDesign): Direction =>
  room.depth >= room.width ? "-z" : "+x";

type Probe = (x: number, z: number, storey: number) => number;

/**
 * What lies at a point: 0 outside the house, 2 for a hallway or living space (or free space,
 * which becomes a hallway), 1 for any other room.
 */
function prober(design: HouseDesign, drawn: RoomDesign[]): Probe {
  const { width: W, depth: D } = design.footprint;
  return (x, z, storey) => {
    if (x <= 0 || x >= W || z <= 0 || z >= D) return 0;
    const room = roomsOn(drawn, storey).find((r) => containsPoint(roomRect(r), x, z));
    return !room || ROOM_TYPES[room.type].circulation ? 2 : 1;
  };
}

function flightFor(room: RoomDesign, climb: Direction, landing: boolean, design: HouseDesign) {
  const climbAxis: Axis = climb.endsWith("x") ? "x" : "z";
  const ascending = climb.startsWith("+");
  const alongX = climbAxis === "x";
  const inner = roomInterior(room, design);
  const r = roomRect(room);
  const [i0, i1] = alongX ? [inner.minX, inner.maxX] : [inner.minZ, inner.maxZ];
  const [r0, r1] = alongX ? [r.minX, r.maxX] : [r.minZ, r.maxZ];
  const cut = ascending ? i1 - LANDING : i0 + LANDING;
  const [s0, s1] = landing ? (ascending ? [i0, cut] : [cut, i1]) : [i0, i1];
  const [o0, o1] = landing ? (ascending ? [r0, cut] : [cut, r1]) : [r0, r1];
  const span = (b: Bounds2D, a0: number, a1: number): Bounds2D =>
    alongX ? { ...b, minX: a0, maxX: a1 } : { ...b, minZ: a0, maxZ: a1 };
  const width = alongX ? inner.maxZ - inner.minZ : inner.maxX - inner.minX;
  const steps = Math.ceil(design.storeys[room.storey].height / MAX_RISER - 1e-9);
  const wallAxis: Axis = alongX ? "z" : "x";
  const flight: StairFlight = {
    room, storey: room.storey, climbAxis, ascending, steps, landing,
    interior: span(inner, s0, s1),
    opening: span(r, o0, o1),
    entry: { axis: wallAxis, line: ascending ? r0 : r1 },
    arrival: { axis: wallAxis, line: landing ? cut : ascending ? r1 : r0 },
    arrivalRooms: [],
  };
  const fits = (s1 - s0) / steps >= MIN_GOING && width >= MIN_STAIR_WIDTH;
  return { flight, fits, needed: steps * MIN_GOING + 0.3 + (landing ? LANDING : 0) };
}

/**
 * How well a flight connects: you must be able to get on at the foot and off at the top,
 * best from and into a hallway or living space. A straight arrival beats a landing.
 */
function connection(f: StairFlight, probe: Probe): number {
  const r = roomRect(f.room);
  const alongX = f.climbAxis === "x";
  const mid = alongX ? (r.minZ + r.maxZ) / 2 : (r.minX + r.maxX) / 2;
  const at = (u: number, v: number, storey: number) => (alongX ? probe(u, v, storey) : probe(v, u, storey));
  const out = f.ascending ? 1 : -1;
  const foot = at(f.entry.line - out * PROBE, mid, f.storey);
  let top: number;
  if (f.landing) {
    const u = f.arrival.line + (out * LANDING) / 2;
    const [v0, v1] = alongX ? [r.minZ, r.maxZ] : [r.minX, r.maxX];
    top = Math.max(at(u, v0 - PROBE, f.storey + 1), at(u, v1 + PROBE, f.storey + 1)) - 0.5;
  } else {
    top = at(f.arrival.line + out * PROBE, mid, f.storey + 1);
  }
  return foot > 0 && top > 0 ? foot * 1.01 + top + 10 : foot + top;
}

/**
 * Plans a flight for every stairs room below the top storey. Unless the user fixed the
 * direction, it is chosen so you can step on at the foot and off at the top, from and into
 * hallways where possible. If the top would meet an outside wall, the flight ends on a
 * landing and you step off to the side, as real stairs do.
 */
export function planStairs(drawn: RoomDesign[], design: HouseDesign, log: IssueLog): StairFlight[] {
  const topStorey = design.storeys.length - 1;
  const probe = prober(design, drawn);
  const flights: StairFlight[] = [];

  for (const room of drawn) {
    if (room.type !== "stairs") continue;
    if (room.storey >= topStorey) {
      log.warn(`${room.name} is on the top floor, so it has nowhere to lead.`, room.id);
      continue;
    }
    const preferred = defaultClimb(room);
    const climbs = room.stairClimb ? [room.stairClimb] : [preferred, ...DIRECTIONS.filter((d) => d !== preferred)];
    const options = [false, true].flatMap((landing) => climbs.map((c) => flightFor(room, c, landing, design)));
    // A tight room still gets a working flight (steeper or narrower), with a warning to fix it.
    let fitting = options.filter((o) => o.fits).map((o) => o.flight);
    if (fitting.length === 0) {
      log.warn(
        `${room.name} is too small for comfortable stairs: make it about ${options[0].needed.toFixed(1)} m long ` +
          `and at least ${(MIN_STAIR_WIDTH + 0.3).toFixed(1)} m wide.`,
        room.id,
      );
      fitting = options.map((o) => o.flight);
    }
    flights.push(fitting.reduce((best, f) => (connection(f, probe) > connection(best, probe) ? f : best)));
  }
  return flights;
}

/** Finds where each flight arrives, now that the hallways are known, and reports dead ends. */
export function linkArrivals(flights: StairFlight[], rooms: RoomDesign[], design: HouseDesign, log: IssueLog) {
  for (const f of flights) {
    f.arrivalRooms = roomsOn(rooms, f.storey + 1).filter(
      (o) => !intersects(roomRect(o), f.opening) && edgeContact(roomRect(o), f.arrival, f.opening) >= MIN_CONTACT,
    );
    if (f.arrivalRooms.length === 0) {
      log.error(
        `${f.room.name} leads nowhere: on ${design.storeys[f.storey + 1].name} leave free space (or a hallway) ` +
          "next to the top of the stairs.",
        f.room.id,
      );
    }
  }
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
