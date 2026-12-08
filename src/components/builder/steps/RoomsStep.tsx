"use client";

import { useShallow } from "zustand/react/shallow";
import { ROOM_TYPES } from "@/catalog/rooms";
import { roomsOn } from "@/engine/layout/rooms";
import { useHouse } from "@/hooks/useHouse";
import { useDesignStore } from "@/state/design-store";
import { useUiStore } from "@/state/ui-store";
import { FloorTabs } from "../ui/FloorTabs";
import { Section } from "../ui/Section";
import { PlanCheck } from "./PlanCheck";
import { RoomEditor } from "./RoomEditor";
import { RoomPalette } from "./RoomPalette";

export function RoomsStep() {
  const rooms = useDesignStore((s) => s.design.rooms);
  const loadSample = useDesignStore((s) => s.loadSample);
  const clearStorey = useDesignStore((s) => s.clearStorey);
  const { activeStorey, selectedRoomId, selectRoom } = useUiStore(
    useShallow((s) => ({ activeStorey: s.activeStorey, selectedRoomId: s.selectedRoomId, selectRoom: s.selectRoom })),
  );
  const { issues } = useHouse();

  const onFloor = roomsOn(rooms, activeStorey);
  const selected = onFloor.find((r) => r.id === selectedRoomId);

  const replaceWithSample = () => {
    if (rooms.length === 0 || window.confirm("Replace all your rooms with the sample layout?")) loadSample();
  };

  return (
    <div className="space-y-5">
      <FloorTabs />
      <PlanCheck issues={issues} rooms={rooms} storey={activeStorey} />

      <Section
        title="Add a room"
        description="Pick a type, then drag on the floor in the 3D view. Walls, doors and windows are added for you. Leave space between rooms for hallways: it is filled in automatically."
      >
        <RoomPalette />
      </Section>

      <Section title={`Rooms on this floor (${onFloor.length})`}>
        {selected && <RoomEditor key={selected.id} room={selected} />}
        {onFloor.length === 0 ? (
          <p className="text-xs text-zinc-500">No rooms yet on this floor.</p>
        ) : (
          <ul className="space-y-1">
            {onFloor.map((room) => (
              <li key={room.id}>
                <button
                  type="button"
                  onClick={() => selectRoom(room.id, activeStorey)}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-zinc-100 ${room.id === selectedRoomId ? "bg-zinc-100 font-semibold" : ""}`}
                >
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: ROOM_TYPES[room.type].color }} />
                  <span className="flex-1 truncate text-zinc-900">{room.name}</span>
                  <span className="text-zinc-500">
                    {room.width} × {room.depth} m
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <div className="flex justify-between text-xs">
        <button type="button" onClick={replaceWithSample} className="font-medium text-zinc-700 underline hover:text-zinc-900">
          Load sample house
        </button>
        {onFloor.length > 0 && (
          <button
            type="button"
            onClick={() => window.confirm("Remove every room on this floor?") && clearStorey(activeStorey)}
            className="text-red-700 hover:text-red-900"
          >
            Clear this floor
          </button>
        )}
      </div>
    </div>
  );
}
