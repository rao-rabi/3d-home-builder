import type { Bounds2D } from "@/types/geometry.types";
import type { HouseDesign, RoomDesign } from "@/types/design.types";
import { ROOM_TYPES } from "@/catalog/rooms";
import { area, edgeContact, insetBounds, near, rect } from "@/engine/geometry/bounds";
import { subtractRects } from "@/engine/geometry/rects";
import type { IssueLog } from "@/engine/issues";
import { roomRect } from "./rooms";

/** Narrowest space (m) a person can walk through; anything thinner is a gap, not a corridor. */
export const MIN_PASSAGE = 0.9;
const MIN_OPEN_AREA = 0.8;

const touching = (a: Bounds2D, b: Bounds2D) =>
  edgeContact(a, { axis: "x", line: a.minZ }, b) > 0.01 ||
  edgeContact(a, { axis: "x", line: a.maxZ }, b) > 0.01 ||
  edgeContact(a, { axis: "z", line: a.minX }, b) > 0.01 ||
  edgeContact(a, { axis: "z", line: a.maxX }, b) > 0.01;

/** Groups rectangles that touch along an edge into connected areas. */
function components(rects: Bounds2D[]): Bounds2D[][] {
  const groups: Bounds2D[][] = [];
  const left = [...rects];
  while (left.length) {
    const group = [left.pop()!];
    for (let i = 0; i < group.length; i++) {
      for (let j = left.length - 1; j >= 0; j--) {
        if (touching(group[i], left[j])) group.push(...left.splice(j, 1));
      }
    }
    groups.push(group);
  }
  return groups;
}

function nameFor(group: Bounds2D[], storey: number, depth: number, count: number): string {
  if (storey === 0 && group.some((r) => near(r.maxZ, depth))) return "Entrance hall";
  const roomy = group.some((r) => Math.min(r.maxX - r.minX, r.maxZ - r.minZ) >= 2.5);
  return `${roomy ? "Open area" : "Corridor"}${count > 0 ? ` ${count + 1}` : ""}`;
}

/**
 * The space on one storey that no room covers (nor a stair opening from below), made into
 * hallways so it can be walked through instead of being walled in. Each connected area is
 * one space: its rectangles share an id. Strips too narrow to walk through are reported.
 */
export function openAreas(
  design: HouseDesign,
  storey: number,
  rooms: RoomDesign[],
  stairOpenings: Bounds2D[],
  log: IssueLog,
): RoomDesign[] {
  const { width: W, depth: D } = design.footprint;
  const taken = [...rooms.map(roomRect), ...stairOpenings];
  if (taken.length === 0) return [];
  const hallway = ROOM_TYPES.hallway;
  const result: RoomDesign[] = [];
  let named = 0;
  let gaps = 0;

  for (const group of components(subtractRects(rect(0, 0, W, D), taken))) {
    const usable = group.some((r) => Math.min(r.maxX - r.minX, r.maxZ - r.minZ) >= MIN_PASSAGE);
    if (!usable || group.reduce((sum, r) => sum + area(r), 0) < MIN_OPEN_AREA) {
      gaps++;
      continue;
    }
    const name = nameFor(group, storey, D, named++);
    const id = `open-${storey}-${named}`;
    for (const r of group) {
      result.push({
        id, name, storey, generated: true, type: "hallway",
        x: r.minX, z: r.minZ, width: r.maxX - r.minX, depth: r.maxZ - r.minZ,
        floorFinish: hallway.floor, wallPaint: hallway.paint,
      });
    }
  }
  if (gaps > 0) {
    log.warn(
      `${design.storeys[storey].name}: ${gaps} gap(s) between rooms are too small to walk through ` +
        `(under ${MIN_PASSAGE} m), so they are closed off. Widen them into a corridor or move the rooms together.`,
    );
  }
  return result;
}

/**
 * The floor of an open area piece: its rectangle inside the outer walls, less the walls of
 * the rooms around it. Pieces of the same area are not cut apart, so the floor runs on.
 */
export function openAreaFloor(piece: RoomDesign, others: RoomDesign[], design: HouseDesign): Bounds2D[] {
  const s = design.structure;
  const outer = s.exteriorWallThickness + s.plasterThickness;
  const inner = s.interiorWallThickness / 2 + s.plasterThickness;
  const { width: W, depth: D } = design.footprint;
  const inside = insetBounds(rect(0, 0, W, D), outer);
  const r = roomRect(piece);
  const clipped = {
    minX: Math.max(r.minX, inside.minX),
    maxX: Math.min(r.maxX, inside.maxX),
    minZ: Math.max(r.minZ, inside.minZ),
    maxZ: Math.min(r.maxZ, inside.maxZ),
  };
  const walls = others.filter((o) => o.id !== piece.id).map((o) => insetBounds(roomRect(o), -inner));
  return subtractRects(clipped, walls);
}
