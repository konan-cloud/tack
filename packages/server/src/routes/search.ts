import type { FastifyPluginAsync } from "fastify";
import type { StorageProvider } from "../storage/index.js";

interface SearchRouteOptions {
  storage: StorageProvider;
}

interface SearchQuery {
  bucket: string;
  q: string;
  prefix?: string;
  maxResults?: number;
}

export const searchRoutes: FastifyPluginAsync<SearchRouteOptions> = async (
  fastify,
  options,
) => {
  const { storage } = options;

  // Search objects by name
  fastify.get<{ Querystring: SearchQuery }>(
    "/search",
    async (request, reply) => {
      const { bucket, q, prefix, maxResults } = request.query;

      if (!bucket) {
        return reply.status(400).send({
          error: "BadRequest",
          message: "Bucket parameter is required",
          statusCode: 400,
        });
      }

      if (!q || q.trim().length === 0) {
        return reply.status(400).send({
          error: "BadRequest",
          message: "Search query (q) is required",
          statusCode: 400,
        });
      }

      try {
        const objects = await storage.searchObjects(
          bucket,
          q.trim(),
          prefix,
          maxResults ? parseInt(String(maxResults), 10) : 100,
        );

        return {
          objects,
          totalCount: objects.length,
        };
      } catch (error) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: "InternalServerError",
          message: "Failed to search objects",
          statusCode: 500,
        });
      }
    },
  );
};
