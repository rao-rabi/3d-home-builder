"use client";

import { boundsSize } from "@/engine/geometry/bounds";
import { getBuildableBounds } from "@/engine/geometry/plot";
import { useDesignStore } from "@/state/design-store";
import { NumberField } from "../ui/NumberField";
import { Section } from "../ui/Section";
import { PlotKindPicker } from "./PlotKindPicker";

const SETBACK_FIELDS = [
  ["front", "Front (street)"],
  ["rear", "Rear"],
  ["left", "Left side"],
  ["right", "Right side"],
] as const;

export function PlotStep() {
  const plot = useDesignStore((s) => s.design.plot);
  const updatePlot = useDesignStore((s) => s.updatePlot);
  const updateSetbacks = useDesignStore((s) => s.updateSetbacks);
  const buildable = getBuildableBounds(plot);
  const size = buildable && boundsSize(buildable);

  return (
    <div className="space-y-5">
      <Section
        title="Plot type"
        description="Walls shared with a neighbour get no windows. A corner plot gets windows on its side street."
      >
        <PlotKindPicker />
      </Section>

      <Section title="Plot size" description="The land you are building on. The street is at the front.">
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Width" value={plot.width} min={8} max={100} step={0.5} onChange={(width) => updatePlot({ width })} />
          <NumberField label="Depth" value={plot.depth} min={8} max={100} step={0.5} onChange={(depth) => updatePlot({ depth })} />
        </div>
        <p className="text-xs text-zinc-500">Area: {(plot.width * plot.depth).toFixed(0)} m²</p>
      </Section>

      <Section title="Setbacks" description="How far the house must stay from each boundary, as local rules require.">
        <div className="grid grid-cols-2 gap-3">
          {SETBACK_FIELDS.map(([key, label]) => (
            <NumberField
              key={key}
              label={label}
              value={plot.setbacks[key]}
              min={0}
              max={20}
              step={0.5}
              onChange={(v) => updateSetbacks({ [key]: v })}
            />
          ))}
        </div>
        <p className={`text-xs ${size ? "text-zinc-500" : "text-red-700"}`}>
          {size
            ? `Buildable area (dashed line): ${size.width} × ${size.depth} m`
            : "These setbacks leave no space to build."}
        </p>
      </Section>
    </div>
  );
}
