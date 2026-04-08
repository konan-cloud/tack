import React from "react";
import { Github, Slack, Command } from "lucide-react";

export function IntegrationsSection() {
  return (
    <div className="flex flex-col space-y-1 mt-auto pt-4 border-t border-vault-border">
      <div className="px-3 pb-2 pt-2 text-xs font-semibold text-vault-text-muted uppercase tracking-wider">
        Integrations
      </div>

      {/* Placeholder items */}
      <button className="flex items-center justify-between w-full px-3 py-2 text-sm font-medium rounded-lg text-vault-text-secondary hover:bg-vault-selected/50 hover:text-vault-text transition-colors group">
        <div className="flex items-center space-x-3">
          <Github className="w-4 h-4 text-vault-text-muted group-hover:text-vault-text" />
          <span>GitHub</span>
        </div>
        <span className="text-[10px] text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded-full ring-1 ring-inset ring-emerald-500/20">
          Active
        </span>
      </button>

      <button className="flex items-center justify-between w-full px-3 py-2 text-sm font-medium rounded-lg text-vault-text-secondary hover:bg-vault-selected/50 hover:text-vault-text transition-colors group">
        <div className="flex items-center space-x-3">
          <Slack className="w-4 h-4 text-vault-text-muted group-hover:text-purple-400" />
          <span>Slack</span>
        </div>
      </button>

      <button className="flex items-center justify-between w-full px-3 py-2 text-sm font-medium rounded-lg text-vault-text-secondary hover:bg-vault-selected/50 hover:text-vault-text transition-colors group">
        <div className="flex items-center space-x-3">
          <Command className="w-4 h-4 text-vault-text-muted" />
          <span>CLI Tools</span>
        </div>
      </button>
    </div>
  );
}
