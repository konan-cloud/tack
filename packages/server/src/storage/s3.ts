import {
  S3Client,
  ListBucketsCommand,
  ListObjectsV2Command,
  HeadObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { Readable } from "node:stream";
import type { Bucket, ListObjectsResponse, StorageObject } from "@tack/shared";
import { BaseStorageProvider } from "./provider.js";
import mime from "mime-types";

export interface S3Config {
  accessKeyId?: string;
  secretAccessKey?: string;
  region?: string;
  endpoint?: string;
}

export class S3StorageProvider extends BaseStorageProvider {
  private client: S3Client;
  private region: string;

  constructor(config: S3Config = {}) {
    super();
    this.region = config.region || process.env["AWS_REGION"] || "us-east-1";

    this.client = new S3Client({
      region: this.region,
      endpoint: config.endpoint || process.env["AWS_ENDPOINT_URL"] || undefined,
      credentials:
        config.accessKeyId && config.secretAccessKey
          ? {
              accessKeyId: config.accessKeyId,
              secretAccessKey: config.secretAccessKey,
            }
          : undefined,
      forcePathStyle: !!config.endpoint, // Required for MinIO and other S3-compatible services
    });
  }

  async listBuckets(): Promise<Bucket[]> {
    const response = await this.client.send(new ListBucketsCommand({}));
    return (response.Buckets || []).map(bucket => ({
      name: bucket.Name || "",
      createdAt: bucket.CreationDate,
      region: this.region,
      provider: "s3" as const,
    }));
  }

  async listObjects(
    bucket: string,
    prefix?: string,
    continuationToken?: string,
    maxKeys: number = 1000,
  ): Promise<ListObjectsResponse> {
    const response = await this.client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix || "",
        Delimiter: "/",
        ContinuationToken: continuationToken,
        MaxKeys: maxKeys,
      }),
    );

    const objects: StorageObject[] = (response.Contents || [])
      .filter(obj => obj.Key && obj.Key !== prefix) // Filter out the prefix itself
      .map(obj => ({
        key: obj.Key || "",
        name: this.getFileName(obj.Key || ""),
        size: obj.Size || 0,
        lastModified: obj.LastModified || new Date(),
        etag: obj.ETag?.replace(/"/g, ""),
        contentType: mime.lookup(obj.Key || "") || "application/octet-stream",
        isFolder: false,
      }));

    const folders = (response.CommonPrefixes || [])
      .map(prefix => prefix.Prefix || "")
      .filter(Boolean);

    return {
      objects,
      folders,
      nextContinuationToken: response.NextContinuationToken,
      isTruncated: response.IsTruncated || false,
    };
  }

  async getObjectMetadata(
    bucket: string,
    key: string,
  ): Promise<StorageObject | null> {
    try {
      const response = await this.client.send(
        new HeadObjectCommand({
          Bucket: bucket,
          Key: key,
        }),
      );

      return {
        key,
        name: this.getFileName(key),
        size: response.ContentLength || 0,
        lastModified: response.LastModified || new Date(),
        etag: response.ETag?.replace(/"/g, ""),
        contentType:
          response.ContentType ||
          mime.lookup(key) ||
          "application/octet-stream",
        isFolder: this.isFolder(key),
      };
    } catch (error: unknown) {
      if ((error as { name?: string }).name === "NotFound") {
        return null;
      }
      throw error;
    }
  }

  async downloadObject(bucket: string, key: string): Promise<Readable> {
    const response = await this.client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );

    if (!response.Body) {
      throw new Error(`Empty response body for object: ${key}`);
    }

    return response.Body as Readable;
  }

  async uploadObject(
    bucket: string,
    key: string,
    data: Readable | Buffer,
    contentType?: string,
    size?: number,
  ): Promise<{ etag?: string }> {
    const command: {
      Bucket: string;
      Key: string;
      Body: Readable | Buffer;
      ContentType: string;
      ContentLength?: number;
    } = {
      Bucket: bucket,
      Key: key,
      Body: data,
      ContentType:
        contentType || mime.lookup(key) || "application/octet-stream",
    };

    // Only set ContentLength if size is provided and valid
    if (size !== undefined && size !== null) {
      command.ContentLength = size;
    }

    const response = await this.client.send(new PutObjectCommand(command));

    return {
      etag: response.ETag?.replace(/"/g, ""),
    };
  }

  async deleteObject(bucket: string, key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );
  }

  async deleteObjects(bucket: string, keys: string[]): Promise<void> {
    if (keys.length === 0) return;

    // S3 allows max 1000 objects per delete request
    const chunks = [];
    for (let i = 0; i < keys.length; i += 1000) {
      chunks.push(keys.slice(i, i + 1000));
    }

    for (const chunk of chunks) {
      await this.client.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: {
            Objects: chunk.map(key => ({ Key: key })),
            Quiet: true,
          },
        }),
      );
    }
  }

  async objectExists(bucket: string, key: string): Promise<boolean> {
    try {
      await this.client.send(
        new HeadObjectCommand({
          Bucket: bucket,
          Key: key,
        }),
      );
      return true;
    } catch {
      return false;
    }
  }

  async getSignedUrl(
    bucket: string,
    key: string,
    expiresInSeconds: number = 3600,
  ): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });

    return getSignedUrl(this.client, command, { expiresIn: expiresInSeconds });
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
