"use client";

import { STEP_ORDER, useUiStore } from "@/state/ui-store";
import { STEPS } from "./steps";

/** The numbered steps of the builder; any step can be opened directly. */
export function StepNav() {
  const step = useUiStore((s) => s.step);
  const setStep = useUiStore((s) => s.setStep);
  const current = STEP_ORDER.indexOf(step);

  return (
    <nav aria-label="Builder steps">
      <ol className="flex gap-1">
        {STEP_ORDER.map((id, i) => {
          const state = i === current ? "current" : i < current ? "done" : "todo";
          return (
            <li key={id} className="flex-1">
              <button
                type="button"
                onClick={() => setStep(id)}
                aria-current={state === "current" ? "step" : undefined}
                className="group flex w-full flex-col items-center gap-1"
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                    state === "current"
                      ? "bg-zinc-900 text-white"
                      : state === "done"
                        ? "bg-zinc-200 text-zinc-800"
                        : "border border-zinc-300 text-zinc-500 group-hover:border-zinc-500"
                  }`}
                >
                  {i + 1}
                </span>
                <span className={`text-[11px] ${state === "current" ? "font-semibold text-zinc-900" : "text-zinc-500"}`}>
                  {STEPS[id].title}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
