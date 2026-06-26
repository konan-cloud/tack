import { useState, useEffect } from "react";
import {
  Folder,
  File as FileIcon,
  ChevronRight,
  ChevronUp,
  Upload,
  FolderPlus,
  RefreshCw,
  Trash2,
  Eye,
  Download,
  MoreVertical,
  X,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react";
import type { StorageObject } from "@tack/shared";
import type { SortConfig, SortField } from "../../types";
import { api } from "../../api";
import { ActionToolbar } from "../ActionToolbar/ActionToolbar";
import { FileGrid } from "../FileGrid/FileGrid";

interface FileExplorerProps {
  objects: StorageObject[];
  folders: string[];
  currentPrefix: string;
  loading: boolean;
  hasMore: boolean;
  onNavigateToFolder: (prefix: string) => void;
  onNavigateUp: () => void;
  onLoadMore: () => void;
  onUploadClick: () => void;
  onCreateFolder: (name: string) => Promise<void>;
  onCreateFile: (file: File) => Promise<void>;
  onDeleteObject: (key: string) => Promise<void>;
  onDeleteFolder: (prefix: string) => Promise<void>;
  onPreviewFile: (key: string, name: string) => void;
  bucket: string | null;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

function getFileTypeLabel(name: string, contentType?: string): string {
  const extension = getExtension(name);
  if (extension) return extension.toUpperCase();

  if (contentType) {
    const subtype = contentType.split("/").pop()?.split("+")[0]?.trim();
    if (subtype) return subtype.toUpperCase();
  }

  return "File";
}

function sortObjects(
  objects: StorageObject[],
  config: SortConfig,
): StorageObject[] {
  return [...objects].sort((a, b) => {
    let cmp = 0;
    switch (config.field) {
      case "name":
        cmp = a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
        break;
      case "size":
        cmp = a.size - b.size;
        break;
      case "lastModified":
        cmp =
          new Date(a.lastModified).getTime() -
          new Date(b.lastModified).getTime();
        break;
      case "type":
        cmp = getExtension(a.name).localeCompare(
          getExtension(b.name),
          undefined,
          { sensitivity: "base" },
        );
        if (cmp === 0)
          cmp = a.name.localeCompare(b.name, undefined, {
            sensitivity: "base",
          });
        break;
    }
    return config.direction === "asc" ? cmp : -cmp;
  });
}

function sortFolders(folders: string[], config: SortConfig): string[] {
  if (config.field === "name" || config.field === "type") {
    return [...folders].sort((a, b) => {
      const nameA = a.split("/").filter(Boolean).pop() ?? a;
      const nameB = b.split("/").filter(Boolean).pop() ?? b;
      const cmp = nameA.localeCompare(nameB, undefined, {
        sensitivity: "base",
      });
      return config.direction === "asc" ? cmp : -cmp;
    });
  }
  return folders;
}

export function FileExplorer({
  objects,
  folders,
  currentPrefix,
  loading,
  hasMore,
  onNavigateToFolder,
  onNavigateUp,
  onLoadMore,
  onUploadClick,
  onCreateFolder,
  onCreateFile,
  onDeleteObject,
  onDeleteFolder,
  onPreviewFile,
  bucket,
}: FileExplorerProps) {
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [showNewFileInput, setShowNewFileInput] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [uploadingNewFile, setUploadingNewFile] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    field: "name",
    direction: "asc",
  });
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    item: StorageObject | string;
  } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    key: string;
    name: string;
    isFolder: boolean;
  } | null>(null);

  const sortedObjects = sortObjects(objects, sortConfig);
  const sortedFolders = sortFolders(folders, sortConfig);

  const breadcrumbs = currentPrefix
    .split("/")
    .filter(Boolean)
    .map((part, index, arr) => ({
      name: part,
      path: arr.slice(0, index + 1).join("/") + "/",
    }));

  const handleCreateFolder = async () => {
    if (!newFolderName.trim() || creatingFolder) return;
    setCreatingFolder(true);
    try {
      await onCreateFolder(newFolderName.trim());
      setNewFolderName("");
      setShowNewFolderInput(false);
    } catch (error) {
      console.error("Failed to create folder:", error);
    } finally {
      setCreatingFolder(false);
    }
  };

  useEffect(() => {
    if (!newFileName.trim() || !showNewFileInput) return;
    const timer = setTimeout(async () => {
      setUploadingNewFile(true);
      try {
        const name = newFileName.trim();
        const ext = name.split(".").pop()?.toLowerCase() ?? "";
        const mimeTypes: Record<string, string> = {
          txt: "text/plain",
          md: "text/markdown",
          html: "text/html",
          css: "text/css",
          js: "text/javascript",
          ts: "text/typescript",
          json: "application/json",
          xml: "application/xml",
          csv: "text/csv",
          pdf: "application/pdf",
          png: "image/png",
          jpg: "image/jpeg",
          jpeg: "image/jpeg",
          gif: "image/gif",
          webp: "image/webp",
          svg: "image/svg+xml",
          mp4: "video/mp4",
          mov: "video/quicktime",
          zip: "application/zip",
          gz: "application/gzip",
        };
        const type = mimeTypes[ext] ?? "application/octet-stream";
        const file = new File([""], name, { type });
        await onCreateFile(file);
        setNewFileName("");
        setShowNewFileInput(false);
      } catch (error) {
        console.error("Failed to create file:", error);
      } finally {
        setUploadingNewFile(false);
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [newFileName, showNewFileInput]);

  const cancelNewFile = () => {
    setShowNewFileInput(false);
    setNewFileName("");
  };

  const handleDownload = async (key: string) => {
    if (!bucket) return;
    try {
      const url = await api.getDownloadUrl(bucket, key);
      window.open(url, "_blank");
    } catch (error) {
      console.error("Download failed:", error);
    }
  };

  const requestDelete = (key: string, name: string, isFolder: boolean) => {
    setPendingDelete({ key, name, isFolder });
  };

  const handleDelete = async (key: string, isFolder: boolean) => {
    setDeleting(key);
    try {
      if (isFolder) {
        await onDeleteFolder(key);
      } else {
        await onDeleteObject(key);
      }
    } catch (error) {
      console.error("Delete failed:", error);
    } finally {
      setDeleting(null);
      setContextMenu(null);
    }
  };

  const getFolderName = (folderPath: string): string => {
    const parts = folderPath.split("/").filter(Boolean);
    return parts[parts.length - 1] || folderPath;
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Action Toolbar */}
      <ActionToolbar
        onUpload={onUploadClick}
        onCreateFolder={() => setShowNewFolderInput(true)}
        onCreateFile={() => setShowNewFileInput(true)}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        sortConfig={sortConfig}
        onSortChange={setSortConfig}
      />

      {/* Breadcrumb Navigation */}
      {(currentPrefix || bucket) && (
        <div className="flex items-center gap-2 px-6 py-3 bg-vault-card/30 border-b border-vault-border/50">
          <button
            onClick={() => onNavigateToFolder("")}
            className="text-xs text-vault-text-muted hover:text-vault-text transition-colors uppercase"
          >
            {bucket || "Root"}
          </button>
          {breadcrumbs.map(crumb => (
            <span key={crumb.path} className="flex items-center gap-2">
              <ChevronRight className="w-3 h-3 text-vault-text-muted" />
              <button
                onClick={() => onNavigateToFolder(crumb.path)}
                className="text-xs text-vault-text-muted hover:text-vault-text transition-colors truncate max-w-[150px] uppercase"
              >
                {crumb.name}
              </button>
            </span>
          ))}
        </div>
      )}

      {/* New folder input */}
      {showNewFolderInput && (
        <div className="flex items-center gap-2 px-6 py-3 bg-vault-selected/50 border-b border-vault-border">
          <FolderPlus className="w-4 h-4 text-vault-text-muted" />
          <input
            type="text"
            value={newFolderName}
            onChange={e => setNewFolderName(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter") handleCreateFolder();
              if (e.key === "Escape") {
                setShowNewFolderInput(false);
                setNewFolderName("");
              }
            }}
            placeholder="Folder name"
            autoFocus
            className="flex-1 bg-transparent border-none outline-none text-sm text-vault-text placeholder-vault-text-muted"
          />
          <button
            onClick={handleCreateFolder}
            disabled={creatingFolder || !newFolderName.trim()}
            className="flex items-center gap-1.5 px-3 py-1 text-sm font-medium text-vault-bg bg-vault-accent hover:bg-vault-accent/80 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {creatingFolder && <RefreshCw className="w-3 h-3 animate-spin" />}
            {creatingFolder ? "Creating..." : "Create"}
          </button>
          <button
            onClick={() => {
              setShowNewFolderInput(false);
              setNewFolderName("");
            }}
            className="px-3 py-1 text-sm text-vault-text-muted hover:text-vault-text transition-colors"
          >
            Cancel
          </button>
        </div>
      )}

      {/* File list */}
      <div
        className="flex-1 overflow-auto"
        onClick={() => setContextMenu(null)}
      >
        {loading && objects.length === 0 && folders.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <RefreshCw className="w-6 h-6 text-vault-accent animate-spin" />
          </div>
        ) : objects.length === 0 && folders.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-vault-text-muted">
            <Folder className="w-12 h-12 mb-3" />
            <p>This folder is empty</p>
            <button
              onClick={onUploadClick}
              className="mt-4 flex items-center gap-2 px-4 py-2 text-sm font-medium text-vault-bg bg-vault-accent hover:bg-vault-accent/80 rounded-lg transition-colors"
            >
              <Upload className="w-4 h-4" />
              Upload files
            </button>
          </div>
        ) : viewMode === "grid" ? (
          <FileGrid
            objects={sortedObjects}
            folders={sortedFolders}
            onNavigateToFolder={onNavigateToFolder}
            onPreviewFile={onPreviewFile}
            onDeleteObject={async key => {
              const obj = sortedObjects.find(o => o.key === key);
              requestDelete(key, obj?.name ?? key, false);
            }}
            onDeleteFolder={async prefix =>
              requestDelete(prefix, getFolderName(prefix), true)
            }
            onDownloadFile={handleDownload}
            deleting={deleting}
            isCreatingFile={showNewFileInput}
            newFileName={newFileName}
            onNewFileNameChange={setNewFileName}
            uploadingNewFile={uploadingNewFile}
            onCancelNewFile={cancelNewFile}
          />
        ) : (
          <table className="w-full">
            <thead className="sticky top-0 bg-vault-card border-b border-vault-border">
              <tr className="text-left text-xs text-vault-text-muted uppercase tracking-wider">
                {(["name", "type", "size", "lastModified"] as const).map(
                  field => {
                    const labels: Record<string, string> = {
                      name: "Name",
                      type: "Type",
                      size: "Size",
                      lastModified: "Modified",
                    };
                    const active = sortConfig.field === field;
                    const Icon = active
                      ? sortConfig.direction === "asc"
                        ? ArrowUp
                        : ArrowDown
                      : ArrowUpDown;
                    const widths: Record<string, string> = {
                      name: "",
                      type: "w-32",
                      size: "w-32",
                      lastModified: "w-48",
                    };
                    return (
                      <th
                        key={field}
                        className={`px-6 py-3 font-medium ${widths[field]} cursor-pointer select-none group hover:text-vault-text transition-colors`}
                        onClick={() => {
                          if (sortConfig.field === field) {
                            setSortConfig(c => ({
                              ...c,
                              direction: c.direction === "asc" ? "desc" : "asc",
                            }));
                          } else {
                            setSortConfig({ field, direction: "asc" });
                          }
                        }}
                      >
                        <span className="flex items-center gap-1">
                          {labels[field]}
                          <Icon
                            className={`w-3 h-3 ${active ? "opacity-100" : "opacity-30 group-hover:opacity-60"}`}
                          />
                        </span>
                      </th>
                    );
                  },
                )}
                <th className="px-6 py-3 font-medium w-24">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-vault-border/50">
              {/* New file inline row */}
              {showNewFileInput && (
                <tr className="bg-vault-selected/20">
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-3">
                      {uploadingNewFile ? (
                        <RefreshCw className="w-5 h-5 text-vault-text-muted flex-shrink-0 animate-spin" />
                      ) : (
                        <FileIcon className="w-5 h-5 text-vault-text-muted flex-shrink-0" />
                      )}
                      <input
                        type="text"
                        value={newFileName}
                        onChange={e => setNewFileName(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === "Escape") cancelNewFile();
                        }}
                        placeholder="filename.txt"
                        autoFocus
                        disabled={uploadingNewFile}
                        className="bg-transparent border-b border-vault-border text-sm text-vault-text outline-none placeholder-vault-text-muted w-48 disabled:opacity-50"
                      />
                    </div>
                  </td>
                  <td className="px-6 py-3 text-sm text-vault-text-muted">
                    {getFileTypeLabel(newFileName)}
                  </td>
                  <td className="px-6 py-3 text-sm text-vault-text-muted">—</td>
                  <td className="px-6 py-3 text-sm text-vault-text-muted">
                    {uploadingNewFile ? "Uploading…" : "Stop typing to upload"}
                  </td>
                  <td className="px-6 py-3">
                    <button
                      onClick={cancelNewFile}
                      className="p-1.5 text-vault-text-muted hover:text-vault-text rounded transition-colors"
                      title="Cancel"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              )}

              {/* Folders */}
              {sortedFolders.map(folder => (
                <tr
                  key={folder}
                  className="hover:bg-vault-selected/30 cursor-pointer group"
                  onClick={() => onNavigateToFolder(folder)}
                >
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-3">
                      <Folder className="w-5 h-5 text-yellow-500 flex-shrink-0" />
                      <span className="text-sm truncate">
                        {getFolderName(folder)}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-3 text-sm text-vault-text-muted">
                    Folder
                  </td>
                  <td className="px-6 py-3 text-sm text-vault-text-muted">—</td>
                  <td className="px-6 py-3 text-sm text-vault-text-muted">—</td>
                  <td className="px-6 py-3">
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        requestDelete(folder, getFolderName(folder), true);
                      }}
                      disabled={deleting === folder}
                      className="p-1.5 text-vault-text-muted hover:text-red-400 rounded opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}

              {/* Files */}
              {sortedObjects.map(obj => (
                <tr
                  key={obj.key}
                  className="hover:bg-vault-selected/30 cursor-pointer group"
                  onClick={() => onPreviewFile(obj.key, obj.name)}
                >
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-3">
                      <FileIcon className="w-5 h-5 text-vault-text-muted flex-shrink-0" />
                      <span className="text-sm truncate">{obj.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-3 text-sm text-vault-text-secondary">
                    {getFileTypeLabel(obj.name, obj.contentType)}
                  </td>
                  <td className="px-6 py-3 text-sm text-vault-text-secondary">
                    {formatFileSize(obj.size)}
                  </td>
                  <td className="px-6 py-3 text-sm text-vault-text-secondary">
                    {formatDate(obj.lastModified)}
                  </td>
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          onPreviewFile(obj.key, obj.name);
                        }}
                        className="p-1.5 text-vault-text-muted hover:text-vault-text rounded"
                        title="Preview"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          handleDownload(obj.key);
                        }}
                        className="p-1.5 text-vault-text-muted hover:text-vault-text rounded"
                        title="Download"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          requestDelete(obj.key, obj.name, false);
                        }}
                        disabled={deleting === obj.key}
                        className="p-1.5 text-vault-text-muted hover:text-red-400 rounded disabled:opacity-50"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Load more */}
        {hasMore && (
          <div className="flex justify-center py-4">
            <button
              onClick={onLoadMore}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-vault-text-secondary hover:text-vault-text hover:bg-vault-selected rounded-lg transition-colors disabled:opacity-50"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                "Load more"
              )}
            </button>
          </div>
        )}
      </div>

      {/* Delete confirmation modal */}
      {pendingDelete && (
        <div
          className="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
          onClick={() => setPendingDelete(null)}
        >
          <div
            className="bg-[#1a1917] border border-vault-border rounded-lg p-6 w-80 shadow-xl"
            onClick={e => e.stopPropagation()}
          >
            <h2 className="text-sm font-semibold text-vault-text uppercase tracking-wide mb-3">
              Delete {pendingDelete.isFolder ? "Folder" : "File"}
            </h2>
            <p className="text-sm text-vault-text truncate mb-1">
              &ldquo;{pendingDelete.name}&rdquo;
            </p>
            <p className="text-xs text-vault-text-muted mb-6">
              This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 text-xs font-medium uppercase tracking-wide text-vault-text-muted hover:text-vault-text hover:bg-vault-selected rounded transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  handleDelete(pendingDelete.key, pendingDelete.isFolder);
                  setPendingDelete(null);
                }}
                disabled={deleting === pendingDelete.key}
                className="flex items-center gap-2 px-4 py-2 text-xs font-medium uppercase tracking-wide bg-red-900/40 hover:bg-red-900/70 text-red-400 border border-red-900/50 rounded transition-colors disabled:opacity-50"
              >
                {deleting === pendingDelete.key && (
                  <RefreshCw className="w-3 h-3 animate-spin" />
                )}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
