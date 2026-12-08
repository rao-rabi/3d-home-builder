"use client";

import type { ParkingSide } from "@/types/design.types";
import { useDesignStore } from "@/state/design-store";
import { Section } from "../ui/Section";

const PARKING: [ParkingSide, string][] = [
  ["left", "Left of the door"],
  ["right", "Right of the door"],
  ["none", "No parking"],
];

const segment = (active: boolean) =>
  active
    ? "flex-1 rounded-md bg-white py-1.5 text-xs font-semibold text-zinc-900 shadow-sm"
    : "flex-1 rounded-md py-1.5 text-xs text-zinc-600 hover:text-zinc-900";

/** The boundary wall with its main gate, and where the car is parked. */
export function SiteSection() {
  const site = useDesignStore((s) => s.design.site);
  const updateSite = useDesignStore((s) => s.updateSite);

  return (
    <Section
      title="Outside"
      description="A path and steps always lead from the street to the front door. Parking needs a front setback of at least 5 m."
    >
      <label className="flex items-center gap-2 text-sm text-zinc-800">
        <input
          type="checkbox"
          checked={site.boundaryWall}
          onChange={(e) => updateSite({ boundaryWall: e.target.checked })}
          className="h-4 w-4 accent-zinc-900"
        />
        Boundary wall with main gate
      </label>
      <div className="space-y-1">
        <span className="text-xs font-medium text-zinc-600">Car parking</span>
        <div className="flex rounded-lg bg-zinc-100 p-1">
          {PARKING.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={site.parking === value}
              onClick={() => updateSite({ parking: value })}
              className={segment(site.parking === value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </Section>
  );
}
