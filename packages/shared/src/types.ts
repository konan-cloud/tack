/**
 * Supported storage providers
 */
export type StorageProviderType = "s3" | "gcs" | "azure";

/**
 * A named, persisted provider profile (credentials + metadata)
 */
export interface ProviderProfile extends StorageConfig {
  id: string;
  name: string;
}

/**
 * Multi-provider config file format stored in ~/.tack/config.json
 */
export interface MultiProviderConfig {
  activeProfileId: string | null;
  profiles: ProviderProfile[];
}

/**
 * Configuration for storage providers
 */
export interface StorageConfig {
  provider: StorageProviderType;

  // AWS S3 specific
  s3?: {
    accessKeyId?: string;
    secretAccessKey?: string;
    region?: string;
    endpoint?: string;
  };

  // Google Cloud Storage specific
  gcs?: {
    projectId?: string;
    keyFilename?: string;
  };

  // Azure Blob Storage specific
  azure?: {
    connectionString?: string;
    accountName?: string;
    accountKey?: string;
  };
}

/**
 * Represents a storage bucket/container
 */
export interface Bucket {
  name: string;
  createdAt?: Date;
  region?: string;
  provider: StorageProviderType;
}

/**
 * Represents a storage object (file or folder)
 */
export interface StorageObject {
  key: string;
  name: string;
  size: number;
  lastModified: Date;
  etag?: string;
  contentType?: string;
  isFolder: boolean;
}

/**
 * List objects response with pagination support
 */
export interface ListObjectsResponse {
  objects: StorageObject[];
  folders: string[];
  nextContinuationToken?: string;
  isTruncated: boolean;
}

/**
 * Upload request payload
 */
export interface UploadRequest {
  bucket: string;
  key: string;
  contentType?: string;
}

/**
 * Upload response
 */
export interface UploadResponse {
  key: string;
  etag?: string;
  size: number;
}

/**
 * Folder creation request
 */
export interface CreateFolderRequest {
  bucket: string;
  path: string;
}

/**
 * Search request
 */
export interface SearchRequest {
  bucket: string;
  query: string;
  prefix?: string;
  maxResults?: number;
}

/**
 * Search result
 */
export interface SearchResult {
  objects: StorageObject[];
  totalCount: number;
}

/**
 * File preview data
 */
export interface FilePreview {
  key: string;
  contentType: string;
  previewType: "image" | "text" | "pdf" | "unsupported";
  data?: string; // Base64 for images, raw text for text files
  url?: string; // Signed URL for direct access
  truncated?: boolean;
}

/**
 * API error response
 */
export interface ApiError {
  error: string;
  message: string;
  statusCode: number;
  details?: Record<string, unknown>;
}

/**
 * Server configuration
 */
export interface ServerConfig {
  port: number;
  host: string;
  storage: StorageConfig;
}
