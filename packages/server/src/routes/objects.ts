import type { FastifyPluginAsync } from "fastify";
import type { StorageProvider } from "../storage/index.js";

interface ObjectsRouteOptions {
  storage: StorageProvider;
}

interface ListObjectsQuery {
  bucket: string;
  prefix?: string;
  continuationToken?: string;
  maxKeys?: number;
}

interface GetObjectParams {
  bucket: string;
  "*": string; // Wildcard for object key
}

interface DeleteObjectBody {
  bucket: string;
  key: string;
}

interface UploadQuery {
  bucket: string;
  key: string;
}

export const objectsRoutes: FastifyPluginAsync<ObjectsRouteOptions> = async (
  fastify,
  options,
) => {
  const { storage } = options;

  // List objects in a bucket
  fastify.get<{ Querystring: ListObjectsQuery }>(
    "/objects",
    async (request, reply) => {
      const { bucket, prefix, continuationToken, maxKeys } = request.query;

      if (!bucket) {
        return reply.status(400).send({
          error: "BadRequest",
          message: "Bucket parameter is required",
          statusCode: 400,
        });
      }

      try {
        const result = await storage.listObjects(
          bucket,
          prefix,
          continuationToken,
          maxKeys ? parseInt(String(maxKeys), 10) : undefined,
        );
        return result;
      } catch (error) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: "InternalServerError",
          message: "Failed to list objects",
          statusCode: 500,
        });
      }
    },
  );

  // Get object metadata
  fastify.get<{ Params: GetObjectParams; Querystring: { bucket: string } }>(
    "/objects/metadata/*",
    async (request, reply) => {
      const { bucket } = request.query;
      const key = request.params["*"];

      if (!bucket || !key) {
        return reply.status(400).send({
          error: "BadRequest",
          message: "Bucket and key are required",
          statusCode: 400,
        });
      }

      try {
        const metadata = await storage.getObjectMetadata(bucket, key);
        if (!metadata) {
          return reply.status(404).send({
            error: "NotFound",
            message: "Object not found",
            statusCode: 404,
          });
        }
        return metadata;
      } catch (error) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: "InternalServerError",
          message: "Failed to get object metadata",
          statusCode: 500,
        });
      }
    },
  );

  // Download an object
  fastify.get<{ Params: GetObjectParams; Querystring: { bucket: string } }>(
    "/objects/download/*",
    async (request, reply) => {
      const { bucket } = request.query;
      const key = request.params["*"];

      if (!bucket || !key) {
        return reply.status(400).send({
          error: "BadRequest",
          message: "Bucket and key are required",
          statusCode: 400,
        });
      }

      try {
        const metadata = await storage.getObjectMetadata(bucket, key);
        if (!metadata) {
          return reply.status(404).send({
            error: "NotFound",
            message: "Object not found",
            statusCode: 404,
          });
        }

        const stream = await storage.downloadObject(bucket, key);

        reply.header(
          "Content-Type",
          metadata.contentType || "application/octet-stream",
        );
        reply.header(
          "Content-Disposition",
          `attachment; filename="${metadata.name}"`,
        );
        if (metadata.size > 0) {
          reply.header("Content-Length", metadata.size);
        }

        return reply.send(stream);
      } catch (error) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: "InternalServerError",
          message: "Failed to download object",
          statusCode: 500,
        });
      }
    },
  );

  // Get signed URL for direct download
  fastify.get<{
    Params: GetObjectParams;
    Querystring: { bucket: string; expires?: number };
  }>("/objects/url/*", async (request, reply) => {
    const { bucket, expires } = request.query;
    const key = request.params["*"];

    if (!bucket || !key) {
      return reply.status(400).send({
        error: "BadRequest",
        message: "Bucket and key are required",
        statusCode: 400,
      });
    }

    try {
      const url = await storage.getSignedUrl(bucket, key, expires || 3600);
      return { url };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(500).send({
        error: "InternalServerError",
        message: "Failed to generate signed URL",
        statusCode: 500,
      });
    }
  });

  // Get file preview
  fastify.get<{ Params: GetObjectParams; Querystring: { bucket: string } }>(
    "/objects/preview/*",
    async (request, reply) => {
      const { bucket } = request.query;
      const key = request.params["*"];

      if (!bucket || !key) {
        return reply.status(400).send({
          error: "BadRequest",
          message: "Bucket and key are required",
          statusCode: 400,
        });
      }

      try {
        const preview = await storage.getFilePreview(bucket, key);
        return preview;
      } catch (error) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: "InternalServerError",
          message: "Failed to get file preview",
          statusCode: 500,
        });
      }
    },
  );

  // Upload an object
  fastify.post<{ Querystring: UploadQuery }>(
    "/objects/upload",
    async (request, reply) => {
      const { bucket, key } = request.query;

      if (!bucket || !key) {
        return reply.status(400).send({
          error: "BadRequest",
          message: "Bucket and key are required",
          statusCode: 400,
        });
      }

      try {
        const data = await request.file();
        if (!data) {
          return reply.status(400).send({
            error: "BadRequest",
            message: "No file uploaded",
            statusCode: 400,
          });
        }

        // Buffer the file to get its actual size and content
        // This is necessary for AWS S3 SDK to work properly with checksums
        const buffer = await data.toBuffer();

        const result = await storage.uploadObject(
          bucket,
          key,
          buffer,
          data.mimetype,
          buffer.length,
        );

        return {
          key,
          etag: result.etag,
          message: "Upload successful",
        };
      } catch (error) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: "InternalServerError",
          message: "Failed to upload object",
          statusCode: 500,
        });
      }
    },
  );

  // Delete an object
  fastify.delete<{ Body: DeleteObjectBody }>(
    "/objects",
    async (request, reply) => {
      const { bucket, key } = request.body;

      if (!bucket || !key) {
        return reply.status(400).send({
          error: "BadRequest",
          message: "Bucket and key are required",
          statusCode: 400,
        });
      }

      try {
        await storage.deleteObject(bucket, key);
        return { message: "Object deleted successfully" };
      } catch (error) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: "InternalServerError",
          message: "Failed to delete object",
          statusCode: 500,
        });
      }
    },
  );
};
