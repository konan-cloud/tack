import Fastify, { type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";

import {
  bucketsRoutes,
  objectsRoutes,
  foldersRoutes,
  searchRoutes,
  setupRoutes,
} from "./routes/index.js";
import type { StorageProvider } from "./storage/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

export interface AppOptions {
  storage: StorageProvider | null;
  logger?: boolean;
  staticDir?: string;
}

export async function createApp(options: AppOptions): Promise<FastifyInstance> {
  const { storage, logger = true, staticDir } = options;
  const storageRef: { current: StorageProvider | null } = { current: storage };

  // A proxy that always delegates to storageRef.current so route plugins
  // that capture `storage` at init time still see the live provider.
  const liveStorage = new Proxy({} as StorageProvider, {
    get(_target, prop) {
      const current = storageRef.current;
      if (!current) throw new Error("Storage not configured");
      return Reflect.get(current, prop, current);
    },
  });
  console.log("Creating Tack server application...");
  const fastify = Fastify({
    logger: logger
      ? {
          transport: {
            target: "pino-pretty",
            options: {
              translateTime: "HH:MM:ss Z",
              ignore: "pid,hostname",
            },
          },
        }
      : false,
  });

  // Register CORS
  await fastify.register(cors, {
    origin: true, // Allow all origins in development
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  });

  // Register multipart for file uploads
  await fastify.register(multipart, {
    limits: {
      fileSize: 5 * 1024 * 1024 * 1024, // 5GB max file size
    },
  });

  // Health check endpoint
  fastify.get("/api/health", async () => {
    return { status: "ok", timestamp: new Date().toISOString() };
  });

  // Register API routes
  await fastify.register(
    async api => {
      // Setup routes (no storage needed)
      await api.register(setupRoutes, { storageRef });

      // Storage-dependent routes — guarded by storageRef
      const requireStorage = (reply: {
        status: (c: number) => { send: (b: unknown) => unknown };
      }) => {
        if (!storageRef.current) {
          reply.status(503).send({
            error: "NotConfigured",
            message:
              "Storage is not configured. Complete the setup wizard first.",
            statusCode: 503,
          });
          return false;
        }
        return true;
      };

      await api.register(async guarded => {
        guarded.addHook("preHandler", async (_request, reply) => {
          if (!storageRef.current) {
            return reply.status(503).send({
              error: "NotConfigured",
              message:
                "Storage is not configured. Complete the setup wizard first.",
              statusCode: 503,
            });
          }
        });
        await guarded.register(bucketsRoutes, { storage: liveStorage });
        await guarded.register(objectsRoutes, { storage: liveStorage });
        await guarded.register(foldersRoutes, { storage: liveStorage });
        await guarded.register(searchRoutes, { storage: liveStorage });
      });
    },
    { prefix: "/api" },
  );

  // Serve static files (React build)
  const possibleStaticDirs = [
    staticDir,
    join(__dirname, "public"), // Bundled with server
    join(__dirname, "../public"), // Development
    join(__dirname, "../../web/dist"), // Monorepo development
  ].filter(Boolean) as string[];

  const foundStaticDir = possibleStaticDirs.find(dir => existsSync(dir));

  if (foundStaticDir) {
    await fastify.register(fastifyStatic, {
      root: foundStaticDir,
      prefix: "/",
      wildcard: false,
    });

    // SPA fallback - serve index.html for non-API routes
    fastify.setNotFoundHandler(async (request, reply) => {
      if (!request.url.startsWith("/api")) {
        return reply.sendFile("index.html");
      }
      return reply.status(404).send({
        error: "NotFound",
        message: "Route not found",
        statusCode: 404,
      });
    });
  } else {
    // No static files found, just return API info
    fastify.get("/", async () => {
      return {
        name: "Tack API",
        version: "0.1.0",
        description: "Object Storage File Explorer API",
        endpoints: {
          buckets: "/api/buckets",
          objects: "/api/objects",
          search: "/api/search",
          health: "/api/health",
        },
      };
    });
  }

  return fastify;
}
