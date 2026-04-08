import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import type { Bucket, StorageObject } from "@tack/shared";
import { api } from "../api";

export interface StorageState {
  buckets: Bucket[];
  currentBucket: string | null;
  currentPrefix: string;
  objects: StorageObject[];
  folders: string[];
  bucketsLoading: boolean;
  objectsLoading: boolean;
  loading: boolean;
  error: string | null;
  hasMore: boolean;
}

export interface StorageActions {
  loadBuckets: () => Promise<void>;
  selectBucket: (bucket: string) => void;
  navigateToFolder: (prefix: string) => void;
  navigateUp: () => void;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
  uploadFile: (
    file: File,
    onProgress?: (progress: number) => void,
  ) => Promise<void>;
  deleteObject: (key: string) => Promise<void>;
  createFolder: (name: string) => Promise<void>;
  deleteFolder: (prefix: string) => Promise<void>;
  saveObject: (
    key: string,
    content: string,
    contentType: string,
  ) => Promise<void>;
}

export type StorageContextType = StorageState & StorageActions;

const StorageContext = createContext<StorageContextType | undefined>(undefined);

export function StorageProvider({ children }: { children: React.ReactNode }) {
  const [buckets, setBuckets] = useState<Bucket[]>([]);
  const [currentBucket, setCurrentBucket] = useState<string | null>(null);
  const [currentPrefix, setCurrentPrefix] = useState("");
  const [objects, setObjects] = useState<StorageObject[]>([]);
  const [folders, setFolders] = useState<string[]>([]);
  const [bucketsLoading, setBucketsLoading] = useState(false);
  const [objectsLoading, setObjectsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [continuationToken, setContinuationToken] = useState<
    string | undefined
  >();
  const [hasMore, setHasMore] = useState(false);

  const loadBuckets = useCallback(async () => {
    setBucketsLoading(true);
    setError(null);
    try {
      const result = await api.listBuckets();
      setBuckets(result);
      // Keep current selection only if it exists in the new list; otherwise auto-select first
      const firstBucketName = result[0]?.name ?? null;
      setCurrentBucket(prev =>
        prev && result.some(b => b.name === prev) ? prev : firstBucketName,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to list buckets");
    } finally {
      setBucketsLoading(false);
    }
  }, []);

  const loadObjects = useCallback(
    async (bucket: string, prefix: string, append = false) => {
      setObjectsLoading(true);
      setError(null);
      try {
        const result = await api.listObjects(
          bucket,
          prefix,
          append ? continuationToken : undefined,
        );

        setObjects(prev =>
          append ? [...prev, ...result.objects] : result.objects,
        );
        setFolders(prev =>
          append ? [...prev, ...result.folders] : result.folders,
        );
        setContinuationToken(result.nextContinuationToken);
        setHasMore(result.isTruncated);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to list objects");
      } finally {
        setObjectsLoading(false);
      }
    },
    [continuationToken],
  );

  const selectBucket = useCallback((bucket: string) => {
    setCurrentBucket(bucket);
    setCurrentPrefix("");
    setObjects([]);
    setFolders([]);
    setContinuationToken(undefined);
  }, []);

  const navigateToFolder = useCallback((prefix: string) => {
    setCurrentPrefix(prefix);
    setObjects([]);
    setFolders([]);
    setContinuationToken(undefined);
  }, []);

  const navigateUp = useCallback(() => {
    setCurrentPrefix(prev => {
      if (!prev) return "";
      const parts = prev.split("/").filter(Boolean);
      parts.pop();
      return parts.length > 0 ? `${parts.join("/")}/` : "";
    });
  }, []);

  // Effect to load objects when bucket or prefix changes
  // We need to be careful not to trigger recursive loops or double fetches
  // The original hook had this effect.
  useEffect(() => {
    if (currentBucket) {
      // We reset objects/folders when bucket/prefix explicitly changes via setters
      // so here we just load.
      // But wait, the setters cleared the list.
      // And append is false by default.
      // We need to ensure we don't load with stale token if we just changed bucket.
      // In selectBucket we clear token.
      // So this is safe.
      loadObjects(currentBucket, currentPrefix, false);
    }
  }, [currentBucket, currentPrefix, loadObjects]);

  const loadMore = useCallback(async () => {
    if (!currentBucket || !hasMore || objectsLoading) return;
    await loadObjects(currentBucket, currentPrefix, true);
  }, [currentBucket, currentPrefix, hasMore, objectsLoading, loadObjects]);

  const refresh = useCallback(async () => {
    if (!currentBucket) return;
    // Clearing token to restart listing from beginning?
    // But loadObjects uses continuationToken from state if append is true.
    // If append is false, it ignores token state for API call (usually) but we passed it?
    // Wait, in loadObjects: `append ? continuationToken : undefined`.
    // So if append is false, token is ignored in request.
    // And result sets new token.
    await loadObjects(currentBucket, currentPrefix, false);
  }, [currentBucket, currentPrefix, loadObjects]);

  const uploadFile = useCallback(
    async (file: File, onProgress?: (progress: number) => void) => {
      if (!currentBucket) throw new Error("No bucket selected");
      const key = currentPrefix + file.name;
      await api.uploadFile(currentBucket, key, file, onProgress);
      await refresh();
    },
    [currentBucket, currentPrefix, refresh],
  );

  const deleteObject = useCallback(
    async (key: string) => {
      if (!currentBucket) throw new Error("No bucket selected");
      await api.deleteObject(currentBucket, key);
      await refresh();
    },
    [currentBucket, refresh],
  );

  const createFolder = useCallback(
    async (name: string) => {
      if (!currentBucket) throw new Error("No bucket selected");
      const path = currentPrefix + name;
      await api.createFolder(currentBucket, path);
      await refresh();
    },
    [currentBucket, currentPrefix, refresh],
  );

  const deleteFolder = useCallback(
    async (prefix: string) => {
      if (!currentBucket) throw new Error("No bucket selected");
      await api.deleteFolder(currentBucket, prefix);
      await refresh();
    },
    [currentBucket, refresh],
  );

  const saveObject = useCallback(
    async (key: string, content: string, contentType: string) => {
      if (!currentBucket) throw new Error("No bucket selected");
      await api.saveTextContent(currentBucket, key, content, contentType);
      await refresh();
    },
    [currentBucket, refresh],
  );

  // Initial load buckets
  useEffect(() => {
    loadBuckets();
  }, [loadBuckets]);

  const value = useMemo(
    () => ({
      buckets,
      currentBucket,
      currentPrefix,
      objects,
      folders,
      bucketsLoading,
      objectsLoading,
      loading: bucketsLoading || objectsLoading,
      error,
      hasMore,
      loadBuckets,
      selectBucket,
      navigateToFolder,
      navigateUp,
      loadMore,
      refresh,
      uploadFile,
      deleteObject,
      createFolder,
      deleteFolder,
      saveObject,
    }),
    [
      buckets,
      currentBucket,
      currentPrefix,
      objects,
      folders,
      bucketsLoading,
      objectsLoading,
      error,
      hasMore,
      loadBuckets,
      selectBucket,
      navigateToFolder,
      navigateUp,
      loadMore,
      refresh,
      uploadFile,
      deleteObject,
      createFolder,
      deleteFolder,
      saveObject,
    ],
  );

  return (
    <StorageContext.Provider value={value}>{children}</StorageContext.Provider>
  );
}

export function useStorageContext() {
  const context = useContext(StorageContext);
  if (context === undefined) {
    throw new Error("useStorageContext must be used within a StorageProvider");
  }
  return context;
}
