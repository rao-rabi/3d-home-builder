"use client";

import { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ACESFilmicToneMapping, PCFShadowMap, SRGBColorSpace } from "three";
import type { HouseConfig } from "@/types/house.types";
import { CameraControls } from "./CameraControls";
import { House } from "./House";
import { Lighting } from "./Lighting";
import { Plot } from "./Plot";

interface HouseViewerProps {
  config: HouseConfig;
}

export function HouseViewer({ config }: HouseViewerProps) {
  const [cutStorey, setCutStorey] = useState<number | null>(null);

  const views = [
    { label: "Whole house", value: null },
    ...config.storeys.map((storey, i) => ({ label: storey.name, value: i })),
  ];

  return (
    <>
      <Canvas
        shadows={{ type: PCFShadowMap }}
        dpr={[1, 2]}
        camera={{ position: [26, 20, 34], fov: 45, near: 0.1, far: 1000 }}
        gl={{
          antialias: true,
          toneMapping: ACESFilmicToneMapping,
          outputColorSpace: SRGBColorSpace,
        }}
      >
        <Lighting />
        <Plot plot={config.plot} />
        <House config={config} cutStorey={cutStorey} />
        <CameraControls />
      </Canvas>

      <div className="absolute right-4 top-4 flex gap-1 rounded-lg bg-white/85 p-1 text-sm shadow-md backdrop-blur">
        {views.map((view) => (
          <button
            key={view.label}
            type="button"
            onClick={() => setCutStorey(view.value)}
            aria-pressed={cutStorey === view.value}
            className={
              cutStorey === view.value
                ? "rounded-md bg-zinc-900 px-3 py-1.5 font-medium text-white"
                : "rounded-md px-3 py-1.5 text-zinc-700 hover:bg-zinc-900/10"
            }
          >
            {view.label}
          </button>
        ))}
      </div>
    </>
  );
}
