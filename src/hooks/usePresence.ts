"use client";

import { useEffect } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";

/**
 * Registers the current user as online on mount,
 * and offline on unmount or when the tab is closed.
 */
export function usePresence() {
  const setOnline = useMutation(api.users.setOnline);
  const setOffline = useMutation(api.users.setOffline);

  useEffect(() => {
    setOnline();

    const handleOffline = () => setOffline();
    window.addEventListener("beforeunload", handleOffline);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") setOffline();
      else setOnline();
    });

    return () => {
      setOffline();
      window.removeEventListener("beforeunload", handleOffline);
    };
  }, [setOnline, setOffline]);
}
