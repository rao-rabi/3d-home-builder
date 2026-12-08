import { HouseViewer } from "@/components/viewer/HouseViewer";
import { houseConfig } from "@/config/house.config";
import { generateHouse } from "@/engine/generators/house";

const metres = (n: number) => `${n.toFixed(2)} m`;

export default function Home() {
  const { plot, footprint } = houseConfig;
  const { setbacks } = plot;
  const house = generateHouse(houseConfig);
  const count = (type: string) => house.openings.filter((o) => o.type === type).length;

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#dfe6ec]">
      <HouseViewer config={houseConfig} />

      <div className="pointer-events-none absolute left-4 top-4 rounded-lg bg-white/85 px-4 py-3 text-sm text-zinc-800 shadow-md backdrop-blur">
        <h1 className="text-base font-semibold">3D Home Builder</h1>
        <p className="text-zinc-600">Prototype 001 · Walls</p>
        <dl className="mt-2 grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5">
          <dt className="text-zinc-500">Plot</dt>
          <dd>
            {plot.width} × {plot.depth} m ({plot.width * plot.depth} m²)
          </dd>
          <dt className="text-zinc-500">Setbacks</dt>
          <dd>
            front {setbacks.front} · rear {setbacks.rear} · sides {setbacks.left}/{setbacks.right} m
          </dd>
          <dt className="text-zinc-500">Footprint</dt>
          <dd>
            {footprint.width} × {footprint.depth} m ({footprint.width * footprint.depth} m²)
          </dd>
          {house.levels.map((level) => (
            <div key={level.name} className="contents">
              <dt className="text-zinc-500">{level.name}</dt>
              <dd>floor at +{metres(level.floorLevel)}</dd>
            </div>
          ))}
          <dt className="text-zinc-500">Openings</dt>
          <dd>
            {count("door")} doors · {count("window")} windows · {count("passage")} passages
          </dd>
          <dt className="text-zinc-500">Structure height</dt>
          <dd>{metres(house.totalHeight)}</dd>
        </dl>
      </div>

      <p className="pointer-events-none absolute bottom-4 right-4 rounded bg-black/40 px-2 py-1 text-xs text-white">
        Drag to rotate · Right-drag to pan · Scroll to zoom
      </p>
    </main>
  );
}
