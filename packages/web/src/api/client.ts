import type {
  Bucket,
  ListObjectsResponse,
  StorageObject,
  FilePreview,
  SearchResult,
  StorageConfig,
  ProviderProfile,
} from "@tack/shared";

const API_BASE = "/api";

async function fetchApi<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: {
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ message: "Request failed" }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  return response.json();
}

export const api = {
  // Buckets
  listBuckets: async (): Promise<Bucket[]> => {
    const result = await fetchApi<{ buckets: Bucket[] }>("/buckets");
    return result.buckets;
  },

  // Objects
  listObjects: async (
    bucket: string,
    prefix?: string,
    continuationToken?: string,
  ): Promise<ListObjectsResponse> => {
    const params = new URLSearchParams({ bucket });
    if (prefix) params.append("prefix", prefix);
    if (continuationToken)
      params.append("continuationToken", continuationToken);
    return fetchApi<ListObjectsResponse>(`/objects?${params}`);
  },

  getObjectMetadata: async (
    bucket: string,
    key: string,
  ): Promise<StorageObject> => {
    const params = new URLSearchParams({ bucket });
    return fetchApi<StorageObject>(
      `/objects/metadata/${encodeURIComponent(key)}?${params}`,
    );
  },

  getDownloadUrl: async (bucket: string, key: string): Promise<string> => {
    const params = new URLSearchParams({ bucket });
    const result = await fetchApi<{ url: string }>(
      `/objects/url/${encodeURIComponent(key)}?${params}`,
    );
    return result.url;
  },

  getFilePreview: async (bucket: string, key: string): Promise<FilePreview> => {
    const params = new URLSearchParams({ bucket });
    return fetchApi<FilePreview>(
      `/objects/preview/${encodeURIComponent(key)}?${params}`,
    );
  },

  uploadFile: async (
    bucket: string,
    key: string,
    file: File,
    onProgress?: (progress: number) => void,
  ): Promise<void> => {
    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();

    return new Promise((resolve, reject) => {
      xhr.upload.addEventListener("progress", e => {
        if (e.lengthComputable && onProgress) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      });

      xhr.addEventListener("load", () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve();
        } else {
          reject(new Error(`Upload failed: ${xhr.statusText}`));
        }
      });

      xhr.addEventListener("error", () => reject(new Error("Upload failed")));
      xhr.addEventListener("abort", () => reject(new Error("Upload aborted")));

      const params = new URLSearchParams({ bucket, key });
      xhr.open("POST", `${API_BASE}/objects/upload?${params}`);
      xhr.send(formData);
    });
  },

  saveTextContent: async (
    bucket: string,
    key: string,
    text: string,
    contentType: string,
  ): Promise<void> => {
    const blob = new Blob([text], { type: contentType });
    const file = new File([blob], key.split("/").pop() ?? key, {
      type: contentType,
    });
    await api.uploadFile(bucket, key, file);
  },

  deleteObject: async (bucket: string, key: string): Promise<void> => {
    await fetchApi("/objects", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bucket, key }),
    });
  },

  // Folders
  createFolder: async (bucket: string, path: string): Promise<void> => {
    await fetchApi("/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bucket, path }),
    });
  },

  deleteFolder: async (bucket: string, prefix: string): Promise<void> => {
    await fetchApi("/folders", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bucket, prefix }),
    });
  },

  // Setup
  getSetupStatus: async (): Promise<{
    configured: boolean;
    activeProfileId?: string | null;
    profiles?: ProviderProfile[];
  }> => {
    return fetchApi("/setup/status");
  },

  uploadGcsKey: async (file: File): Promise<{ path: string }> => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch(`${API_BASE}/setup/upload-key`, {
      method: "POST",
      body: formData,
    });
    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ message: "Upload failed" }));
      throw new Error(error.message || `HTTP ${response.status}`);
    }
    return response.json();
  },

  configure: async (
    config: StorageConfig & { name?: string },
  ): Promise<void> => {
    await fetchApi("/setup/configure", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    });
  },

  activateProfile: async (id: string): Promise<void> => {
    await fetchApi(`/setup/providers/${encodeURIComponent(id)}/activate`, {
      method: "POST",
    });
  },

  removeProfile: async (id: string): Promise<void> => {
    await fetchApi(`/setup/providers/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  reset: async (): Promise<void> => {
    await fetchApi("/setup/reset", { method: "POST" });
  },

  // Search
  search: async (
    bucket: string,
    query: string,
    prefix?: string,
  ): Promise<SearchResult> => {
    const params = new URLSearchParams({ bucket, q: query });
    if (prefix) params.append("prefix", prefix);
    return fetchApi<SearchResult>(`/search?${params}`);
  },
};
