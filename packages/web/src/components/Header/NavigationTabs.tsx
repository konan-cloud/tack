import React from "react";
import { ChevronRight } from "lucide-react";
import { useStorageContext } from "../../contexts/StorageContext";

export function NavigationTabs() {
  const { currentBucket, currentPrefix, selectBucket, navigateToFolder } =
    useStorageContext();

  // Build breadcrumbs from current path
  const breadcrumbs = React.useMemo(() => {
    const items = [{ label: "BUCKETS", onClick: () => selectBucket("") }];

    if (currentBucket) {
      items.push({
        label: currentBucket.toUpperCase(),
        onClick: () => {
          selectBucket(currentBucket);
        },
      });

      // Parse prefix into folder segments
      if (currentPrefix) {
        const folders = currentPrefix.split("/").filter(Boolean);
        folders.forEach((folder, index) => {
          const prefix = folders.slice(0, index + 1).join("/") + "/";
          items.push({
            label: folder.toUpperCase(),
            onClick: () => navigateToFolder(prefix),
          });
        });
      }
    }

    return items;
  }, [currentBucket, currentPrefix, selectBucket, navigateToFolder]);

  return (
    <nav className="flex items-center space-x-2 text-xs font-bold">
      {breadcrumbs.map((item, index) => (
        <React.Fragment key={index}>
          <button
            onClick={item.onClick}
            className={`transition-colors uppercase ${
              index === breadcrumbs.length - 1
                ? "text-vault-text"
                : "text-vault-text-muted hover:text-vault-text"
            }`}
          >
            {item.label}
          </button>
          {index < breadcrumbs.length - 1 && (
            <ChevronRight className="w-3 h-3 text-vault-text-muted" />
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}
