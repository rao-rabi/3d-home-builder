import type { FloorFinishId, PaintId } from "./finishes";

export interface WindowRule {
  width: number;
  height: number;
  /** Height of the window's bottom above the floor (m). */
  sill: number;
}

export interface RoomTypeSpec {
  label: string;
  /** Colour of the room on the plan. */
  color: string;
  /** Circulation spaces (hallways, living areas, stairs) are what other rooms open onto. */
  circulation: boolean;
  /** Bedrooms are preferred as the neighbour a washroom opens onto (en-suite). */
  sleeping: boolean;
  floor: FloorFinishId;
  paint: PaintId;
  /** Window on the room's longest outside wall, or null for none. */
  window: WindowRule | null;
  doorWidth: number;
}

const BEDROOM_WINDOW: WindowRule = { width: 1.5, height: 1.2, sill: 0.9 };

export const ROOM_TYPES = {
  living: {
    label: "Living room",
    color: "#f2b134",
    circulation: true,
    sleeping: false,
    floor: "marble-white",
    paint: "ivory",
    window: { width: 2.0, height: 1.5, sill: 0.6 },
    doorWidth: 0.9,
  },
  dining: {
    label: "Dining room",
    color: "#e8875b",
    circulation: true,
    sleeping: false,
    floor: "marble-beige",
    paint: "sand",
    window: { width: 1.5, height: 1.2, sill: 0.9 },
    doorWidth: 0.9,
  },
  kitchen: {
    label: "Kitchen",
    color: "#d9534f",
    circulation: false,
    sleeping: false,
    floor: "tile-white",
    paint: "white",
    window: { width: 1.2, height: 1.0, sill: 1.05 },
    doorWidth: 0.9,
  },
  bedroom: {
    label: "Bedroom",
    color: "#5b8def",
    circulation: false,
    sleeping: true,
    floor: "wood-oak",
    paint: "sage",
    window: BEDROOM_WINDOW,
    doorWidth: 0.9,
  },
  master: {
    label: "Master bedroom",
    color: "#3d6bd6",
    circulation: false,
    sleeping: true,
    floor: "wood-walnut",
    paint: "sky",
    window: { width: 1.8, height: 1.2, sill: 0.9 },
    doorWidth: 0.9,
  },
  guest: {
    label: "Guest room",
    color: "#7ea8f2",
    circulation: false,
    sleeping: true,
    floor: "wood-oak",
    paint: "lavender",
    window: BEDROOM_WINDOW,
    doorWidth: 0.9,
  },
  washroom: {
    label: "Washroom",
    color: "#3fb5a8",
    circulation: false,
    sleeping: false,
    floor: "tile-slate",
    paint: "white",
    window: { width: 0.6, height: 0.6, sill: 1.5 },
    doorWidth: 0.75,
  },
  study: {
    label: "Study",
    color: "#9a6fd6",
    circulation: false,
    sleeping: false,
    floor: "wood-oak",
    paint: "mint",
    window: { width: 1.2, height: 1.2, sill: 0.9 },
    doorWidth: 0.9,
  },
  hallway: {
    label: "Hallway",
    color: "#9ca3af",
    circulation: true,
    sleeping: false,
    floor: "terrazzo-light",
    paint: "white",
    window: { width: 1.0, height: 1.2, sill: 0.9 },
    doorWidth: 0.9,
  },
  stairs: {
    label: "Stairs",
    color: "#5f6672",
    circulation: true,
    sleeping: false,
    floor: "terrazzo-light",
    paint: "white",
    window: { width: 1.0, height: 1.2, sill: 1.2 },
    doorWidth: 0.9,
  },
  store: {
    label: "Store",
    color: "#a9825f",
    circulation: false,
    sleeping: false,
    floor: "concrete-polished",
    paint: "white",
    window: null,
    doorWidth: 0.8,
  },
  laundry: {
    label: "Laundry",
    color: "#4aa3d4",
    circulation: false,
    sleeping: false,
    floor: "tile-white",
    paint: "white",
    window: { width: 0.9, height: 0.9, sill: 1.2 },
    doorWidth: 0.8,
  },
} as const satisfies Record<string, RoomTypeSpec>;

export type RoomType = keyof typeof ROOM_TYPES;

export const ROOM_TYPE_IDS = Object.keys(ROOM_TYPES) as RoomType[];

export const roomSpec = (type: RoomType): RoomTypeSpec => ROOM_TYPES[type];
