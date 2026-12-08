"use client";

import { useShallow } from "zustand/react/shallow";
import { ROOM_TYPES } from "@/catalog/rooms";
import { roomsOn } from "@/engine/layout/rooms";
import { useDesignStore } from "@/state/design-store";
import { useUiStore } from "@/state/ui-store";
import { FloorFinishPicker, PaintPicker } from "../ui/FinishPickers";
import { FloorTabs } from "../ui/FloorTabs";
import { Section } from "../ui/Section";

export function FinishesStep() {
  const rooms = useDesignStore((s) => s.design.rooms);
  const exteriorPaint = useDesignStore((s) => s.design.exteriorPaint);
  const updateRoom = useDesignStore((s) => s.updateRoom);
  const setExteriorPaint = useDesignStore((s) => s.setExteriorPaint);
  const { activeStorey, selectedRoomId, selectRoom } = useUiStore(
    useShallow((s) => ({ activeStorey: s.activeStorey, selectedRoomId: s.selectedRoomId, selectRoom: s.selectRoom })),
  );
  const onFloor = roomsOn(rooms, activeStorey);

  return (
    <div className="space-y-5">
      <Section title="Outside walls" description="Paint colour of the house exterior.">
        <PaintPicker value={exteriorPaint} onChange={setExteriorPaint} />
      </Section>

      <FloorTabs />

      {onFloor.length === 0 && <p className="text-xs text-zinc-500">Add rooms to this floor first.</p>}

      {onFloor.map((room) => {
        const open = room.id === selectedRoomId;
        return (
          <div key={room.id} className={`rounded-lg border ${open ? "border-zinc-900" : "border-zinc-200"}`}>
            <button
              type="button"
              onClick={() => selectRoom(open ? null : room.id, activeStorey)}
              aria-expanded={open}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm"
            >
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: ROOM_TYPES[room.type].color }} />
              <span className="flex-1 font-medium text-zinc-900">{room.name}</span>
              <span className="text-xs text-zinc-400">{open ? "Close" : "Edit"}</span>
            </button>
            {open && (
              <div className="space-y-3 border-t border-zinc-100 px-3 pb-3 pt-2">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-zinc-600">Floor</p>
                  <FloorFinishPicker value={room.floorFinish} onChange={(floorFinish) => updateRoom(room.id, { floorFinish })} />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-zinc-600">Wall paint</p>
                  <PaintPicker value={room.wallPaint} onChange={(wallPaint) => updateRoom(room.id, { wallPaint })} />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
