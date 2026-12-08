"use client";

import { useDesignStore } from "@/state/design-store";
import { useUiStore } from "@/state/ui-store";

/** Switches the floor being designed. */
export function FloorTabs() {
  const storeys = useDesignStore((s) => s.design.storeys);
  const activeStorey = useUiStore((s) => s.activeStorey);
  const setActiveStorey = useUiStore((s) => s.setActiveStorey);

  return (
    <div role="tablist" aria-label="Floor" className="flex rounded-lg bg-zinc-100 p-1">
      {storeys.map((storey, i) => (
        <button
          key={storey.name}
          type="button"
          role="tab"
          aria-selected={activeStorey === i}
          onClick={() => setActiveStorey(i)}
          className={
            activeStorey === i
              ? "flex-1 rounded-md bg-white px-2 py-1.5 text-xs font-semibold text-zinc-900 shadow-sm"
              : "flex-1 rounded-md px-2 py-1.5 text-xs text-zinc-600 hover:text-zinc-900"
          }
        >
          {storey.name}
        </button>
      ))}
    </div>
  );
}
