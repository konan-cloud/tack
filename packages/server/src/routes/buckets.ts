import type { FastifyPluginAsync } from "fastify";
import type { StorageProvider } from "../storage/index.js";

interface BucketsRouteOptions {
  storage: StorageProvider;
}

export const bucketsRoutes: FastifyPluginAsync<BucketsRouteOptions> = async (
  fastify,
  options,
) => {
  const { storage } = options;

  // List all buckets
  fastify.get("/buckets", async (_request, reply) => {
    try {
      const buckets = await storage.listBuckets();
      return { buckets };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(500).send({
        error: "InternalServerError",
        message: "Failed to list buckets",
        statusCode: 500,
      });
    }
  });
};
