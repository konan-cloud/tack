import React from "react";
import { Folder, FileText, Image, LayoutGrid } from "lucide-react";

export function LibrarySection() {
  return (
    <div className="flex flex-col space-y-1">
      <div className="px-3 pb-2 pt-2 text-xs font-semibold text-vault-text-muted uppercase tracking-wider">
        Library
      </div>

      {/* Placeholder items */}
      <button className="flex items-center space-x-3 w-full px-3 py-2 text-sm font-medium rounded-lg text-vault-text-secondary hover:bg-vault-selected/50 hover:text-vault-text transition-colors">
        <FileText className="w-4 h-4 text-vault-text-muted" />
        <span>Documents</span>
      </button>

      <button className="flex items-center space-x-3 w-full px-3 py-2 text-sm font-medium rounded-lg text-vault-text-secondary hover:bg-vault-selected/50 hover:text-vault-text transition-colors">
        <Image className="w-4 h-4 text-vault-text-muted" />
        <span>Project Assets</span>
      </button>

      <button className="flex items-center space-x-3 w-full px-3 py-2 text-sm font-medium rounded-lg text-vault-text-secondary hover:bg-vault-selected/50 hover:text-vault-text transition-colors">
        <LayoutGrid className="w-4 h-4 text-vault-text-muted" />
        <span>Design Resources</span>
      </button>
    </div>
  );
}
