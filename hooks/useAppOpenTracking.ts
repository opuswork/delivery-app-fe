"use client";

import { App } from "@capacitor/app";
import { useEffect } from "react";

import { trackAppOpen } from "@/lib/analytics";
import { isNativeApp } from "@/lib/native/platform";

/** Counts app opens: on start and each time the app comes back to the front. */
export function useAppOpenTracking(): void {
  useEffect(() => {
    trackAppOpen();
    const onVisible = () => {
      if (document.visibilityState === "visible") trackAppOpen();
    };
    document.addEventListener("visibilitychange", onVisible);
    const native = isNativeApp()
      ? App.addListener("appStateChange", ({ isActive }) => {
          if (isActive) trackAppOpen();
        })
      : null;
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      void native?.then((handle) => handle.remove());
    };
  }, []);
}
