"use client";

import type { PlotKind } from "@/types/design.types";
import { useDesignStore } from "@/state/design-store";

const KINDS: { kind: PlotKind; label: string; detail: string; preview: string }[] = [
  { kind: "detached", label: "Detached", detail: "Open on all sides", preview: "▢" },
  { kind: "row", label: "Row house", detail: "Neighbours on both sides", preview: "▦▢▦" },
  { kind: "corner-left", label: "Corner, street on left", detail: "Neighbour on the right", preview: "▢▦" },
  { kind: "corner-right", label: "Corner, street on right", detail: "Neighbour on the left", preview: "▦▢" },
];

/** Where the plot sits: it decides which walls are shared with neighbours and get no windows. */
export function PlotKindPicker() {
  const kind = useDesignStore((s) => s.design.plot.kind);
  const setPlotKind = useDesignStore((s) => s.setPlotKind);

  return (
    <div className="grid grid-cols-2 gap-2">
      {KINDS.map((option) => (
        <button
          key={option.kind}
          type="button"
          aria-pressed={kind === option.kind}
          onClick={() => setPlotKind(option.kind)}
          className={`rounded-md border px-2.5 py-2 text-left ${
            kind === option.kind ? "border-zinc-900 ring-1 ring-zinc-900" : "border-zinc-200 hover:border-zinc-400"
          }`}
        >
          <span className="block font-mono text-sm tracking-widest text-zinc-500">{option.preview}</span>
          <span className="mt-1 block text-xs font-semibold text-zinc-900">{option.label}</span>
          <span className="block text-[11px] text-zinc-500">{option.detail}</span>
        </button>
      ))}
    </div>
  );
}
