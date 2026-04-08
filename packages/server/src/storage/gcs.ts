import { Storage, Bucket as GCSBucket } from "@google-cloud/storage";
import type { Readable } from "node:stream";
import type { Bucket, ListObjectsResponse, StorageObject } from "@tack/shared";
import { BaseStorageProvider } from "./provider.js";
import mime from "mime-types";

export interface GCSConfig {
  projectId?: string;
  keyFilename?: string;
}

export class GCSStorageProvider extends BaseStorageProvider {
  private storage: Storage;
  private projectId: string;

  constructor(config: GCSConfig = {}) {
    super();
    this.projectId = config.projectId || process.env["GCS_PROJECT_ID"] || "";

    this.storage = new Storage({
      projectId: this.projectId || undefined,
      keyFilename:
        config.keyFilename ||
        process.env["GOOGLE_APPLICATION_CREDENTIALS"] ||
        undefined,
    });
  }

  async listBuckets(): Promise<Bucket[]> {
    const [buckets] = await this.storage.getBuckets();
    return buckets.map((bucket: GCSBucket) => ({
      name: bucket.name,
      createdAt: bucket.metadata.timeCreated
        ? new Date(bucket.metadata.timeCreated)
        : undefined,
      region: bucket.metadata.location,
      provider: "gcs" as const,
    }));
  }

  async listObjects(
    bucket: string,
    prefix?: string,
    continuationToken?: string,
    maxKeys: number = 1000,
  ): Promise<ListObjectsResponse> {
    const gcsBucket = this.storage.bucket(bucket);

    const [files, , apiResponse] = await gcsBucket.getFiles({
      prefix: prefix || "",
      delimiter: "/",
      maxResults: maxKeys,
      pageToken: continuationToken,
      autoPaginate: false,
    });

    const objects: StorageObject[] = files
      .filter(file => file.name !== prefix) // Filter out the prefix itself
      .map(file => ({
        key: file.name,
        name: this.getFileName(file.name),
        size: parseInt(file.metadata.size as string, 10) || 0,
        lastModified: file.metadata.updated
          ? new Date(file.metadata.updated)
          : new Date(),
        etag: file.metadata.etag,
        contentType:
          file.metadata.contentType ||
          mime.lookup(file.name) ||
          "application/octet-stream",
        isFolder: this.isFolder(file.name),
      }));

    const folders = (
      (apiResponse as { prefixes?: string[] }).prefixes || []
    ).filter(Boolean);

    return {
      objects,
      folders,
      nextContinuationToken: (apiResponse as { nextPageToken?: string })
        .nextPageToken,
      isTruncated: !!(apiResponse as { nextPageToken?: string }).nextPageToken,
    };
  }

  async getObjectMetadata(
    bucket: string,
    key: string,
  ): Promise<StorageObject | null> {
    try {
      const file = this.storage.bucket(bucket).file(key);
      const [metadata] = await file.getMetadata();

      return {
        key,
        name: this.getFileName(key),
        size: parseInt(metadata.size as string, 10) || 0,
        lastModified: metadata.updated
          ? new Date(metadata.updated)
          : new Date(),
        etag: metadata.etag,
        contentType:
          metadata.contentType ||
          mime.lookup(key) ||
          "application/octet-stream",
        isFolder: this.isFolder(key),
      };
    } catch (error: unknown) {
      if ((error as { code?: number }).code === 404) {
        return null;
      }
      throw error;
    }
  }

  async downloadObject(bucket: string, key: string): Promise<Readable> {
    const file = this.storage.bucket(bucket).file(key);
    return file.createReadStream();
  }

  async uploadObject(
    bucket: string,
    key: string,
    data: Readable | Buffer,
    contentType?: string,
    _size?: number,
  ): Promise<{ etag?: string }> {
    const file = this.storage.bucket(bucket).file(key);
    const writeStream = file.createWriteStream({
      contentType:
        contentType || mime.lookup(key) || "application/octet-stream",
      resumable: false,
    });

    return new Promise((resolve, reject) => {
      writeStream.on("error", reject);
      writeStream.on("finish", async () => {
        const [metadata] = await file.getMetadata();
        resolve({ etag: metadata.etag });
      });

      if (Buffer.isBuffer(data)) {
        writeStream.end(data);
      } else {
        data.pipe(writeStream);
      }
    });
  }

  async deleteObject(bucket: string, key: string): Promise<void> {
    const file = this.storage.bucket(bucket).file(key);
    await file.delete({ ignoreNotFound: true });
  }

  async deleteObjects(bucket: string, keys: string[]): Promise<void> {
    const gcsBucket = this.storage.bucket(bucket);
    await Promise.all(
      keys.map(key => gcsBucket.file(key).delete({ ignoreNotFound: true })),
    );
  }

  async objectExists(bucket: string, key: string): Promise<boolean> {
    const file = this.storage.bucket(bucket).file(key);
    const [exists] = await file.exists();
    return exists;
  }

  async getSignedUrl(
    bucket: string,
    key: string,
    expiresInSeconds: number = 3600,
  ): Promise<string> {
    const file = this.storage.bucket(bucket).file(key);
    const [url] = await file.getSignedUrl({
      action: "read",
      expires: Date.now() + expiresInSeconds * 1000,
    });
    return url;
  }

  async searchObjects(
    bucket: string,
    query: string,
    prefix?: string,
    maxResults: number = 100,
  ): Promise<StorageObject[]> {
    const results: StorageObject[] = [];
    let pageToken: string | undefined;
    const lowerQuery = query.toLowerCase();

    do {
      const response = await this.listObjects(bucket, prefix, pageToken, 1000);

      for (const obj of response.objects) {
        if (obj.name.toLowerCase().includes(lowerQuery)) {
          results.push(obj);
          if (results.length >= maxResults) {
            return results;
          }
        }
      }

      pageToken = response.nextContinuationToken;
    } while (pageToken && results.length < maxResults);

    return results;
  }

  async createFolder(bucket: string, path: string): Promise<void> {
    const folderKey = path.endsWith("/") ? path : `${path}/`;
    await this.uploadObject(
      bucket,
      folderKey,
      Buffer.from(""),
      "application/x-directory",
      0,
    );
  }
}
