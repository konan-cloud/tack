import { useState, useEffect } from "react";

export type ViewMode = "grid" | "list";

export function useViewMode(bucket: string | null) {
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  // Load view mode from localStorage when bucket changes
  useEffect(() => {
    if (!bucket) return;
    const key = `tack-view-mode-${bucket}`;
    const saved = localStorage.getItem(key) as ViewMode | null;
    if (saved === "grid" || saved === "list") {
      setViewMode(saved);
    } else {
      // Default to grid
      setViewMode("grid");
    }
  }, [bucket]);

  // Save view mode when it changes
  const setMode = (mode: ViewMode) => {
    setViewMode(mode);
    if (bucket) {
      localStorage.setItem(`tack-view-mode-${bucket}`, mode);
    }
  };

  return [viewMode, setMode] as const;
}
