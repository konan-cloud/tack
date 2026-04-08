import React, { useMemo, useState } from "react";
import {
  Database,
  Shield,
  Plus,
  Loader2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { useStorageContext } from "../../contexts/StorageContext";
import type { Bucket } from "../../types";

const PROVIDER_LABELS: Record<string, string> = {
  s3: "Amazon S3",
  gcs: "Google Cloud Storage",
  azure: "Azure Blob",
};

export function BucketList() {
  const { buckets, currentBucket, selectBucket, bucketsLoading } =
    useStorageContext();

  const [collapsedProviders, setCollapsedProviders] = useState<Set<string>>(
    new Set(),
  );

  const groupedBuckets = useMemo(() => {
    const groups: Record<string, Bucket[]> = {};
    for (const bucket of buckets) {
      const key = bucket.provider ?? "unknown";
      if (!groups[key]) groups[key] = [];
      groups[key].push(bucket);
    }
    return groups;
  }, [buckets]);

  function toggleProvider(provider: string) {
    setCollapsedProviders(prev => {
      const next = new Set(prev);
      next.has(provider) ? next.delete(provider) : next.add(provider);
      return next;
    });
  }

  return (
    <div className="flex flex-col h-full">
      {/* Fixed Logo Header */}
      <div className="flex  items-center border-b border-vault-border shrink-0">
        <img
          src="/tack_transparent.png"
          className="h-20 w-auto rounded-lg object-contain"
        />
        {/* <p className="mt-5">TACK</p> */}
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto py-3">
        {bucketsLoading ? (
          <div className="flex justify-center p-4">
            <Loader2 className="w-4 h-4 text-vault-text-muted animate-spin" />
          </div>
        ) : buckets.length === 0 ? (
          <div className="px-3 py-4 text-center text-sm text-vault-text-muted">
            <p>No buckets found</p>
          </div>
        ) : (
          <div className="flex flex-col space-y-3 px-2">
            {Object.entries(groupedBuckets).map(
              ([provider, providerBuckets]) => {
                const isCollapsed = collapsedProviders.has(provider);
                const label = PROVIDER_LABELS[provider] ?? provider;
                return (
                  <div key={provider} className="flex flex-col">
                    {/* Provider group header */}
                    <button
                      onClick={() => toggleProvider(provider)}
                      className="flex items-center justify-between w-full px-2 py-1.5 rounded-md text-vault-text-muted hover:text-vault-text hover:bg-vault-selected/30 transition-all duration-200 group"
                    >
                      <span className="text-[10px] font-semibold uppercase tracking-wider truncate">
                        {label}
                      </span>
                      {isCollapsed ? (
                        <ChevronRight className="w-3 h-3 flex-shrink-0" />
                      ) : (
                        <ChevronDown className="w-3 h-3 flex-shrink-0" />
                      )}
                    </button>

                    {/* Bucket buttons */}
                    {!isCollapsed && (
                      <div className="flex flex-col space-y-1 mt-1">
                        {providerBuckets.map(bucket => (
                          <button
                            key={bucket.name}
                            onClick={() => selectBucket(bucket.name)}
                            className={`
                          flex  items-center w-full px-3 py-2.5 text-sm font-medium rounded-md transition-all duration-200 overflow-hidden
                          ${
                            currentBucket === bucket.name
                              ? "bg-primary-600 text-white"
                              : "text-vault-text-secondary hover:bg-vault-selected/50 hover:text-vault-text"
                          }
                        `}
                          >
                            <Database className="w-4 h-4 flex-shrink-0" />
                            <span className="truncate ml-5 mt-1">
                              {bucket.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              },
            )}
          </div>
        )}
      </div>
    </div>
  );
}
