import React, { useMemo } from "react";
import { useStorageContext } from "../../contexts/StorageContext";

export function StatusBar() {
  const { buckets, bucketsLoading, error } = useStorageContext();

  const connectionStatus = useMemo(() => {
    if (bucketsLoading && buckets.length === 0) return "CONNECTING...";
    if (error) return "DISCONNECTED";
    return "TACKED";
  }, [bucketsLoading, buckets, error]);

  const bucketCount = buckets.length;
  // We don't have total objects count globally yet, so mock or omit
  // Uptime is also mocked
  const uptime = "99.99%";

  return (
    <footer className="h-8 bg-vault-bg border-t border-vault-border flex items-center justify-between px-4 text-[10px] sm:text-xs font-mono text-vault-text-muted uppercase tracking-wider select-none">
      <div className="flex items-center gap-6">
        <span>
          Buckets:{" "}
          <span className="text-vault-text-secondary">{bucketCount}</span>
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div
          className={`w-1.5 h-1.5 rounded-full ${error ? "bg-red-500" : "bg-emerald-500"}`}
        />
        <span className={error ? "text-red-400" : "text-emerald-500"}>
          {connectionStatus}
        </span>
      </div>
    </footer>
  );
}
