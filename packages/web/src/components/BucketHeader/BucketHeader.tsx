import React from "react";
import {
  ChevronRight,
  Database,
  Settings,
  HelpCircle,
  User,
} from "lucide-react";
import { useStorageContext } from "../../contexts/StorageContext";
import { useAppContext } from "../../contexts/AppContext";

export function BucketHeader() {
  const { currentBucket, currentPrefix, navigateToFolder } =
    useStorageContext();
  const { user } = useAppContext();

  const breadcrumbs = React.useMemo(() => {
    const parts = currentPrefix.split("/").filter(Boolean);
    return parts.map((part, index) => ({
      name: part,
      path: parts.slice(0, index + 1).join("/") + "/",
    }));
  }, [currentPrefix]);

  return (
    <div className="flex flex-col space-y-6">
      <div className="flex items-center justify-between">
        {/* Breadcrumbs */}
        <nav className="flex items-center text-sm font-medium tracking-wide">
          <span className="text-vault-text">VAULT</span>

          <ChevronRight className="w-4 h-4 mx-2 text-vault-text-muted" />

          <button
            onClick={() => navigateToFolder("")} // Go to bucket root
            className={`hover:text-vault-text transition-colors uppercase ${breadcrumbs.length === 0 ? "text-vault-text" : "text-vault-text-secondary"}`}
          >
            BUCKETS
          </button>

          {currentBucket && (
            <>
              <ChevronRight className="w-4 h-4 mx-2 text-vault-text-muted" />
              <span className="text-vault-text-secondary uppercase flex items-center gap-2">
                {/* Could add bucket icon here if desired, image doesn't show it explicitly inline but implied context */}
                {currentBucket}
              </span>
            </>
          )}

          {breadcrumbs.map((crumb, index) => (
            <React.Fragment key={crumb.path}>
              <ChevronRight className="w-4 h-4 mx-2 text-vault-text-muted" />
              <button
                onClick={() => navigateToFolder(crumb.path)}
                className={`hover:text-vault-text transition-colors uppercase ${
                  index === breadcrumbs.length - 1
                    ? "text-vault-text"
                    : "text-vault-text-secondary"
                }`}
              >
                {crumb.name}
              </button>
            </React.Fragment>
          ))}
        </nav>

        {/* Top Right Actions (from image: Search, Question, Settings, Avatar) */}
        {/* Note: Global Search is in Header, but the image shows a local search bar here or maybe checks. 
            The provided image has a search bar focused. 
            However, we decided to put the main search in the Header component. 
            Here we just replicate the right side icons if they aren't in the global header.
            Actually, the design shows these in the global header bar.
            But "Bucket Performance" is below that bar.
        */}
      </div>

      {/* Bucket Performance Section */}
      <div className="bg-vault-card rounded-xl p-6 border border-vault-border">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-lg font-semibold text-vault-text mb-1">
              Bucket Performance
            </h2>
            <p className="text-sm text-vault-text-secondary">
              Global replication active across 3 regions
            </p>
          </div>
          <div className="text-right">
            <div className="text-sm font-medium text-vault-text">
              45.2 GB <span className="text-vault-text-muted">/ 100 GB</span>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full bg-vault-selected rounded-full overflow-hidden mb-4">
          <div
            className="h-full bg-white w-[32.5%]"
            style={{ float: "left" }}
          ></div>
          <div
            className="h-full bg-slate-500 w-[8.2%]"
            style={{ float: "left" }}
          ></div>
          <div
            className="h-full bg-slate-600 w-[4.5%]"
            style={{ float: "left" }}
          ></div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-6 text-[10px] font-medium uppercase tracking-wider text-vault-text-muted">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-white"></div>
            <span>AWS S3 (32.5GB)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-slate-500"></div>
            <span>Google Cloud (8.2GB)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-slate-600"></div>
            <span>Azure Blob (4.5GB)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
