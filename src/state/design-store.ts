import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { ROOM_TYPES } from "@/catalog/rooms";
import type { PaintId } from "@/catalog/finishes";
import type {
  FootprintDesign,
  HouseDesign,
  PlotDesign,
  PlotKind,
  RoomDesign,
  Setbacks,
  SiteDesign,
} from "@/types/design.types";
import { neighbourSides } from "@/engine/geometry/plot";
import { defaultDesign, makeStoreys } from "./defaults";
import { createRoom, type NewRoom } from "./room-factory";
import { sampleRooms } from "./sample";

interface DesignState {
  design: HouseDesign;
  updatePlot: (patch: Partial<Omit<PlotDesign, "setbacks" | "kind">>) => void;
  setPlotKind: (kind: PlotKind) => void;
  updateSetbacks: (patch: Partial<Setbacks>) => void;
  updateFootprint: (patch: Partial<FootprintDesign>) => void;
  setStoreyCount: (count: number) => void;
  setStoreyHeight: (height: number) => void;
  setPlinthHeight: (height: number) => void;
  addRoom: (input: NewRoom) => RoomDesign;
  updateRoom: (id: string, patch: Partial<RoomDesign>) => void;
  removeRoom: (id: string) => void;
  clearStorey: (storey: number) => void;
  setExteriorPaint: (paint: PaintId) => void;
  updateSite: (patch: Partial<SiteDesign>) => void;
  loadSample: () => void;
  reset: () => void;
}

const SIDE_SETBACK = 2;

/** The user's house design, saved in the browser so work survives a reload. */
export const useDesignStore = create<DesignState>()(
  persist(
    (set, get) => {
      const change = (recipe: (d: HouseDesign) => HouseDesign) => set({ design: recipe(get().design) });

      return {
        design: defaultDesign(),

        updatePlot: (patch) => change((d) => ({ ...d, plot: { ...d.plot, ...patch } })),
        setPlotKind: (kind) =>
          change((d) => {
            // Shared walls stand on the boundary; open sides get a normal side setback back.
            const shared = neighbourSides(kind);
            const side = (s: "left" | "right") =>
              shared.includes(s) ? 0 : d.plot.setbacks[s] || SIDE_SETBACK;
            const setbacks = { ...d.plot.setbacks, left: side("left"), right: side("right") };
            // A row house is built wall to wall with both neighbours, so it fills the plot's width.
            const width = kind === "row" ? d.plot.width : d.footprint.width;
            const footprint = { ...d.footprint, width, offsetX: 0 };
            return { ...d, plot: { ...d.plot, kind, setbacks }, footprint };
          }),
        updateSetbacks: (patch) =>
          change((d) => ({ ...d, plot: { ...d.plot, setbacks: { ...d.plot.setbacks, ...patch } } })),
        updateFootprint: (patch) => change((d) => ({ ...d, footprint: { ...d.footprint, ...patch } })),

        setStoreyCount: (count) =>
          change((d) => ({
            ...d,
            storeys: makeStoreys(count, d.storeys[0]?.height),
            rooms: d.rooms.filter((r) => r.storey < count),
          })),
        setStoreyHeight: (height) =>
          change((d) => ({ ...d, storeys: d.storeys.map((s) => ({ ...s, height })) })),
        setPlinthHeight: (plinthHeight) =>
          change((d) => ({ ...d, structure: { ...d.structure, plinthHeight } })),

        addRoom: (input) => {
          const room = createRoom(input, get().design.rooms);
          change((d) => ({ ...d, rooms: [...d.rooms, room] }));
          return room;
        },
        updateRoom: (id, patch) =>
          change((d) => ({
            ...d,
            rooms: d.rooms.map((r) => {
              if (r.id !== id) return r;
              const typeChanged = patch.type && patch.type !== r.type;
              const defaults = typeChanged
                ? { floorFinish: ROOM_TYPES[patch.type!].floor, wallPaint: ROOM_TYPES[patch.type!].paint }
                : {};
              return { ...r, ...defaults, ...patch };
            }),
          })),
        removeRoom: (id) => change((d) => ({ ...d, rooms: d.rooms.filter((r) => r.id !== id) })),
        clearStorey: (storey) =>
          change((d) => ({ ...d, rooms: d.rooms.filter((r) => r.storey !== storey) })),

        setExteriorPaint: (exteriorPaint) => change((d) => ({ ...d, exteriorPaint })),

        updateSite: (patch) => change((d) => ({ ...d, site: { ...d.site, ...patch } })),
        loadSample: () => {
          const base = defaultDesign();
          set({ design: { ...base, plot: get().design.plot, rooms: sampleRooms() } });
        },
        reset: () => set({ design: defaultDesign() }),
      };
    },
    {
      name: "3d-home-builder:design",
      version: 3,
      // Version 1 designs had no plot type (all detached); version 2 had no site.
      migrate: (persisted, version) => {
        const state = persisted as { design: HouseDesign };
        if (version < 2) state.design.plot = { ...state.design.plot, kind: "detached" };
        if (version < 3) state.design.site = defaultDesign().site;
        return state as DesignState;
      },
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ design: state.design }),
      // Restored on the client after the first render, so server and client markup match.
      skipHydration: true,
    },
  ),
);
