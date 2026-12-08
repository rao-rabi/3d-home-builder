"use client";

import { ROOM_TYPES, ROOM_TYPE_IDS } from "@/catalog/rooms";
import { useUiStore } from "@/state/ui-store";

/** Room types to draw. Picking one turns the floor into a drawing surface. */
export function RoomPalette() {
  const tool = useUiStore((s) => s.tool);
  const setTool = useUiStore((s) => s.setTool);

  return (
    <div className="grid grid-cols-2 gap-1.5">
      {ROOM_TYPE_IDS.map((type) => (
        <button
          key={type}
          type="button"
          aria-pressed={tool === type}
          onClick={() => setTool(tool === type ? null : type)}
          className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-left text-xs ${
            tool === type
              ? "border-zinc-900 bg-zinc-900 text-white"
              : "border-zinc-200 text-zinc-800 hover:border-zinc-400"
          }`}
        >
          <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: ROOM_TYPES[type].color }} />
          {ROOM_TYPES[type].label}
        </button>
      ))}
    </div>
  );
}
