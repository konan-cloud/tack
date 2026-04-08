import {
  BlobServiceClient,
  StorageSharedKeyCredential,
  ContainerClient,
} from "@azure/storage-blob";
import type { Readable } from "node:stream";
import type { Bucket, ListObjectsResponse, StorageObject } from "@tack/shared";
import { BaseStorageProvider } from "./provider.js";
import mime from "mime-types";

export interface AzureConfig {
  connectionString?: string;
  accountName?: string;
  accountKey?: string;
}

export class AzureStorageProvider extends BaseStorageProvider {
  private blobServiceClient: BlobServiceClient;

  constructor(config: AzureConfig = {}) {
    super();

    const connectionString =
      config.connectionString || process.env["AZURE_STORAGE_CONNECTION_STRING"];

    if (connectionString) {
      this.blobServiceClient =
        BlobServiceClient.fromConnectionString(connectionString);
    } else {
      const accountName =
        config.accountName || process.env["AZURE_STORAGE_ACCOUNT_NAME"];
      const accountKey =
        config.accountKey || process.env["AZURE_STORAGE_ACCOUNT_KEY"];

      if (!accountName || !accountKey) {
        throw new Error(
          "Azure Storage requires either connectionString or accountName + accountKey",
        );
      }

      const sharedKeyCredential = new StorageSharedKeyCredential(
        accountName,
        accountKey,
      );
      this.blobServiceClient = new BlobServiceClient(
        `https://${accountName}.blob.core.windows.net`,
        sharedKeyCredential,
      );
    }
  }

  async listBuckets(): Promise<Bucket[]> {
    const buckets: Bucket[] = [];

    for await (const container of this.blobServiceClient.listContainers()) {
      buckets.push({
        name: container.name,
        createdAt: container.properties.lastModified,
        provider: "azure" as const,
      });
    }

    return buckets;
  }

  private getContainerClient(bucket: string): ContainerClient {
    return this.blobServiceClient.getContainerClient(bucket);
  }

  async listObjects(
    bucket: string,
    prefix?: string,
    continuationToken?: string,
    maxKeys: number = 1000,
  ): Promise<ListObjectsResponse> {
    const containerClient = this.getContainerClient(bucket);
    const objects: StorageObject[] = [];
    const foldersSet = new Set<string>();

    const iterator = containerClient
      .listBlobsByHierarchy("/", {
        prefix: prefix || "",
      })
      .byPage({ maxPageSize: maxKeys, continuationToken });

    const response = await iterator.next();
    const segment = response.value;

    if (segment.segment.blobItems) {
      for (const blob of segment.segment.blobItems) {
        if (blob.name !== prefix) {
          objects.push({
            key: blob.name,
            name: this.getFileName(blob.name),
            size: blob.properties.contentLength || 0,
            lastModified: blob.properties.lastModified || new Date(),
            etag: blob.properties.etag?.replace(/"/g, ""),
            contentType:
              blob.properties.contentType ||
              mime.lookup(blob.name) ||
              "application/octet-stream",
            isFolder: false,
          });
        }
      }
    }

    if (segment.segment.blobPrefixes) {
      for (const prefix of segment.segment.blobPrefixes) {
        foldersSet.add(prefix.name);
      }
    }

    return {
      objects,
      folders: Array.from(foldersSet),
      nextContinuationToken: segment.continuationToken,
      isTruncated: !!segment.continuationToken,
    };
  }

  async getObjectMetadata(
    bucket: string,
    key: string,
  ): Promise<StorageObject | null> {
    try {
      const containerClient = this.getContainerClient(bucket);
      const blobClient = containerClient.getBlobClient(key);
      const properties = await blobClient.getProperties();

      return {
        key,
        name: this.getFileName(key),
        size: properties.contentLength || 0,
        lastModified: properties.lastModified || new Date(),
        etag: properties.etag?.replace(/"/g, ""),
        contentType:
          properties.contentType ||
          mime.lookup(key) ||
          "application/octet-stream",
        isFolder: this.isFolder(key),
      };
    } catch (error: unknown) {
      if ((error as { statusCode?: number }).statusCode === 404) {
        return null;
      }
      throw error;
    }
  }

  async downloadObject(bucket: string, key: string): Promise<Readable> {
    const containerClient = this.getContainerClient(bucket);
    const blobClient = containerClient.getBlobClient(key);
    const downloadResponse = await blobClient.download(0);

    if (!downloadResponse.readableStreamBody) {
      throw new Error(`Empty response body for object: ${key}`);
    }

    return downloadResponse.readableStreamBody as Readable;
  }

  async uploadObject(
    bucket: string,
    key: string,
    data: Readable | Buffer,
    contentType?: string,
    size?: number,
  ): Promise<{ etag?: string }> {
    const containerClient = this.getContainerClient(bucket);
    const blockBlobClient = containerClient.getBlockBlobClient(key);

    const options = {
      blobHTTPHeaders: {
        blobContentType:
          contentType || mime.lookup(key) || "application/octet-stream",
      },
    };

    let response;
    if (Buffer.isBuffer(data)) {
      response = await blockBlobClient.uploadData(data, options);
    } else {
      if (size === undefined) {
        // Stream without known size - collect into buffer
        const chunks: Buffer[] = [];
        for await (const chunk of data) {
          chunks.push(chunk);
        }
        const buffer = Buffer.concat(chunks);
        response = await blockBlobClient.uploadData(buffer, options);
      } else {
        response = await blockBlobClient.uploadStream(
          data,
          undefined,
          undefined,
          options,
        );
      }
    }

    return {
      etag: response.etag?.replace(/"/g, ""),
    };
  }

  async deleteObject(bucket: string, key: string): Promise<void> {
    const containerClient = this.getContainerClient(bucket);
    const blobClient = containerClient.getBlobClient(key);
    await blobClient.deleteIfExists();
  }

  async deleteObjects(bucket: string, keys: string[]): Promise<void> {
    const containerClient = this.getContainerClient(bucket);
    await Promise.all(
      keys.map(key => containerClient.getBlobClient(key).deleteIfExists()),
    );
  }

  async objectExists(bucket: string, key: string): Promise<boolean> {
    const containerClient = this.getContainerClient(bucket);
    const blobClient = containerClient.getBlobClient(key);
    return blobClient.exists();
  }

  async getSignedUrl(
    bucket: string,
    key: string,
    expiresInSeconds: number = 3600,
  ): Promise<string> {
    const containerClient = this.getContainerClient(bucket);
    const blobClient = containerClient.getBlobClient(key);

    const expiresOn = new Date(Date.now() + expiresInSeconds * 1000);

    // Generate SAS URL
    const sasUrl = await blobClient.generateSasUrl({
      expiresOn,
      permissions: { read: true } as never,
    });

    return sasUrl;
  }

  async searchObjects(
    bucket: string,
    query: string,
    prefix?: string,
    maxResults: number = 100,
  ): Promise<StorageObject[]> {
    const results: StorageObject[] = [];
    let continuationToken: string | undefined;
    const lowerQuery = query.toLowerCase();

    do {
      const response = await this.listObjects(
        bucket,
        prefix,
        continuationToken,
        1000,
      );

      for (const obj of response.objects) {
        if (obj.name.toLowerCase().includes(lowerQuery)) {
          results.push(obj);
          if (results.length >= maxResults) {
            return results;
          }
        }
      }

      continuationToken = response.nextContinuationToken;
    } while (continuationToken && results.length < maxResults);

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
