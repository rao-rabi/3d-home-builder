"use client";

import { useEffect } from "react";
import { ROOM_TYPES } from "@/catalog/rooms";
import { useUiStore } from "@/state/ui-store";
import { WALK_LOCK_ID } from "./WalkController";

const NOTICE_MS = 3500;

const KEY_HELP = [
  ["Mouse", "look around"],
  ["W A S D / arrows", "walk"],
  ["Shift", "run"],
  ["Esc", "release the mouse"],
];

function WalkOverlay() {
  const pointerLocked = useUiStore((s) => s.pointerLocked);
  const stopWalk = useUiStore((s) => s.stopWalk);

  return (
    <>
      <button
        type="button"
        onClick={stopWalk}
        className="absolute left-4 top-4 z-10 rounded-lg bg-white/90 px-4 py-2 text-sm font-medium text-zinc-900 shadow-md hover:bg-white"
      >
        ← Back to the builder
      </button>
      {!pointerLocked && (
        <div
          id={WALK_LOCK_ID}
          className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/30"
        >
          <div className="pointer-events-none rounded-xl bg-white/95 px-8 py-6 text-center shadow-xl">
            <p className="text-lg font-semibold text-zinc-900">Click to start walking</p>
            <p className="mt-1 text-sm text-zinc-600">
              You start on the street. Walk straight ahead through the gate to the front door.
            </p>
            <dl className="mt-3 grid grid-cols-[auto_auto] gap-x-4 gap-y-1 text-left text-sm">
              {KEY_HELP.map(([key, action]) => (
                <div key={key} className="contents">
                  <dt className="font-medium text-zinc-900">{key}</dt>
                  <dd className="text-zinc-600">{action}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
      {pointerLocked && <div className="pointer-events-none absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80" />}
    </>
  );
}

/** Buttons, hints and messages drawn over the 3D view. */
export function ViewportHud() {
  const walking = useUiStore((s) => s.walking);
  const step = useUiStore((s) => s.step);
  const tool = useUiStore((s) => s.tool);
  const notice = useUiStore((s) => s.notice);
  const notify = useUiStore((s) => s.notify);
  const startWalk = useUiStore((s) => s.startWalk);
  const setTool = useUiStore((s) => s.setTool);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice, notify]);

  useEffect(() => {
    const cancel = (e: KeyboardEvent) => e.key === "Escape" && setTool(null);
    window.addEventListener("keydown", cancel);
    return () => window.removeEventListener("keydown", cancel);
  }, [setTool]);

  if (walking) return <WalkOverlay />;

  const hint = tool
    ? `Drag on the floor to draw the ${ROOM_TYPES[tool].label.toLowerCase()}. Esc to stop drawing.`
    : step === "rooms"
      ? "Pick a room type on the left, then drag on the floor. Click a room to edit it."
      : "Drag to rotate · Right-drag to pan · Scroll to zoom";

  return (
    <>
      <button
        type="button"
        onClick={startWalk}
        className="absolute right-4 top-4 z-10 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white shadow-md hover:bg-zinc-700"
      >
        Walk through the house
      </button>
      <p className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-4 py-1.5 text-xs text-white">
        {hint}
      </p>
      {notice && (
        <p className="absolute left-1/2 top-4 -translate-x-1/2 rounded-lg bg-amber-100 px-4 py-2 text-sm text-amber-900 shadow-md">
          {notice}
        </p>
      )}
    </>
  );
}
