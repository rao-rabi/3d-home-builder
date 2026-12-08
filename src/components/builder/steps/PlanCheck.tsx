"use client";

import type { Issue } from "@/types/model.types";
import type { RoomDesign } from "@/types/design.types";
import { IssueList } from "../ui/IssueList";
import { Section } from "../ui/Section";

interface PlanCheckProps {
  issues: Issue[];
  rooms: RoomDesign[];
  storey: number;
}

/**
 * Whether the plan works as a real house: a front door, every room reachable, stairs that
 * lead somewhere. Shows this floor's problems and the whole-house ones, errors first.
 */
export function PlanCheck({ issues, rooms, storey }: PlanCheckProps) {
  const storeyOf = (i: Issue) => rooms.find((r) => r.id === i.roomId)?.storey;
  const here = issues.filter((i) => !i.roomId || storeyOf(i) === storey);
  const elsewhere = issues.length - here.length;
  const sorted = [...here].sort((a, b) => Number(b.severity === "error") - Number(a.severity === "error"));

  return (
    <Section title="Plan check">
      {issues.length === 0 ? (
        <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs leading-5 text-emerald-900">
          The house works: there is a front door, every room can be reached and the stairs connect the floors.
          Space left between rooms becomes a hallway automatically.
        </p>
      ) : (
        <IssueList issues={sorted} />
      )}
      {elsewhere > 0 && <p className="text-xs text-zinc-500">{elsewhere} more problem(s) on other floors.</p>}
    </Section>
  );
}
