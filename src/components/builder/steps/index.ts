import type { ComponentType } from "react";
import type { StepId } from "@/state/ui-store";
import { FinishesStep } from "./FinishesStep";
import { HouseStep } from "./HouseStep";
import { PlotStep } from "./PlotStep";
import { RoomsStep } from "./RoomsStep";
import { WalkStep } from "./WalkStep";

export interface StepDefinition {
  title: string;
  intro: string;
  Panel: ComponentType;
}

export const STEPS: Record<StepId, StepDefinition> = {
  plot: {
    title: "Plot",
    intro: "Start with your land: its size and how far the house must stay from the edges.",
    Panel: PlotStep,
  },
  house: {
    title: "House",
    intro: "Set the outline of the house and how many floors it has.",
    Panel: HouseStep,
  },
  rooms: {
    title: "Rooms",
    intro: "Place every room yourself: living room, kitchen, bedrooms, washrooms, stairs and more.",
    Panel: RoomsStep,
  },
  finishes: {
    title: "Finishes",
    intro: "Choose each room's floor (marble, terrazzo, wood, tiles) and its wall paint.",
    Panel: FinishesStep,
  },
  walk: {
    title: "Walk through",
    intro: "Check the summary, then walk through your house in first person.",
    Panel: WalkStep,
  },
};
