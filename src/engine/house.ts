import type { Point2 } from "@/types/geometry.types";
import type { HouseDesign, RoomDesign } from "@/types/design.types";
import type { BoxElement, GenerateResult, OpeningModel } from "@/types/model.types";
import { intersects } from "@/engine/geometry/bounds";
import { IssueLog } from "./issues";
import { placeFootprint } from "./layout/footprint";
import { acceptedRooms, roomRect, roomsOn } from "./layout/rooms";
import { openAreas } from "./layout/openAreas";
import { wallSegments, type PlanEdge, type StairVoid, type WallSegment } from "./layout/segments";
import { planOpenings, type PlannedOpening } from "./layout/openings";
import { storeyDatums, type StoreyDatum } from "./construction/levels";
import { linkArrivals, planStairs, stairSteps, type StairFlight } from "./construction/stairs";
import { layoutColumns } from "./construction/columns";
import { buildWall, planOpening } from "./construction/walls";
import { frameElements } from "./construction/frame";
import { parapet } from "./construction/roof";
import { siteLayout } from "./site/site";
import { walkData } from "./walk/walkData";

interface StoreyPlan {
  datum: StoreyDatum;
  segments: WallSegment[];
  openings: PlannedOpening[];
}

/** The stair openings reaching up into a storey, with a warning for rooms drawn over them. */
function voidsOn(storey: number, flights: StairFlight[], rooms: RoomDesign[], log: IssueLog): StairVoid[] {
  return flights
    .filter((f) => f.storey === storey - 1)
    .map((f) => {
      const rect = f.opening;
      for (const room of roomsOn(rooms, storey)) {
        if (intersects(roomRect(room), rect)) {
          log.warn(`${room.name} is drawn over the opening of ${f.room.name}; leave that area empty.`, room.id);
        }
      }
      return { rect, arrival: f.arrival };
    });
}

function planStorey(
  design: HouseDesign,
  datum: StoreyDatum,
  rooms: RoomDesign[],
  flights: StairFlight[],
  log: IssueLog,
): StoreyPlan {
  const { width: W, depth: D } = design.footprint;
  const onStorey = roomsOn(rooms, datum.index).filter(
    (room) => !flights.some((f) => f.storey === datum.index - 1 && intersects(f.opening, roomRect(room))),
  );
  const segments = wallSegments(onStorey, voidsOn(datum.index, flights, rooms, log), W, D);
  const stairEntries = new Map<string, PlanEdge>(
    flights.filter((f) => f.storey === datum.index).map((f) => [f.room.id, f.entry]),
  );
  const below = flights.filter((f) => f.storey === datum.index - 1);
  if (datum.index > 0 && onStorey.length > 0 && below.length === 0) {
    log.error(`No stairs lead up to ${datum.name}. Add a Stairs room on the floor below.`);
  }
  const openings = planOpenings({
    storey: datum.index,
    segments,
    rooms: onStorey,
    design,
    clearHeight: datum.ceiling - datum.floorLevel,
    stairEntries,
    arrivalRooms: [...new Set(below.flatMap((f) => f.arrivalRooms))],
    log,
  });
  return { datum, segments, openings };
}

/** Columns that suit every storey: at every interior wall end, clear of every opening. */
function placeColumns(design: HouseDesign, plans: StoreyPlan[], origin: Point2, log: IssueLog): Point2[] {
  const anchors = plans.flatMap((p) =>
    p.segments
      .filter((s) => !s.exterior)
      .flatMap((s): Point2[] =>
        s.axis === "x" ? [[s.start, s.line], [s.end, s.line]] : [[s.line, s.start], [s.line, s.end]],
      ),
  );
  const layout = layoutColumns({
    width: design.footprint.width,
    depth: design.footprint.depth,
    columnSize: design.structure.columnSize,
    maxSpacing: design.structure.maxColumnSpacing,
    anchors,
    openings: plans.flatMap((p) => p.openings.map((o) => planOpening(o, design))),
  });
  if (layout.dropped > 0) {
    log.warn(`${layout.dropped} column(s) had no room between openings; move a door or window apart.`);
  }
  return layout.columns.map(([x, z]): Point2 => [origin[0] + x, origin[1] + z]);
}

/**
 * Turns the user's design into a buildable house model:
 * place the outline → accept the rooms → plan stairs → per storey derive walls and choose
 * openings → place columns → build the frame, walls and stairs → prepare the walkthrough.
 */
export function generateHouse(design: HouseDesign): GenerateResult {
  const log = new IssueLog();
  const footprint = placeFootprint(design, log);
  const origin: Point2 = [footprint.minX, footprint.minZ];
  const datums = storeyDatums(design);
  const drawn = acceptedRooms(design, log);
  if (drawn.length === 0) log.warn("No rooms yet. Draw your rooms in the Rooms step.");
  const flights = planStairs(drawn, design, log);
  const open = datums.flatMap((d) => {
    const stairsBelow = flights.filter((f) => f.storey === d.index - 1).map((f) => f.opening);
    return openAreas(design, d.index, roomsOn(drawn, d.index), stairsBelow, log);
  });
  const rooms = [...drawn, ...open];
  linkArrivals(flights, rooms, design, log);

  const plans = datums.map((d) => planStorey(design, d, rooms, flights, log));
  const columns = placeColumns(design, plans, origin, log);

  const elements: BoxElement[] = frameElements({ design, footprint, origin, datums, columns, rooms, flights });
  const openings: OpeningModel[] = [];
  for (const plan of plans) {
    for (const segment of plan.segments) {
      const mine = plan.openings.filter((o) => o.segment === segment);
      const built = buildWall(segment, mine, { design, datum: plan.datum, origin });
      elements.push(...built.elements);
      openings.push(...built.openings);
    }
  }
  const heights = design.storeys.map((s) => s.height);
  for (const f of flights) elements.push(...stairSteps(f, datums[f.storey], heights[f.storey], origin));

  const top = datums[datums.length - 1];
  if (top) elements.push(...parapet(design, footprint, top));
  const entrance = openings.find((o) => o.main);
  const site = siteLayout({ design, house: footprint, entrance, floorLevel: datums[0]?.floorLevel ?? 0, log });
  elements.push(...site.elements);
  openings.push(...site.openings);

  return {
    model: {
      footprint,
      levels: datums.map((d) => ({ name: d.name, floorLevel: d.floorLevel })),
      elements,
      openings,
      openAreas: open,
      walk: walkData({
        elements, datums, footprint, origin, flights,
        storeyHeights: heights,
        siteSurfaces: site.surfaces,
        start: site.start,
      }),
      totalHeight: top?.top ?? 0,
    },
    issues: log.items,
  };
}

