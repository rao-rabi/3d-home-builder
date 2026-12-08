"use client";

import { useHouse } from "@/hooks/useHouse";
import { MAX_STOREYS } from "@/state/defaults";
import { useDesignStore } from "@/state/design-store";
import { IssueList } from "../ui/IssueList";
import { NumberField } from "../ui/NumberField";
import { Section } from "../ui/Section";
import { SiteSection } from "./SiteSection";

export function HouseStep() {
  const design = useDesignStore((s) => s.design);
  const updateFootprint = useDesignStore((s) => s.updateFootprint);
  const setStoreyCount = useDesignStore((s) => s.setStoreyCount);
  const setStoreyHeight = useDesignStore((s) => s.setStoreyHeight);
  const setPlinthHeight = useDesignStore((s) => s.setPlinthHeight);
  const { issues } = useHouse();
  const { footprint, storeys, structure } = design;

  const changeFloors = (count: number) => {
    const lost = design.rooms.filter((r) => r.storey >= count).length;
    if (lost > 0 && !window.confirm(`This removes ${lost} room(s) on the floors you are dropping. Continue?`)) return;
    setStoreyCount(count);
  };

  return (
    <div className="space-y-5">
      <Section title="House outline" description="The outer size of the house. Rooms are drawn inside it.">
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Width" value={footprint.width} min={4} max={40} step={0.5} onChange={(width) => updateFootprint({ width })} />
          <NumberField label="Depth" value={footprint.depth} min={4} max={40} step={0.5} onChange={(depth) => updateFootprint({ depth })} />
          <NumberField label="Move right / left" value={footprint.offsetX} min={-30} max={30} step={0.5} onChange={(offsetX) => updateFootprint({ offsetX })} />
          <NumberField label="Move back from street" value={-footprint.offsetZ} min={0} max={60} step={0.5} onChange={(v) => updateFootprint({ offsetZ: -v })} />
        </div>
      </Section>

      <Section title="Floors">
        <div className="flex rounded-lg bg-zinc-100 p-1">
          {Array.from({ length: MAX_STOREYS }, (_, i) => i + 1).map((count) => (
            <button
              key={count}
              type="button"
              aria-pressed={storeys.length === count}
              onClick={() => changeFloors(count)}
              className={
                storeys.length === count
                  ? "flex-1 rounded-md bg-white py-1.5 text-xs font-semibold text-zinc-900 shadow-sm"
                  : "flex-1 rounded-md py-1.5 text-xs text-zinc-600 hover:text-zinc-900"
              }
            >
              {count === 1 ? "1 floor" : `${count} floors`}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Floor-to-floor height" value={storeys[0].height} min={2.7} max={4.5} step={0.05} onChange={setStoreyHeight} />
          <NumberField label="Plinth above ground" value={structure.plinthHeight} min={0.15} max={1.2} step={0.05} onChange={setPlinthHeight} />
        </div>
      </Section>

      <SiteSection />

      <IssueList issues={issues.filter((i) => !i.roomId)} />
    </div>
  );
}
