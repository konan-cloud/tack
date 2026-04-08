import { useState, useRef } from "react";
import { Upload, X, CheckCircle, AlertCircle, Loader2 } from "lucide-react";

interface UploadDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (
    file: File,
    onProgress: (progress: number) => void,
  ) => Promise<void>;
  currentPath: string;
}

interface UploadItem {
  file: File;
  progress: number;
  status: "pending" | "uploading" | "complete" | "error";
  error?: string;
}

export function UploadDialog({
  isOpen,
  onClose,
  onUpload,
  currentPath,
}: UploadDialogProps) {
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const newUploads: UploadItem[] = Array.from(files).map(file => ({
      file,
      progress: 0,
      status: "pending" as const,
    }));

    setUploads(prev => [...prev, ...newUploads]);

    for (let i = 0; i < newUploads.length; i++) {
      const upload = newUploads[i]!;
      const index = uploads.length + i;

      setUploads(prev =>
        prev.map((u, idx) =>
          idx === index ? { ...u, status: "uploading" } : u,
        ),
      );

      try {
        await onUpload(upload.file, progress => {
          setUploads(prev =>
            prev.map((u, idx) => (idx === index ? { ...u, progress } : u)),
          );
        });

        setUploads(prev =>
          prev.map((u, idx) =>
            idx === index ? { ...u, status: "complete", progress: 100 } : u,
          ),
        );
      } catch (error) {
        setUploads(prev =>
          prev.map((u, idx) =>
            idx === index
              ? {
                  ...u,
                  status: "error",
                  error:
                    error instanceof Error ? error.message : "Upload failed",
                }
              : u,
          ),
        );
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const removeUpload = (index: number) => {
    setUploads(prev => prev.filter((_, i) => i !== index));
  };

  const handleClose = () => {
    setUploads([]);
    onClose();
  };

  const allComplete =
    uploads.length > 0 &&
    uploads.every(u => u.status === "complete" || u.status === "error");

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-vault-card rounded-xl shadow-xl w-full max-w-lg mx-4">
        <div className="flex items-center justify-between px-6 py-4 border-b border-vault-border">
          <h2 className="text-lg font-semibold">Upload Files</h2>
          <button
            onClick={handleClose}
            className="text-vault-text-muted hover:text-vault-text transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-sm text-vault-text-secondary mb-4">
            Uploading to:{" "}
            <span className="text-vault-text font-mono">
              /{currentPath || "(root)"}
            </span>
          </p>

          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
              isDragging
                ? "border-vault-accent bg-vault-accent/10"
                : "border-vault-border hover:border-vault-border-light"
            }`}
          >
            <Upload className="w-10 h-10 mx-auto mb-3 text-vault-text-muted" />
            <p className="text-sm text-vault-text-secondary">
              Drag & drop files here, or{" "}
              <span className="text-vault-accent">browse</span>
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={e => handleFiles(e.target.files)}
              className="hidden"
            />
          </div>

          {uploads.length > 0 && (
            <div className="mt-4 space-y-2 max-h-64 overflow-y-auto">
              {uploads.map((upload, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 p-3 bg-vault-selected/50 rounded-lg"
                >
                  {upload.status === "uploading" && (
                    <Loader2 className="w-4 h-4 text-vault-accent animate-spin flex-shrink-0" />
                  )}
                  {upload.status === "complete" && (
                    <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                  )}
                  {upload.status === "error" && (
                    <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                  )}
                  {upload.status === "pending" && (
                    <div className="w-4 h-4 rounded-full border-2 border-vault-text-muted flex-shrink-0" />
                  )}

                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate">{upload.file.name}</p>
                    {upload.status === "uploading" && (
                      <div className="mt-1 h-1 bg-vault-border rounded-full overflow-hidden">
                        <div
                          className="h-full bg-vault-accent transition-all duration-300"
                          style={{ width: `${upload.progress}%` }}
                        />
                      </div>
                    )}
                    {upload.error && (
                      <p className="text-xs text-red-400 mt-1">
                        {upload.error}
                      </p>
                    )}
                  </div>

                  {(upload.status === "complete" ||
                    upload.status === "error") && (
                    <button
                      onClick={() => removeUpload(index)}
                      className="text-vault-text-muted hover:text-vault-text"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-700">
          <button
            onClick={handleClose}
            className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
          >
            {allComplete ? "Done" : "Cancel"}
          </button>
        </div>
      </div>
    </div>
  );
}
