import React, { ReactNode, useState } from "react";
import { Search, HelpCircle, Settings } from "lucide-react";
import type { ProviderProfile } from "@tack/shared";
import { SearchBar } from "../SearchBar/SearchBar";
import { NavigationTabs } from "./NavigationTabs";
import { SettingsModal } from "./SettingsModal";

interface HeaderProps {
  searchProps?: {
    query: string;
    onQueryChange: (query: string) => void;
    onClear: () => void;
    loading: boolean;
    disabled?: boolean;
  };
  onReset?: () => void;
  profiles?: ProviderProfile[];
  activeProfileId?: string | null;
  onActivate?: (id: string) => Promise<void>;
  onRemove?: (id: string) => Promise<void>;
  onAddProvider?: () => void;
  children?: ReactNode;
}

export function Header({
  searchProps,
  onReset,
  profiles = [],
  activeProfileId = null,
  onActivate,
  onRemove,
  onAddProvider,
}: HeaderProps) {
  const [showSettings, setShowSettings] = useState(false);
  return (
    <>
      <header className="flex items-center justify-between px-6 py-3 bg-[#11110F] border-b border-vault-border h-16 shrink-0 z-20">
        {/* Left: Branding and Breadcrumbs */}
        <div className="flex items-center space-x-4">
          {/* VAULT Logo */}
          <h1 className="text-lg font-bold tracking-tight text-vault-text mr-10">
            Tack
          </h1>

          {/* Breadcrumb Navigation */}
          <div className="hidden md:block">
            <NavigationTabs />
          </div>
        </div>

        {/* Center: Search */}
        <div className="flex-1 max-w-xl mx-8">
          {searchProps && (
            <SearchBar
              query={searchProps.query}
              onQueryChange={searchProps.onQueryChange}
              onClear={searchProps.onClear}
              loading={searchProps.loading}
              disabled={searchProps.disabled}
            />
          )}
        </div>

        {/* Right: Help, Settings, User */}
        <div className="flex items-center space-x-3">
          {/* <button className="text-vault-text-muted hover:text-vault-text transition-colors">
            <HelpCircle className="w-5 h-5" />
          </button> */}
          <button
            onClick={() => setShowSettings(true)}
            title="Settings"
            className="text-vault-text-muted hover:text-vault-text transition-colors"
          >
            <Settings className="w-5 h-5" />
          </button>
          {/* <UserMenu /> */}
        </div>
      </header>

      {showSettings && onReset && onActivate && onRemove && onAddProvider && (
        <SettingsModal
          onClose={() => setShowSettings(false)}
          onReset={() => {
            setShowSettings(false);
            onReset();
          }}
          profiles={profiles}
          activeProfileId={activeProfileId}
          onActivate={onActivate}
          onRemove={onRemove}
          onAddProvider={onAddProvider}
        />
      )}
    </>
  );
}
