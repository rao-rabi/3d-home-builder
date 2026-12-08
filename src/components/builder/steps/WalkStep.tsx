"use client";

import { useHouse } from "@/hooks/useHouse";
import { useDesignStore } from "@/state/design-store";
import { useUiStore } from "@/state/ui-store";
import { IssueList } from "../ui/IssueList";
import { Section } from "../ui/Section";

export function WalkStep() {
  const design = useDesignStore((s) => s.design);
  const startWalk = useUiStore((s) => s.startWalk);
  const { model, issues } = useHouse();

  const count = (type: string) => model.openings.filter((o) => o.type === type).length;
  const roomArea = design.rooms.reduce((sum, r) => sum + r.width * r.depth, 0);
  const facts: [string, string][] = [
    ["Floors", String(design.storeys.length)],
    ["Rooms", String(design.rooms.length)],
    ["Room area", `${roomArea.toFixed(0)} m²`],
    ["Built-up area", `${(design.footprint.width * design.footprint.depth * design.storeys.length).toFixed(0)} m²`],
    ["Doors", String(count("door"))],
    ["Windows", String(count("window"))],
    ["Height", `${model.totalHeight.toFixed(2)} m`],
  ];

  return (
    <div className="space-y-5">
      <Section title="Your house">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
          {facts.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-zinc-500">{label}</dt>
              <dd className="text-right font-medium text-zinc-900">{value}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section
        title="Walk through"
        description="Start outside the front door, walk in, visit every room and take the stairs."
      >
        <button
          type="button"
          onClick={startWalk}
          className="w-full rounded-lg bg-zinc-900 py-2.5 text-sm font-semibold text-white hover:bg-zinc-700"
        >
          Start walkthrough
        </button>
      </Section>

      {issues.length > 0 && (
        <Section title="Things to check">
          <IssueList issues={issues} />
        </Section>
      )}
    </div>
  );
}
