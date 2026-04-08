import { useCallback, useEffect, useState } from "react";
import { Database, Search as SearchIcon, AlertCircle } from "lucide-react";
import type { ProviderProfile } from "@tack/shared";
import { useSearch } from "./hooks";
import { FileExplorer, UploadDialog, FilePreview } from "./components";
import { AppProvider } from "./contexts/AppContext";
import { StorageProvider, useStorageContext } from "./contexts/StorageContext";
import { SetupWizard } from "./components/SetupWizard/SetupWizard";
import { api } from "./api";
import { Layout } from "./components/Layout/Layout";
import { StatusBar } from "./components/StatusBar/StatusBar";
import { Header } from "./components/Header/Header";
import { NavigationSidebar } from "./components/NavigationSidebar/NavigationSidebar";

function ConfigurationError({
  error,
  onRetry,
}: {
  error: string;
  onRetry: () => void;
}) {
  const isCredentialsError =
    error.toLowerCase().includes("credential") ||
    error.toLowerCase().includes("failed to list buckets");

  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="max-w-lg text-center">
        <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-red-900/30 flex items-center justify-center">
          <AlertCircle className="w-8 h-8 text-red-400" />
        </div>
        <h2 className="text-xl font-semibold mb-2 text-vault-text">
          {isCredentialsError ? "Storage Not Configured" : "Connection Error"}
        </h2>
        <p className="text-vault-text-secondary mb-6">
          {isCredentialsError
            ? "Please configure your cloud storage credentials to get started."
            : error}
        </p>

        {isCredentialsError && (
          <div className="text-left bg-vault-card rounded-lg p-4 mb-6 border border-vault-border">
            <p className="text-sm text-vault-text-secondary mb-3">
              Create a <code className="text-primary-400">.env</code> file in
              the project root:
            </p>
            <pre className="text-xs bg-vault-bg rounded p-3 overflow-x-auto text-vault-text-secondary">
              {`# AWS S3
TACK_PROVIDER=s3
AWS_ACCESS_KEY_ID=your-key
AWS_SECRET_ACCESS_KEY=your-secret
AWS_REGION=us-east-1

# Or Google Cloud Storage
TACK_PROVIDER=gcs
GOOGLE_APPLICATION_CREDENTIALS=/path/to/key.json

# Or Azure Blob Storage
TACK_PROVIDER=azure
AZURE_STORAGE_CONNECTION_STRING=your-string`}
            </pre>
          </div>
        )}

        <button
          onClick={onRetry}
          className="px-4 py-2 bg-primary-600 hover:bg-primary-700 rounded-lg font-medium transition-colors"
        >
          Retry Connection
        </button>
      </div>
    </div>
  );
}

function AppContent({
  onReset,
  onAddProvider,
  profiles,
  activeProfileId,
  refreshProfiles,
}: {
  onReset: () => void;
  onAddProvider: () => void;
  profiles: ProviderProfile[];
  activeProfileId: string | null;
  refreshProfiles: () => Promise<void>;
}) {
  const storage = useStorageContext();
  const [search, searchActions] = useSearch(storage.currentBucket);
  const [showUpload, setShowUpload] = useState(false);
  const [previewFile, setPreviewFile] = useState<{
    key: string;
    name: string;
  } | null>(null);

  const handleActivate = useCallback(
    async (id: string) => {
      await api.activateProfile(id);
      await storage.loadBuckets();
      await refreshProfiles();
    },
    [storage, refreshProfiles],
  );

  const handleRemove = useCallback(
    async (id: string) => {
      await api.removeProfile(id);
      await refreshProfiles();
    },
    [refreshProfiles],
  );

  const displayObjects = search.isSearching ? search.results : storage.objects;
  const displayFolders = search.isSearching ? [] : storage.folders;

  if (
    storage.error &&
    storage.buckets.length === 0 &&
    !storage.bucketsLoading
  ) {
    return (
      <Layout statusBar={<StatusBar />}>
        <ConfigurationError
          error={storage.error}
          onRetry={storage.loadBuckets}
        />
      </Layout>
    );
  }

  return (
    <Layout
      sidebar={<NavigationSidebar />}
      statusBar={<StatusBar />}
      header={
        <Header
          searchProps={{
            query: search.query,
            onQueryChange: searchActions.setQuery,
            onClear: searchActions.clear,
            loading: search.loading,
            disabled: !storage.currentBucket,
          }}
          onReset={onReset}
          profiles={profiles}
          activeProfileId={activeProfileId}
          onActivate={handleActivate}
          onRemove={handleRemove}
          onAddProvider={onAddProvider}
        />
      }
    >
      {/* Error banner (if bucket loaded but operation failed) */}
      {storage.error && storage.buckets.length > 0 && (
        <div className="flex items-center gap-3 px-6 py-3 bg-red-900/30 border-b border-red-800 text-red-300 mb-4 rounded-lg">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm">{storage.error}</p>
        </div>
      )}

      {/* Search results indicator */}
      {search.isSearching && (
        <div className="flex items-center gap-2 px-6 py-2 bg-primary-900/30 border-b border-primary-800 text-primary-300 mb-4 rounded-lg">
          <SearchIcon className="w-4 h-4" />
          <p className="text-sm">
            Search results for "{search.query}"{" "}
            <span className="text-primary-400">
              ({search.results.length} found)
            </span>
            <button
              onClick={searchActions.clear}
              className="ml-2 underline hover:no-underline"
            >
              Clear
            </button>
          </p>
        </div>
      )}

      {storage.currentBucket ? (
        <FileExplorer
          objects={displayObjects}
          folders={displayFolders}
          currentPrefix={storage.currentPrefix}
          loading={storage.objectsLoading}
          hasMore={storage.hasMore && !search.isSearching}
          onNavigateToFolder={prefix => {
            searchActions.clear();
            storage.navigateToFolder(prefix);
          }}
          onNavigateUp={() => {
            searchActions.clear();
            storage.navigateUp();
          }}
          onLoadMore={storage.loadMore}
          onUploadClick={() => setShowUpload(true)}
          onCreateFolder={storage.createFolder}
          onCreateFile={storage.uploadFile}
          onDeleteObject={storage.deleteObject}
          onDeleteFolder={storage.deleteFolder}
          onPreviewFile={(key, name) => setPreviewFile({ key, name })}
          bucket={storage.currentBucket}
        />
      ) : (
        <div className="flex-1 flex items-center justify-center text-vault-text-muted h-full">
          <div className="text-center">
            <Database className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg">Select a bucket to get started</p>
          </div>
        </div>
      )}

      {/* Upload dialog */}
      <UploadDialog
        isOpen={showUpload}
        onClose={() => setShowUpload(false)}
        onUpload={storage.uploadFile}
        currentPath={storage.currentPrefix}
      />

      {/* File preview */}
      <FilePreview
        isOpen={!!previewFile}
        onClose={() => setPreviewFile(null)}
        bucket={storage.currentBucket}
        fileKey={previewFile?.key ?? null}
        fileName={previewFile?.name ?? ""}
        onSave={storage.saveObject}
      />
    </Layout>
  );
}

function App() {
  const [statusChecked, setStatusChecked] = useState(false);
  const [isConfigured, setIsConfigured] = useState(false);
  const [isAddingProvider, setIsAddingProvider] = useState(false);
  const [profiles, setProfiles] = useState<ProviderProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);

  const refreshProfiles = useCallback(async () => {
    try {
      const status = await api.getSetupStatus();
      setProfiles(status.profiles ?? []);
      setActiveProfileId(status.activeProfileId ?? null);
      setIsConfigured(status.configured);
    } catch {
      // ignore — app will surface errors via storage context
    }
  }, []);

  useEffect(() => {
    api
      .getSetupStatus()
      .then(s => {
        setIsConfigured(s.configured);
        setProfiles(s.profiles ?? []);
        setActiveProfileId(s.activeProfileId ?? null);
      })
      .catch(() => {
        // If status check fails, assume configured and let the app handle errors
        setIsConfigured(true);
      })
      .finally(() => setStatusChecked(true));
  }, []);

  if (!statusChecked) {
    return (
      <div className="min-h-screen bg-[#11110f] flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-vault-border border-t-vault-text-muted rounded-full animate-spin" />
      </div>
    );
  }

  if (!isConfigured || isAddingProvider) {
    return (
      <SetupWizard
        onComplete={async () => {
          await refreshProfiles();
          setIsConfigured(true);
          setIsAddingProvider(false);
        }}
        isReconfiguring={isAddingProvider}
        onCancel={
          isAddingProvider ? () => setIsAddingProvider(false) : undefined
        }
      />
    );
  }

  return (
    <AppProvider>
      <StorageProvider>
        <AppContent
          onReset={() => {
            setProfiles([]);
            setActiveProfileId(null);
            setIsConfigured(false);
            setIsAddingProvider(false);
          }}
          onAddProvider={() => setIsAddingProvider(true)}
          profiles={profiles}
          activeProfileId={activeProfileId}
          refreshProfiles={refreshProfiles}
        />
      </StorageProvider>
    </AppProvider>
  );
}

export default App;
