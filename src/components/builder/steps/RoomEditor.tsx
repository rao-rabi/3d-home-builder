"use client";

import { ROOM_TYPES, ROOM_TYPE_IDS, type RoomType } from "@/catalog/rooms";
import type { Direction } from "@/types/geometry.types";
import type { RoomDesign } from "@/types/design.types";
import { useDesignStore } from "@/state/design-store";
import { useUiStore } from "@/state/ui-store";
import { NumberField } from "../ui/NumberField";

const CLIMB_OPTIONS: [Direction | "auto", string][] = [
  ["auto", "Automatic (bottom step by the hallway)"],
  ["-z", "Up towards the rear"],
  ["+z", "Up towards the front"],
  ["+x", "Up towards the right"],
  ["-x", "Up towards the left"],
];

const selectClass =
  "w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none";

/** Name, type, position and size of the selected room. */
export function RoomEditor({ room }: { room: RoomDesign }) {
  const { width: W, depth: D } = useDesignStore((s) => s.design.footprint);
  const updateRoom = useDesignStore((s) => s.updateRoom);
  const removeRoom = useDesignStore((s) => s.removeRoom);
  const selectRoom = useUiStore((s) => s.selectRoom);
  const update = (patch: Partial<RoomDesign>) => updateRoom(room.id, patch);

  return (
    <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
      <div className="flex items-center gap-2">
        <span className="h-3 w-3 rounded-sm" style={{ background: ROOM_TYPES[room.type].color }} />
        <input
          aria-label="Room name"
          value={room.name}
          onChange={(e) => update({ name: e.target.value })}
          className="flex-1 rounded-md border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold text-zinc-900 hover:border-zinc-300 focus:border-zinc-900 focus:bg-white focus:outline-none"
        />
      </div>

      <label className="block space-y-1">
        <span className="text-xs font-medium text-zinc-600">Room type</span>
        <select value={room.type} onChange={(e) => update({ type: e.target.value as RoomType })} className={selectClass}>
          {ROOM_TYPE_IDS.map((type) => (
            <option key={type} value={type}>
              {ROOM_TYPES[type].label}
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-2">
        <NumberField label="From left" value={room.x} min={0} max={W - 1} step={0.05} onChange={(x) => update({ x })} />
        <NumberField label="From rear" value={room.z} min={0} max={D - 1} step={0.05} onChange={(z) => update({ z })} />
        <NumberField label="Width" value={room.width} min={1} max={W} step={0.05} onChange={(width) => update({ width })} />
        <NumberField label="Depth" value={room.depth} min={1} max={D} step={0.05} onChange={(depth) => update({ depth })} />
      </div>

      {room.type === "stairs" && (
        <label className="block space-y-1">
          <span className="text-xs font-medium text-zinc-600">Direction</span>
          <select
            value={room.stairClimb ?? "auto"}
            onChange={(e) => {
              const value = e.target.value as Direction | "auto";
              update({ stairClimb: value === "auto" ? undefined : value });
            }}
            className={selectClass}
          >
            {CLIMB_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="flex justify-between pt-1">
        <button type="button" onClick={() => selectRoom(null)} className="text-xs text-zinc-600 hover:text-zinc-900">
          Done
        </button>
        <button
          type="button"
          onClick={() => {
            removeRoom(room.id);
            selectRoom(null);
          }}
          className="text-xs font-medium text-red-700 hover:text-red-900"
        >
          Delete room
        </button>
      </div>
    </div>
  );
}
