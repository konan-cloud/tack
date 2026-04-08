import type { FastifyPluginAsync } from "fastify";
import type { StorageProvider } from "../storage/index.js";

interface FoldersRouteOptions {
  storage: StorageProvider;
}

interface CreateFolderBody {
  bucket: string;
  path: string;
}

interface DeleteFolderBody {
  bucket: string;
  prefix: string;
}

export const foldersRoutes: FastifyPluginAsync<FoldersRouteOptions> = async (
  fastify,
  options,
) => {
  const { storage } = options;

  // Create a folder
  fastify.post<{ Body: CreateFolderBody }>(
    "/folders",
    async (request, reply) => {
      const { bucket, path } = request.body;

      if (!bucket || !path) {
        return reply.status(400).send({
          error: "BadRequest",
          message: "Bucket and path are required",
          statusCode: 400,
        });
      }

      try {
        await storage.createFolder(bucket, path);
        return {
          message: "Folder created successfully",
          path: path.endsWith("/") ? path : `${path}/`,
        };
      } catch (error) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: "InternalServerError",
          message: "Failed to create folder",
          statusCode: 500,
        });
      }
    },
  );

  // Delete a folder and all its contents
  fastify.delete<{ Body: DeleteFolderBody }>(
    "/folders",
    async (request, reply) => {
      const { bucket, prefix } = request.body;

      if (!bucket || !prefix) {
        return reply.status(400).send({
          error: "BadRequest",
          message: "Bucket and prefix are required",
          statusCode: 400,
        });
      }

      try {
        // List all objects with the prefix
        const keysToDelete: string[] = [];
        let continuationToken: string | undefined;

        do {
          const result = await storage.listObjects(
            bucket,
            prefix,
            continuationToken,
            1000,
          );
          keysToDelete.push(...result.objects.map(obj => obj.key));

          // Also include folder markers
          for (const folder of result.folders) {
            keysToDelete.push(folder);
          }

          continuationToken = result.nextContinuationToken;
        } while (continuationToken);

        // Add the prefix itself (folder marker)
        const folderKey = prefix.endsWith("/") ? prefix : `${prefix}/`;
        keysToDelete.push(folderKey);

        // Delete all objects
        if (keysToDelete.length > 0) {
          await storage.deleteObjects(bucket, keysToDelete);
        }

        return {
          message: "Folder deleted successfully",
          deletedCount: keysToDelete.length,
        };
      } catch (error) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: "InternalServerError",
          message: "Failed to delete folder",
          statusCode: 500,
        });
      }
    },
  );
};
