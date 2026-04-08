import { Database, ChevronRight } from "lucide-react";
import type { Bucket } from "@tack/shared";

interface SidebarProps {
  buckets: Bucket[];
  currentBucket: string | null;
  onSelectBucket: (bucket: string) => void;
  loading: boolean;
}

export function Sidebar({
  buckets,
  currentBucket,
  onSelectBucket,
  loading,
}: SidebarProps) {
  return (
    <aside className="w-64 bg-slate-800 border-r border-slate-700 flex flex-col">
      <div className="p-4 border-b border-slate-700">
        <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">
          Bucket
        </h2>
      </div>
      <nav className="flex-1 overflow-y-auto p-2">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-500"></div>
          </div>
        ) : buckets.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-4">
            No buckets found
          </p>
        ) : (
          <ul className="space-y-1">
            {buckets.map(bucket => (
              <li key={bucket.name}>
                <button
                  onClick={() => onSelectBucket(bucket.name)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                    currentBucket === bucket.name
                      ? "bg-primary-600 text-white"
                      : "text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  <Database className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate flex-1 text-left">
                    {bucket.name}
                  </span>
                  {currentBucket === bucket.name && (
                    <ChevronRight className="w-4 h-4 flex-shrink-0" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </nav>
      <div className="p-4 border-t border-slate-700 text-xs text-slate-500">
        {buckets.length} bucket{buckets.length !== 1 ? "s" : ""}
      </div>
    </aside>
  );
}
