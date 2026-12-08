"use client";

import { STEP_ORDER, useUiStore } from "@/state/ui-store";
import { StepNav } from "./StepNav";
import { STEPS } from "./steps";

/** The step-by-step builder: one step at a time, with Back / Next at the bottom. */
export function Sidebar() {
  const step = useUiStore((s) => s.step);
  const setStep = useUiStore((s) => s.setStep);
  const index = STEP_ORDER.indexOf(step);
  const { title, intro, Panel } = STEPS[step];
  const previous = STEP_ORDER[index - 1];
  const next = STEP_ORDER[index + 1];

  return (
    <aside className="flex h-full w-[380px] shrink-0 flex-col border-r border-zinc-200 bg-white">
      <header className="space-y-4 border-b border-zinc-100 px-5 pb-4 pt-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">3D Home Builder</p>
          <h1 className="mt-1 text-lg font-semibold text-zinc-900">
            {index + 1}. {title}
          </h1>
          <p className="mt-1 text-sm leading-5 text-zinc-600">{intro}</p>
        </div>
        <StepNav />
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        <Panel />
      </div>

      <footer className="flex justify-between border-t border-zinc-100 px-5 py-3">
        <button
          type="button"
          disabled={!previous}
          onClick={() => previous && setStep(previous)}
          className="rounded-md px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-100 disabled:invisible"
        >
          ← Back
        </button>
        {next && (
          <button
            type="button"
            onClick={() => setStep(next)}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-700"
          >
            Next: {STEPS[next].title} →
          </button>
        )}
      </footer>
    </aside>
  );
}
