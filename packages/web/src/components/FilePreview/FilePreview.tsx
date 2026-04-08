import { useState, useEffect } from "react";
import {
  X,
  Download,
  FileText,
  Image,
  File,
  Loader2,
  Pencil,
  Save,
  RotateCcw,
} from "lucide-react";
import type { FilePreview as FilePreviewType } from "@tack/shared";
import { api } from "../../api";
import { getMonacoLanguage, isEditable } from "../../utils/monacoLanguage";
import { MonacoEditor } from "../FileEditor/MonacoEditor";

interface FilePreviewProps {
  isOpen: boolean;
  onClose: () => void;
  bucket: string | null;
  fileKey: string | null;
  fileName: string;
  onSave?: (key: string, content: string, contentType: string) => Promise<void>;
}

export function FilePreview({
  isOpen,
  onClose,
  bucket,
  fileKey,
  fileName,
  onSave,
}: FilePreviewProps) {
  const [preview, setPreview] = useState<FilePreviewType | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Editor state
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState("");
  const [originalContent, setOriginalContent] = useState("");
  const [loadingFullContent, setLoadingFullContent] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const isDirty = editedContent !== originalContent;

  // Handle Ctrl+S (save) and Escape (close/discard) when Monaco doesn't have focus
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        if (isEditing && isDirty && !isSaving) handleSave();
      }
      if (e.key === "Escape") {
        if (isEditing) handleDiscard();
        else onClose();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isEditing, isDirty, isSaving]);

  useEffect(() => {
    if (!isOpen || !bucket || !fileKey) {
      setPreview(null);
      setIsEditing(false);
      setEditedContent("");
      setOriginalContent("");
      return;
    }

    const loadPreview = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await api.getFilePreview(bucket, fileKey);
        setPreview(result);
        // Pre-populate editor content from truncated preview
        if (result.previewType === "text" && result.data) {
          setEditedContent(result.data);
          setOriginalContent(result.data);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load preview");
      } finally {
        setLoading(false);
      }
    };

    loadPreview();
  }, [isOpen, bucket, fileKey]);

  const handleEditClick = async () => {
    if (!bucket || !fileKey || !preview) return;
    // Fetch full file if the preview was truncated
    if (preview.truncated) {
      setLoadingFullContent(true);
      try {
        const url = await api.getDownloadUrl(bucket, fileKey);
        const response = await fetch(url);
        const text = await response.text();
        setEditedContent(text);
        setOriginalContent(text);
      } catch (err) {
        console.error("Failed to fetch full file content:", err);
      } finally {
        setLoadingFullContent(false);
      }
    }
    setIsEditing(true);
  };

  const handleDiscard = () => {
    setEditedContent(originalContent);
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!fileKey || !preview || !onSave) return;
    setIsSaving(true);
    try {
      await onSave(fileKey, editedContent, preview.contentType);
      setOriginalContent(editedContent);
      setIsEditing(false);
    } catch (err) {
      console.error("Save failed:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownload = async () => {
    if (!bucket || !fileKey) return;
    try {
      const url = await api.getDownloadUrl(bucket, fileKey);
      window.open(url, "_blank");
    } catch (err) {
      console.error("Download failed:", err);
    }
  };

  if (!isOpen) return null;

  const canEdit =
    preview?.previewType === "text" && isEditable(fileName) && !!onSave;
  const monacoLanguage = getMonacoLanguage(fileName) ?? "plaintext";

  const renderPreviewContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 text-vault-accent animate-spin" />
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center justify-center h-96 text-vault-text-secondary">
          <File className="w-12 h-12 mb-3" />
          <p>{error}</p>
        </div>
      );
    }

    if (!preview) {
      return (
        <div className="flex flex-col items-center justify-center h-96 text-vault-text-secondary">
          <File className="w-12 h-12 mb-3" />
          <p>No preview available</p>
        </div>
      );
    }

    switch (preview.previewType) {
      case "image":
        return (
          <div className="flex items-center justify-center p-4 bg-vault-bg rounded-lg">
            <img
              src={preview.url}
              alt={fileName}
              className="max-w-full max-h-[60vh] object-contain rounded"
            />
          </div>
        );

      case "text":
        if (isEditing || (canEdit && loadingFullContent)) {
          if (loadingFullContent) {
            return (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="w-6 h-6 text-vault-accent animate-spin" />
              </div>
            );
          }
          return (
            <MonacoEditor
              value={editedContent}
              language={monacoLanguage}
              readOnly={false}
              onChange={setEditedContent}
              onSave={isDirty && !isSaving ? handleSave : undefined}
              onDiscard={handleDiscard}
            />
          );
        }

        if (canEdit) {
          // Read-only Monaco for editable file types
          return (
            <MonacoEditor
              value={editedContent}
              language={monacoLanguage}
              readOnly
            />
          );
        }

        // Plain <pre> for non-editable text types
        return (
          <div className="bg-vault-bg rounded-lg p-4 overflow-auto max-h-[60vh]">
            <pre className="text-sm text-vault-text-secondary whitespace-pre-wrap font-mono">
              {preview.data}
            </pre>
            {preview.truncated && (
              <p className="text-xs text-vault-text-muted mt-4 text-center">
                Preview truncated. Download for full content.
              </p>
            )}
          </div>
        );

      case "pdf":
        return (
          <div className="bg-vault-bg rounded-lg overflow-hidden">
            <iframe
              src={preview.url}
              title={fileName}
              className="w-full h-[60vh]"
            />
          </div>
        );

      default:
        return (
          <div className="flex flex-col items-center justify-center h-96 text-vault-text-secondary">
            <File className="w-16 h-16 mb-4" />
            <p className="text-lg mb-2">Preview not available</p>
            <p className="text-sm">Content type: {preview.contentType}</p>
          </div>
        );
    }
  };

  const PreviewIcon =
    preview?.previewType === "image"
      ? Image
      : preview?.previewType === "text"
        ? FileText
        : File;

  // Editor fills modal; plain previews scroll normally
  const isMonacoView = preview?.previewType === "text" && canEdit;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div
        className={`bg-vault-card rounded-xl shadow-xl w-full max-w-4xl mx-4 flex flex-col ${
          isMonacoView ? "h-[90vh]" : "max-h-[90vh]"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-vault-border flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <PreviewIcon className="w-5 h-5 text-vault-text-muted flex-shrink-0" />
            <h2 className="text-lg font-semibold truncate">{fileName}</h2>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Edit / Save / Discard */}
            {canEdit && !isEditing && (
              <button
                onClick={handleEditClick}
                disabled={loadingFullContent}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-vault-text-secondary border border-vault-border hover:bg-vault-selected rounded-lg transition-colors disabled:opacity-50"
              >
                {loadingFullContent ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Pencil className="w-4 h-4" />
                )}
                Edit
              </button>
            )}
            {isEditing && (
              <>
                <button
                  onClick={handleDiscard}
                  disabled={isSaving}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-vault-text-secondary border border-vault-border hover:bg-vault-selected rounded-lg transition-colors disabled:opacity-50"
                >
                  <RotateCcw className="w-4 h-4" />
                  Discard
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving || !isDirty}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-vault-bg bg-vault-accent hover:bg-vault-accent/80 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {isSaving ? "Saving…" : "Save"}
                </button>
              </>
            )}

            {/* Download */}
            {!isEditing && (
              <button
                onClick={handleDownload}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-vault-bg bg-vault-accent hover:bg-vault-accent/80 rounded-lg transition-colors"
              >
                <Download className="w-4 h-4" />
                Download
              </button>
            )}

            {/* Close */}
            <button
              onClick={onClose}
              className="text-vault-text-muted hover:text-vault-text transition-colors p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div
          className={`flex-1 min-h-0 ${isMonacoView ? "" : "overflow-auto p-6"}`}
        >
          {renderPreviewContent()}
        </div>

        {/* Footer */}
        {preview && (
          <div className="px-6 py-3 border-t border-vault-border text-xs text-vault-text-muted flex-shrink-0">
            Type: {preview.contentType}
            {isEditing && isDirty && (
              <span className="ml-3 text-yellow-500">● Unsaved changes</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
