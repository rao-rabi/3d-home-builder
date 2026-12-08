"use client";

import type { Issue } from "@/types/model.types";
import { useDesignStore } from "@/state/design-store";
import { useUiStore } from "@/state/ui-store";

/** Design problems, with a link to the room concerned. */
export function IssueList({ issues }: { issues: Issue[] }) {
  const rooms = useDesignStore((s) => s.design.rooms);
  const selectRoom = useUiStore((s) => s.selectRoom);
  const setStep = useUiStore((s) => s.setStep);

  if (issues.length === 0) return null;

  const show = (roomId: string) => {
    const room = rooms.find((r) => r.id === roomId);
    if (!room) return;
    setStep("rooms");
    selectRoom(room.id, room.storey);
  };

  return (
    <ul className="space-y-2">
      {issues.map((issue, i) => (
        <li
          key={`${issue.message}-${i}`}
          className={
            issue.severity === "error"
              ? "rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs leading-5 text-red-800"
              : "rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900"
          }
        >
          {issue.message}
          {issue.roomId && (
            <button type="button" onClick={() => show(issue.roomId!)} className="ml-1 font-semibold underline">
              Show room
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
