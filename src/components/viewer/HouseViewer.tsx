"use client";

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
  return (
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
      <House config={config} />
      <CameraControls />
    </Canvas>
  );
}
