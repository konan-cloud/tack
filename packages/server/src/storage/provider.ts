import type { Readable } from "node:stream";
import type {
  Bucket,
  ListObjectsResponse,
  StorageObject,
  FilePreview,
} from "@tack/shared";

/**
 * Abstract interface for storage providers.
 * Implementations exist for S3, GCS, and Azure Blob Storage.
 */
export interface StorageProvider {
  /**
   * List all available buckets/containers
   */
  listBuckets(): Promise<Bucket[]>;

  /**
   * List objects in a bucket with optional prefix (folder path)
   */
  listObjects(
    bucket: string,
    prefix?: string,
    continuationToken?: string,
    maxKeys?: number,
  ): Promise<ListObjectsResponse>;

  /**
   * Get metadata for a specific object
   */
  getObjectMetadata(bucket: string, key: string): Promise<StorageObject | null>;

  /**
   * Download an object and return as a readable stream
   */
  downloadObject(bucket: string, key: string): Promise<Readable>;

  /**
   * Upload an object from a readable stream
   */
  uploadObject(
    bucket: string,
    key: string,
    data: Readable | Buffer,
    contentType?: string,
    size?: number,
  ): Promise<{ etag?: string }>;

  /**
   * Delete a single object
   */
  deleteObject(bucket: string, key: string): Promise<void>;

  /**
   * Delete multiple objects (for folder deletion)
   */
  deleteObjects(bucket: string, keys: string[]): Promise<void>;

  /**
   * Check if an object exists
   */
  objectExists(bucket: string, key: string): Promise<boolean>;

  /**
   * Generate a presigned URL for direct download
   */
  getSignedUrl(
    bucket: string,
    key: string,
    expiresInSeconds?: number,
  ): Promise<string>;

  /**
   * Get a file preview (image thumbnail, text content, etc.)
   */
  getFilePreview(bucket: string, key: string): Promise<FilePreview>;

  /**
   * Search for objects by key pattern
   */
  searchObjects(
    bucket: string,
    query: string,
    prefix?: string,
    maxResults?: number,
  ): Promise<StorageObject[]>;

  /**
   * Create a folder (zero-byte object with trailing slash)
   */
  createFolder(bucket: string, path: string): Promise<void>;
}

/**
 * Base class with shared utilities for storage providers
 */
export abstract class BaseStorageProvider implements StorageProvider {
  abstract listBuckets(): Promise<Bucket[]>;
  abstract listObjects(
    bucket: string,
    prefix?: string,
    continuationToken?: string,
    maxKeys?: number,
  ): Promise<ListObjectsResponse>;
  abstract getObjectMetadata(
    bucket: string,
    key: string,
  ): Promise<StorageObject | null>;
  abstract downloadObject(bucket: string, key: string): Promise<Readable>;
  abstract uploadObject(
    bucket: string,
    key: string,
    data: Readable | Buffer,
    contentType?: string,
    size?: number,
  ): Promise<{ etag?: string }>;
  abstract deleteObject(bucket: string, key: string): Promise<void>;
  abstract deleteObjects(bucket: string, keys: string[]): Promise<void>;
  abstract objectExists(bucket: string, key: string): Promise<boolean>;
  abstract getSignedUrl(
    bucket: string,
    key: string,
    expiresInSeconds?: number,
  ): Promise<string>;
  abstract searchObjects(
    bucket: string,
    query: string,
    prefix?: string,
    maxResults?: number,
  ): Promise<StorageObject[]>;
  abstract createFolder(bucket: string, path: string): Promise<void>;

  /**
   * Get a file preview based on content type
   */
  async getFilePreview(bucket: string, key: string): Promise<FilePreview> {
    const metadata = await this.getObjectMetadata(bucket, key);
    if (!metadata) {
      throw new Error(`Object not found: ${key}`);
    }

    const contentType = metadata.contentType || "application/octet-stream";
    const previewType = this.determinePreviewType(contentType);

    if (previewType === "unsupported") {
      return {
        key,
        contentType,
        previewType: "unsupported",
      };
    }

    if (previewType === "image") {
      const url = await this.getSignedUrl(bucket, key, 3600);
      return {
        key,
        contentType,
        previewType: "image",
        url,
      };
    }

    if (previewType === "text") {
      const stream = await this.downloadObject(bucket, key);
      const chunks: Buffer[] = [];
      let totalSize = 0;
      const maxPreviewSize = 100 * 1024; // 100KB max for text preview

      for await (const chunk of stream) {
        chunks.push(chunk);
        totalSize += chunk.length;
        if (totalSize >= maxPreviewSize) {
          stream.destroy();
          break;
        }
      }

      const buffer = Buffer.concat(chunks);
      const truncated = totalSize >= maxPreviewSize;

      return {
        key,
        contentType,
        previewType: "text",
        data: buffer.toString("utf-8"),
        truncated,
      };
    }

    if (previewType === "pdf") {
      const url = await this.getSignedUrl(bucket, key, 3600);
      return {
        key,
        contentType,
        previewType: "pdf",
        url,
      };
    }

    return {
      key,
      contentType,
      previewType: "unsupported",
    };
  }

  /**
   * Determine preview type based on content type
   */
  protected determinePreviewType(
    contentType: string,
  ): FilePreview["previewType"] {
    if (contentType.startsWith("image/")) {
      return "image";
    }
    if (
      contentType.startsWith("text/") ||
      contentType === "application/json" ||
      contentType === "application/xml" ||
      contentType === "application/javascript" ||
      contentType === "application/typescript"
    ) {
      return "text";
    }
    if (contentType === "application/pdf") {
      return "pdf";
    }
    return "unsupported";
  }

  /**
   * Extract file name from key
   */
  protected getFileName(key: string): string {
    const parts = key.split("/");
    return parts[parts.length - 1] || key;
  }

  /**
   * Check if a key represents a folder
   */
  protected isFolder(key: string): boolean {
    return key.endsWith("/");
  }
}
