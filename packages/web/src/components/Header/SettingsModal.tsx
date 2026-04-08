import React, { useEffect, useRef, useState } from "react";
import {
  Cloud,
  Server,
  Database,
  Trash2,
  X,
  Loader2,
  Plus,
  CheckCircle2,
} from "lucide-react";
import type { ProviderProfile } from "@tack/shared";
import { api } from "../../api";

const PROVIDER_ICONS: Record<string, React.ReactNode> = {
  s3: <Cloud className="w-4 h-4" />,
  gcs: <Server className="w-4 h-4" />,
  azure: <Database className="w-4 h-4" />,
};

const PROVIDER_BADGES: Record<string, string> = {
  s3: "S3",
  gcs: "GCS",
  azure: "Azure",
};

interface SettingsModalProps {
  onClose: () => void;
  onReset: () => void;
  profiles: ProviderProfile[];
  activeProfileId: string | null;
  onActivate: (id: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
  onAddProvider: () => void;
}

export function SettingsModal({
  onClose,
  onReset,
  profiles,
  activeProfileId,
  onActivate,
  onRemove,
  onAddProvider,
}: SettingsModalProps) {
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
      onClose();
    }
  };

  const handleActivate = async (id: string) => {
    setActivatingId(id);
    setActionError(null);
    try {
      await onActivate(id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to activate");
    } finally {
      setActivatingId(null);
    }
  };

  const handleRemove = async (id: string) => {
    setRemovingId(id);
    setActionError(null);
    try {
      await onRemove(id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to remove");
    } finally {
      setRemovingId(null);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    setResetError(null);
    try {
      await api.reset();
      onReset();
    } catch (err) {
      setResetError(err instanceof Error ? err.message : "Reset failed");
      setResetting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
      onClick={handleBackdropClick}
    >
      <div
        ref={cardRef}
        className="bg-[#1a1917] border border-vault-border rounded-lg w-96 shadow-xl max-h-[80vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-vault-border shrink-0">
          <h2 className="text-sm font-semibold text-vault-text">Settings</h2>
          <button
            onClick={onClose}
            className="text-vault-text-muted hover:text-vault-text transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1">
          {/* Providers section */}
          <div className="px-5 pt-4 pb-2">
            <p className="text-xs font-semibold text-vault-text-muted uppercase tracking-wider mb-3">
              Providers
            </p>

            {profiles.length === 0 ? (
              <p className="text-xs text-vault-text-muted py-2">
                No providers configured.
              </p>
            ) : (
              <div className="flex flex-col gap-1">
                {profiles.map(profile => {
                  const isActive = profile.id === activeProfileId;
                  const isActivating = activatingId === profile.id;
                  const isRemoving = removingId === profile.id;
                  const busy = isActivating || isRemoving;
                  return (
                    <div
                      key={profile.id}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-md ${isActive ? "bg-[#2a2825]" : ""}`}
                    >
                      {/* Provider icon */}
                      <div className="text-vault-text-muted shrink-0">
                        {PROVIDER_ICONS[profile.provider] ?? (
                          <Database className="w-4 h-4" />
                        )}
                      </div>

                      {/* Name + type */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-vault-text truncate">
                          {profile.name}
                        </p>
                        <p className="text-xs text-vault-text-muted">
                          {PROVIDER_BADGES[profile.provider] ??
                            profile.provider}
                        </p>
                      </div>

                      {/* Active badge */}
                      {isActive && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-green-400 bg-green-900/20 px-2 py-0.5 rounded-full shrink-0">
                          Active
                        </span>
                      )}

                      {/* Activate button */}
                      {!isActive && (
                        <button
                          onClick={() => handleActivate(profile.id)}
                          disabled={
                            busy || activatingId !== null || removingId !== null
                          }
                          title="Set as active provider"
                          className="text-vault-text-muted hover:text-vault-text disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
                        >
                          {isActivating ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4" />
                          )}
                        </button>
                      )}

                      {/* Remove button */}
                      <button
                        onClick={() => handleRemove(profile.id)}
                        disabled={
                          busy || activatingId !== null || removingId !== null
                        }
                        title="Remove provider"
                        className="text-vault-text-muted hover:text-red-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
                      >
                        {isRemoving ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {actionError && (
              <p className="mt-2 text-xs text-red-400">{actionError}</p>
            )}

            {/* Add Provider button */}
            <button
              onClick={() => {
                onClose();
                onAddProvider();
              }}
              className="mt-3 w-full flex items-center gap-2 px-3 py-2 rounded-md border border-dashed border-vault-border hover:border-[#5a5548] hover:bg-[#11110f] text-vault-text-muted hover:text-vault-text text-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              Add Provider
            </button>
          </div>

          {/* Divider */}
          <div className="mx-5 border-t border-vault-border my-3" />

          {/* Full Reset */}
          <div className="pb-2">
            <button
              onClick={handleReset}
              disabled={resetting}
              className="w-full flex items-center gap-3 px-5 py-3 hover:bg-red-900/20 transition-colors text-left group disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <div className="w-8 h-8 rounded flex items-center justify-center bg-red-900/20 group-hover:bg-red-900/30 transition-colors shrink-0">
                {resetting ? (
                  <Loader2 className="w-4 h-4 text-red-400 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4 text-red-400" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-red-400">Full Reset</p>
                <p className="text-xs text-vault-text-muted">
                  {resetting
                    ? "Removing configuration…"
                    : "Remove all providers and start fresh"}
                </p>
              </div>
            </button>

            {resetError && (
              <p className="px-5 pb-3 text-xs text-red-400">{resetError}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
