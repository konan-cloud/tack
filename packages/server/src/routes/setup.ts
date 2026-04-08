import type { FastifyPluginAsync } from "fastify";
import { homedir } from "node:os";
import { join } from "node:path";
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { pipeline } from "node:stream/promises";
import { createWriteStream } from "node:fs";
import { randomUUID } from "node:crypto";
import type { StorageConfig, ProviderProfile } from "@tack/shared";
import type { StorageProvider } from "../storage/index.js";
import {
  createStorageProvider,
  createStorageProviderFromProfile,
  loadMultiConfig,
  saveMultiConfig,
  deleteConfigFiles,
} from "../storage/factory.js";

const CONFIG_DIR = join(homedir(), ".tack");
const GCS_KEY_PATH = join(CONFIG_DIR, "gcs-key.json");

const PROVIDER_DEFAULT_NAMES: Record<string, string> = {
  s3: "Amazon S3",
  gcs: "Google Cloud Storage",
  azure: "Azure Blob",
};

export interface SetupRouteOptions {
  storageRef: { current: StorageProvider | null };
}

export const setupRoutes: FastifyPluginAsync<SetupRouteOptions> = async (
  fastify,
  options,
) => {
  const { storageRef } = options;

  // GET /setup/status
  fastify.get("/setup/status", async () => {
    const config = loadMultiConfig();
    if (!config || !config.activeProfileId) {
      return {
        configured: false,
        profiles: config?.profiles ?? [],
        activeProfileId: null,
      };
    }
    return {
      configured: true,
      activeProfileId: config.activeProfileId,
      profiles: config.profiles,
    };
  });

  // POST /setup/upload-key — GCS service account JSON upload
  fastify.post("/setup/upload-key", async (request, reply) => {
    const data = await request.file();
    if (!data) {
      return reply.status(400).send({
        error: "BadRequest",
        message: "No file uploaded",
        statusCode: 400,
      });
    }

    if (!data.filename.endsWith(".json")) {
      // drain stream to avoid memory leak
      data.file.resume();
      return reply.status(400).send({
        error: "BadRequest",
        message: "File must be a .json service account key",
        statusCode: 400,
      });
    }

    try {
      if (!existsSync(CONFIG_DIR)) {
        mkdirSync(CONFIG_DIR, { recursive: true });
      }
      await pipeline(data.file, createWriteStream(GCS_KEY_PATH));
      return { path: GCS_KEY_PATH };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(500).send({
        error: "InternalServerError",
        message: "Failed to save key file",
        statusCode: 500,
      });
    }
  });

  // POST /setup/configure — create a new named profile and set it as active
  fastify.post<{ Body: StorageConfig & { name?: string } }>(
    "/setup/configure",
    async (request, reply) => {
      const { name, ...config } = request.body ?? {};

      if (!config?.provider) {
        return reply.status(400).send({
          error: "BadRequest",
          message: "provider is required",
          statusCode: 400,
        });
      }

      let provider: StorageProvider;
      try {
        provider = createStorageProvider(config);
      } catch (err) {
        return reply.status(400).send({
          error: "BadRequest",
          message: err instanceof Error ? err.message : "Invalid configuration",
          statusCode: 400,
        });
      }

      // Validate credentials by listing buckets
      try {
        await provider.listBuckets();
      } catch (err) {
        return reply.status(400).send({
          error: "InvalidCredentials",
          message:
            err instanceof Error
              ? err.message
              : "Failed to connect with provided credentials",
          statusCode: 400,
        });
      }

      // Create and save new profile
      const profileId = randomUUID();
      const profile: ProviderProfile = {
        id: profileId,
        name:
          name?.trim() ||
          PROVIDER_DEFAULT_NAMES[config.provider] ||
          config.provider,
        ...config,
      };

      const existing = loadMultiConfig() ?? {
        activeProfileId: null,
        profiles: [],
      };
      const updated = {
        activeProfileId: profileId,
        profiles: [...existing.profiles, profile],
      };
      saveMultiConfig(updated);
      storageRef.current = provider;

      return {
        ok: true,
        profileId,
        profiles: updated.profiles,
        activeProfileId: profileId,
      };
    },
  );

  // POST /setup/providers/:id/activate — switch the active provider
  fastify.post<{ Params: { id: string } }>(
    "/setup/providers/:id/activate",
    async (request, reply) => {
      const { id } = request.params;
      const config = loadMultiConfig();
      if (!config) {
        return reply
          .status(404)
          .send({
            error: "NotFound",
            message: "No profiles configured",
            statusCode: 404,
          });
      }

      const profile = config.profiles.find(p => p.id === id);
      if (!profile) {
        return reply
          .status(404)
          .send({
            error: "NotFound",
            message: "Profile not found",
            statusCode: 404,
          });
      }

      let provider: StorageProvider;
      try {
        provider = createStorageProviderFromProfile(profile);
        await provider.listBuckets();
      } catch (err) {
        return reply.status(400).send({
          error: "InvalidCredentials",
          message: err instanceof Error ? err.message : "Failed to connect",
          statusCode: 400,
        });
      }

      config.activeProfileId = id;
      saveMultiConfig(config);
      storageRef.current = provider;

      return { ok: true, activeProfileId: id, profiles: config.profiles };
    },
  );

  // DELETE /setup/providers/:id — remove a profile
  fastify.delete<{ Params: { id: string } }>(
    "/setup/providers/:id",
    async (request, reply) => {
      const { id } = request.params;
      const config = loadMultiConfig();
      if (!config) {
        return reply
          .status(404)
          .send({
            error: "NotFound",
            message: "No profiles configured",
            statusCode: 404,
          });
      }

      const exists = config.profiles.some(p => p.id === id);
      if (!exists) {
        return reply
          .status(404)
          .send({
            error: "NotFound",
            message: "Profile not found",
            statusCode: 404,
          });
      }

      config.profiles = config.profiles.filter(p => p.id !== id);

      // Clear active if removed
      if (config.activeProfileId === id) {
        config.activeProfileId = null;
        storageRef.current = null;
      }

      saveMultiConfig(config);
      return {
        ok: true,
        profiles: config.profiles,
        activeProfileId: config.activeProfileId,
      };
    },
  );

  // POST /setup/reset
  fastify.post("/setup/reset", async () => {
    deleteConfigFiles();
    storageRef.current = null;
    return { ok: true };
  });
};
