import { create } from "zustand";
import type { RoomType } from "@/catalog/rooms";

export type StepId = "plot" | "house" | "rooms" | "finishes" | "walk";

export const STEP_ORDER: StepId[] = ["plot", "house", "rooms", "finishes", "walk"];

interface UiState {
  step: StepId;
  /** The floor being designed in the Rooms and Finishes steps. */
  activeStorey: number;
  /** Room type chosen for drawing, or null when not drawing. */
  tool: RoomType | null;
  selectedRoomId: string | null;
  walking: boolean;
  pointerLocked: boolean;
  /** A short message shown over the 3D view. */
  notice: string | null;

  setStep: (step: StepId) => void;
  setActiveStorey: (storey: number) => void;
  setTool: (tool: RoomType | null) => void;
  selectRoom: (id: string | null, storey?: number) => void;
  startWalk: () => void;
  stopWalk: () => void;
  setPointerLocked: (locked: boolean) => void;
  notify: (message: string | null) => void;
}

export const useUiStore = create<UiState>()((set) => ({
  step: "plot",
  activeStorey: 0,
  tool: null,
  selectedRoomId: null,
  walking: false,
  pointerLocked: false,
  notice: null,

  setStep: (step) => set({ step, tool: null }),
  setActiveStorey: (activeStorey) => set({ activeStorey, selectedRoomId: null }),
  setTool: (tool) => set({ tool, selectedRoomId: null }),
  selectRoom: (selectedRoomId, storey) =>
    set((s) => ({ selectedRoomId, tool: null, activeStorey: storey ?? s.activeStorey })),
  startWalk: () => set({ walking: true, tool: null }),
  stopWalk: () => set({ walking: false, pointerLocked: false }),
  setPointerLocked: (pointerLocked) => set({ pointerLocked }),
  notify: (notice) => set({ notice }),
}));
