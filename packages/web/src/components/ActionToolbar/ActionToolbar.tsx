import React, { useRef, useState, useEffect } from "react";
import {
  Upload,
  FolderPlus,
  FilePlus,
  Grid3X3,
  List,
  SlidersHorizontal,
  Trash2,
  Download,
  Share2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import type { SortConfig, SortField, SortDirection } from "../../types";

interface ActionToolbarProps {
  onUpload: () => void;
  onCreateFolder: () => void;
  onCreateFile?: () => void;
  onDelete?: () => void;
  onDownload?: () => void;
  onShare?: () => void;
  viewMode: "grid" | "list";
  onViewModeChange: (mode: "grid" | "list") => void;
  sortConfig: SortConfig;
  onSortChange: (config: SortConfig) => void;
  onSelectAll?: () => void;
  selectedCount?: number;
}

const SORT_OPTIONS: { field: SortField; label: string }[] = [
  { field: "name", label: "Name" },
  { field: "lastModified", label: "Date Modified" },
  { field: "size", label: "Size" },
  { field: "type", label: "Type" },
];

export function ActionToolbar({
  onUpload,
  onCreateFolder,
  onCreateFile,
  onDelete,
  onDownload,
  onShare,
  viewMode,
  onViewModeChange,
  sortConfig,
  onSortChange,
  onSelectAll,
  selectedCount = 0,
}: ActionToolbarProps) {
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleFieldClick = (field: SortField) => {
    if (sortConfig.field === field) {
      onSortChange({
        field,
        direction: sortConfig.direction === "asc" ? "desc" : "asc",
      });
    } else {
      onSortChange({ field, direction: "asc" });
    }
  };

  const SortIcon = sortConfig.direction === "asc" ? ArrowUp : ArrowDown;
  return (
    <div className="flex items-center justify-between px-6 py-3 bg-transparent  mb-10">
      {/* Left Group: Primary Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={onUpload}
          className="flex items-center gap-2 px-8 py-2 bg-[#CCC6B9] hover:bg-vault-selected text-vault-text border border-vault-border rounded text-xs font-medium uppercase tracking-wide transition-colors"
        >
          <Upload className="w-4 h-4 text-[#434036]" />
          <span className="text-[#434036]">UPLOAD</span>
        </button>

        <button
          onClick={onCreateFolder}
          className="flex items-center gap-2 px-8 py-2 bg-vault-card hover:bg-vault-selected text-vault-text border border-vault-border rounded text-xs font-medium uppercase tracking-wide transition-colors"
        >
          <FolderPlus className="w-4 h-4" />
          <span>NEW FOLDER</span>
        </button>

        <button
          onClick={onCreateFile}
          className="flex items-center gap-2 px-8 py-2 bg-vault-card hover:bg-vault-selected text-vault-text border border-vault-border rounded text-xs font-medium uppercase tracking-wide transition-colors"
        >
          <FilePlus className="w-4 h-4" />
          <span>NEW FILE</span>
        </button>

        {/* Separator */}
        <div className="h-5 w-px bg-vault-border mx-1" />

        {/* Secondary Actions */}
        <button
          disabled={selectedCount === 0}
          className="p-2 text-vault-text-muted hover:text-vault-text hover:bg-vault-selected rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent"
          title="Delete"
          onClick={onDelete}
        >
          <Trash2 className="w-4 h-4" />
        </button>
        <button
          disabled={selectedCount === 0}
          className="p-2 text-vault-text-muted hover:text-vault-text hover:bg-vault-selected rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent"
          title="Download"
          onClick={onDownload}
        >
          <Download className="w-4 h-4" />
        </button>
        <button
          disabled={selectedCount === 0}
          className="p-2 text-vault-text-muted hover:text-vault-text hover:bg-vault-selected rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent"
          title="Share"
          onClick={onShare}
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {/* Right Group: View Controls */}
      <div className="flex items-center gap-3">
        {/* View Toggle */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => onViewModeChange("grid")}
            className={`p-2 rounded transition-colors ${
              viewMode === "grid"
                ? "bg-vault-selected text-vault-text"
                : "text-vault-text-muted hover:text-vault-text hover:bg-vault-selected/50"
            }`}
            title="Grid view"
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => onViewModeChange("list")}
            className={`p-2 rounded transition-colors ${
              viewMode === "list"
                ? "bg-vault-selected text-vault-text"
                : "text-vault-text-muted hover:text-vault-text hover:bg-vault-selected/50"
            }`}
            title="List view"
          >
            <List className="w-4 h-4" />
          </button>
        </div>

        {/* Separator */}
        <div className="h-5 w-px bg-vault-border" />

        {/* Sort Button */}
        <div className="relative" ref={sortRef}>
          <button
            onClick={() => setSortOpen(o => !o)}
            className={`flex items-center gap-2 px-3 py-2 hover:bg-vault-selected rounded text-xs font-medium uppercase tracking-wide transition-colors ${
              sortOpen
                ? "bg-vault-selected text-vault-text"
                : "text-vault-text-muted hover:text-vault-text"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>
              {SORT_OPTIONS.find(o => o.field === sortConfig.field)?.label ??
                "SORT"}
            </span>
            <SortIcon className="w-3 h-3" />
          </button>

          {sortOpen && (
            <div className="absolute right-0 top-full mt-1 w-44 bg-[#1a1917] border border-vault-border rounded shadow-lg z-50 py-1">
              {SORT_OPTIONS.map(({ field, label }) => {
                const active = sortConfig.field === field;
                return (
                  <button
                    key={field}
                    onClick={() => {
                      handleFieldClick(field);
                      setSortOpen(false);
                    }}
                    className="flex items-center justify-between w-full px-3 py-2 text-xs text-left uppercase tracking-wide transition-colors hover:bg-vault-selected text-vault-text-muted hover:text-vault-text"
                  >
                    <span className={active ? "text-vault-text" : ""}>
                      {label}
                    </span>
                    {active ? (
                      sortConfig.direction === "asc" ? (
                        <ArrowUp className="w-3 h-3 text-vault-text" />
                      ) : (
                        <ArrowDown className="w-3 h-3 text-vault-text" />
                      )
                    ) : (
                      <ArrowUpDown className="w-3 h-3 opacity-30" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Select All */}
        <button
          onClick={onSelectAll}
          className="px-3 py-2 hover:bg-vault-selected rounded text-xs font-medium text-vault-text-muted hover:text-vault-text uppercase tracking-wide transition-colors"
        >
          SELECT ALL
        </button>
      </div>
    </div>
  );
}
