import React, { useState } from "react";
import {
  Folder,
  File,
  FileVideo,
  FileImage,
  FileArchive,
  FileText,
  Check,
  Trash2,
  Download,
  Eye,
  RefreshCw,
  X,
} from "lucide-react";
import type { StorageObject } from "@tack/shared";

interface FileGridProps {
  objects: StorageObject[];
  folders: string[];
  onNavigateToFolder: (prefix: string) => void;
  onPreviewFile: (key: string, name: string) => void;
  onDeleteObject: (key: string) => Promise<void>;
  onDeleteFolder: (prefix: string) => Promise<void>;
  onDownloadFile: (key: string) => Promise<void>;
  deleting: string | null;
  isCreatingFile?: boolean;
  newFileName?: string;
  onNewFileNameChange?: (value: string) => void;
  uploadingNewFile?: boolean;
  onCancelNewFile?: () => void;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function getFileIcon(fileName: string) {
  const ext = fileName.split(".").pop()?.toLowerCase();

  if (["mp4", "mov", "avi", "mkv", "webm"].includes(ext || "")) {
    return <FileVideo className="w-12 h-12" />;
  }
  if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(ext || "")) {
    return <FileImage className="w-12 h-12" />;
  }
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext || "")) {
    return <FileArchive className="w-12 h-12" />;
  }
  if (["txt", "md", "doc", "docx", "pdf"].includes(ext || "")) {
    return <FileText className="w-12 h-12" />;
  }

  return <File className="w-12 h-12" />;
}

function getFileType(fileName: string, size: number): string {
  const ext = fileName.split(".").pop()?.toUpperCase();
  const sizeStr = formatFileSize(size);

  if (ext === fileName.toUpperCase()) {
    return sizeStr;
  }

  return `${ext} • ${sizeStr}`;
}

function getFolderName(folderPath: string): string {
  const parts = folderPath.split("/").filter(Boolean);
  return parts[parts.length - 1] || folderPath;
}

function getModifiedTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - new Date(date).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const weeks = Math.floor(days / 7);

  if (hours < 24) return `Modified ${hours}h ago`;
  if (days < 7) return `Modified ${days}d ago`;
  return `Modified ${weeks}w ago`;
}

export function FileGrid({
  objects,
  folders,
  onNavigateToFolder,
  onPreviewFile,
  onDeleteObject,
  onDeleteFolder,
  onDownloadFile,
  deleting,
  isCreatingFile,
  newFileName = "",
  onNewFileNameChange,
  uploadingNewFile,
  onCancelNewFile,
}: FileGridProps) {
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());

  const toggleSelection = (key: string) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(key)) {
      newSelected.delete(key);
    } else {
      newSelected.add(key);
    }
    setSelectedItems(newSelected);
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 p-6">
      {/* New file inline card */}
      {isCreatingFile && (
        <div className="relative bg-vault-card border border-vault-border rounded-lg p-4">
          {/* Cancel button */}
          <button
            onClick={onCancelNewFile}
            className="absolute top-2 right-2 p-1 text-vault-text-muted hover:text-vault-text rounded transition-colors"
          >
            <X className="w-3 h-3" />
          </button>

          {/* File icon */}
          <div className="flex items-center justify-center w-16 h-16 bg-vault-selected rounded-lg mb-3 mx-auto text-vault-text-muted">
            {uploadingNewFile ? (
              <RefreshCw className="w-12 h-12 animate-spin" />
            ) : (
              <File className="w-12 h-12" />
            )}
          </div>

          {/* Name input */}
          <div className="text-center">
            <input
              type="text"
              value={newFileName}
              onChange={e => onNewFileNameChange?.(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Escape") onCancelNewFile?.();
              }}
              placeholder="filename.txt"
              autoFocus
              disabled={uploadingNewFile}
              className="w-full bg-transparent border-b border-vault-border text-sm text-vault-text text-center outline-none placeholder-vault-text-muted pb-0.5 disabled:opacity-50"
            />
            <p className="text-xs text-vault-text-muted mt-1.5">
              {uploadingNewFile ? "Uploading…" : "Stop typing to upload"}
            </p>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-center mt-3 pt-3 border-t border-vault-border">
            <span className="text-xs text-vault-text-muted">New file</span>
          </div>
        </div>
      )}

      {/* Folders */}
      {folders.map(folder => {
        const isSelected = selectedItems.has(folder);
        return (
          <div
            key={folder}
            className={`relative bg-[#131411] border rounded-lg p-4 cursor-pointer hover:border-vault-border-light transition-all group ${
              isSelected ? "border-vault-accent" : "border-vault-border"
            }`}
            onClick={() => onNavigateToFolder(folder)}
          >
            {/* Selection checkbox */}
            <button
              onClick={e => {
                e.stopPropagation();
                toggleSelection(folder);
              }}
              className={`absolute top-3 right-3 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                isSelected
                  ? "bg-vault-accent border-vault-accent"
                  : "border-vault-border-light bg-transparent opacity-0 group-hover:opacity-100"
              }`}
            >
              {isSelected && <Check className="w-3 h-3 text-vault-bg" />}
            </button>

            {/* Folder icon */}
            <div className="flex items-center justify-center w-16 h-16 bg-vault-selected rounded-lg mb-3 mx-auto">
              <Folder className="w-12 h-12 text-yellow-500" />
            </div>

            {/* Folder info */}
            <div className="text-center">
              <h3 className="text-sm font-medium text-vault-text truncate mb-1">
                {getFolderName(folder)}
              </h3>
              <p className="text-xs text-vault-text-muted">
                124 OBJECTS • 1.2 GB
              </p>
            </div>

            {/* Modified info */}
            <div className="flex items-center justify-center gap-2 mt-3 pt-3 border-t border-vault-border">
              <div className="w-5 h-5 rounded-full bg-orange-500 flex items-center justify-center text-xs text-white font-semibold">
                A
              </div>
              <span className="text-xs text-vault-text-muted">
                Modified 2d ago
              </span>
            </div>
          </div>
        );
      })}

      {/* Files */}
      {objects.map(obj => {
        const isSelected = selectedItems.has(obj.key);
        return (
          <div
            key={obj.key}
            className={`relative bg-vault-card border rounded-lg p-4 cursor-pointer hover:border-vault-border-light transition-all group ${
              isSelected ? "border-vault-accent" : "border-vault-border"
            }`}
            onClick={() => onPreviewFile(obj.key, obj.name)}
          >
            {/* Selection checkbox */}
            <button
              onClick={e => {
                e.stopPropagation();
                toggleSelection(obj.key);
              }}
              className={`absolute top-3 right-3 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                isSelected
                  ? "bg-vault-accent border-vault-accent"
                  : "border-vault-border-light bg-transparent opacity-0 group-hover:opacity-100"
              }`}
            >
              {isSelected && <Check className="w-3 h-3 text-vault-bg" />}
            </button>

            {/* File icon */}
            <div className="flex items-center justify-center w-16 h-16 bg-vault-selected rounded-lg mb-3 mx-auto text-vault-text-muted">
              {getFileIcon(obj.name)}
            </div>

            {/* File info */}
            <div className="text-center">
              <h3 className="text-sm font-medium text-vault-text truncate mb-1">
                {obj.name}
              </h3>
              <p className="text-xs text-vault-text-muted uppercase">
                {getFileType(obj.name, obj.size)}
              </p>
            </div>

            {/* Modified info */}
            <div className="flex items-center justify-center gap-2 mt-3 pt-3 border-t border-vault-border">
              <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center text-xs text-white font-semibold">
                {obj.name && obj.name[0] ? obj.name[0].toUpperCase() : "F"}
              </div>
              <span className="text-xs text-vault-text-muted">
                {getModifiedTime(obj.lastModified)}
              </span>
            </div>

            {/* Action buttons on hover */}
            <div className="absolute inset-0 bg-vault-bg/80 rounded-lg flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={e => {
                  e.stopPropagation();
                  onPreviewFile(obj.key, obj.name);
                }}
                className="p-2 bg-vault-card hover:bg-vault-selected rounded-lg text-vault-text-muted hover:text-vault-text transition-colors"
                title="Preview"
              >
                <Eye className="w-4 h-4" />
              </button>
              <button
                onClick={e => {
                  e.stopPropagation();
                  onDownloadFile(obj.key);
                }}
                className="p-2 bg-vault-card hover:bg-vault-selected rounded-lg text-vault-text-muted hover:text-vault-text transition-colors"
                title="Download"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                onClick={e => {
                  e.stopPropagation();
                  onDeleteObject(obj.key);
                }}
                disabled={deleting === obj.key}
                className="p-2 bg-vault-card hover:bg-vault-selected rounded-lg text-vault-text-muted hover:text-red-400 transition-colors disabled:opacity-50"
                title="Delete"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
