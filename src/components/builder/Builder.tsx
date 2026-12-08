"use client";

import { useEffect } from "react";
import { useDesignStore } from "@/state/design-store";
import { useUiStore } from "@/state/ui-store";
import { HouseViewer } from "@/components/viewer/HouseViewer";
import { Sidebar } from "./Sidebar";

/** The whole app: the step-by-step sidebar beside the 3D view (full screen while walking). */
export function Builder() {
  const walking = useUiStore((s) => s.walking);

  // Restore the saved design once the page is running in the browser.
  useEffect(() => {
    void useDesignStore.persist.rehydrate();
  }, []);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-zinc-100 text-zinc-900">
      {!walking && <Sidebar />}
      <main className="relative flex-1 bg-[#dfe6ec]">
        <HouseViewer />
      </main>
    </div>
  );
}
