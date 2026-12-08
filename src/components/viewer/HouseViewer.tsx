"use client";

import { Canvas } from "@react-three/fiber";
import { useShallow } from "zustand/react/shallow";
import { ACESFilmicToneMapping, PCFShadowMap, SRGBColorSpace } from "three";
import type { Point2 } from "@/types/geometry.types";
import { boundsCenter } from "@/engine/geometry/bounds";
import { roomsOn } from "@/engine/layout/rooms";
import { useHouse } from "@/hooks/useHouse";
import { useDesignStore } from "@/state/design-store";
import { useUiStore } from "@/state/ui-store";
import { Fittings } from "./fittings/Fittings";
import { House } from "./House";
import { Lighting } from "./Lighting";
import { OpenAreaLayer } from "./OpenAreaLayer";
import { OrbitCamera, type CameraView } from "./OrbitCamera";
import { Neighbours } from "./Neighbours";
import { Plot } from "./Plot";
import { RoomDrawTool } from "./RoomDrawTool";
import { RoomLayer } from "./RoomLayer";
import { ViewportHud } from "./ViewportHud";
import { WalkController } from "./WalkController";

const OVERVIEW: CameraView = { position: [26, 20, 34], target: [0, 2, 0] };

/** The 3D view: plot, house, and whichever interaction the current step needs. */
export function HouseViewer() {
  const { model } = useHouse();
  const design = useDesignStore((s) => s.design);
  const addRoom = useDesignStore((s) => s.addRoom);
  const { step, activeStorey, tool, selectedRoomId, walking, selectRoom, notify } = useUiStore(
    useShallow((s) => ({
      step: s.step,
      activeStorey: s.activeStorey,
      tool: s.tool,
      selectedRoomId: s.selectedRoomId,
      walking: s.walking,
      selectRoom: s.selectRoom,
      notify: s.notify,
    })),
  );

  const designing = !walking && (step === "rooms" || step === "finishes");
  const origin: Point2 = [model.footprint.minX, model.footprint.minZ];
  const floorY = model.levels[activeStorey]?.floorLevel ?? 0;
  const center = boundsCenter(model.footprint);
  const view: CameraView = designing
    ? { position: [center.x, floorY + 22, center.z + 6], target: [center.x, floorY, center.z] }
    : OVERVIEW;

  return (
    <>
      <Canvas
        shadows={{ type: PCFShadowMap }}
        dpr={[1, 2]}
        camera={{ position: OVERVIEW.position, fov: 45, near: 0.1, far: 1000 }}
        gl={{ antialias: true, toneMapping: ACESFilmicToneMapping, outputColorSpace: SRGBColorSpace }}
      >
        <Lighting />
        <Plot plot={design.plot} />
        <Neighbours plot={design.plot} />
        <House model={model} cutStorey={designing ? activeStorey : null} />
        <Fittings openings={model.openings} cutStorey={designing ? activeStorey : null} />

        {designing && (
          <OpenAreaLayer areas={roomsOn(model.openAreas, activeStorey)} origin={origin} floorY={floorY} />
        )}
        {designing && (
          <RoomLayer
            rooms={roomsOn(design.rooms, activeStorey)}
            origin={origin}
            floorY={floorY}
            tinted={step === "rooms"}
            selectedId={selectedRoomId}
            onSelect={tool ? null : (id) => selectRoom(id, activeStorey)}
          />
        )}
        {designing && step === "rooms" && tool && (
          <RoomDrawTool
            type={tool}
            storey={activeStorey}
            origin={origin}
            width={design.footprint.width}
            depth={design.footprint.depth}
            floorY={floorY}
            rooms={design.rooms}
            onDraw={(r) => {
              const room = addRoom({ type: tool, storey: activeStorey, ...r });
              selectRoom(room.id, activeStorey);
            }}
            onReject={notify}
          />
        )}

        {walking ? <WalkController walk={model.walk} /> : <OrbitCamera view={view} rotate={!tool} />}
      </Canvas>
      <ViewportHud />
    </>
  );
}
