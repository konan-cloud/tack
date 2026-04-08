import type {
  StorageConfig,
  StorageProviderType,
  ProviderProfile,
  MultiProviderConfig,
} from "@tack/shared";
import type { StorageProvider } from "./provider.js";
import { S3StorageProvider } from "./s3.js";
import { GCSStorageProvider } from "./gcs.js";
import { AzureStorageProvider } from "./azure.js";
import dotenv from "dotenv";
import { homedir } from "node:os";
import { join } from "node:path";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  rmSync,
} from "node:fs";
import { randomUUID } from "node:crypto";

const CONFIG_DIR = join(homedir(), ".tack");
const CONFIG_PATH = join(CONFIG_DIR, "config.json");

const PROVIDER_DEFAULT_NAMES: Record<string, string> = {
  s3: "Amazon S3",
  gcs: "Google Cloud Storage",
  azure: "Azure Blob",
};

export function loadMultiConfig(): MultiProviderConfig | null {
  if (!existsSync(CONFIG_PATH)) return null;
  try {
    const raw = readFileSync(CONFIG_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Record<string, unknown>;

    // Migrate legacy single StorageConfig (has `provider` but no `profiles`)
    if (parsed["provider"] && !parsed["profiles"]) {
      const id = randomUUID();
      const legacy = parsed as unknown as StorageConfig;
      const profile: ProviderProfile = {
        id,
        name: PROVIDER_DEFAULT_NAMES[legacy.provider] ?? legacy.provider,
        ...legacy,
      };
      const migrated: MultiProviderConfig = {
        activeProfileId: id,
        profiles: [profile],
      };
      saveMultiConfig(migrated);
      return migrated;
    }

    return parsed as unknown as MultiProviderConfig;
  } catch {
    return null;
  }
}

export function saveMultiConfig(config: MultiProviderConfig): void {
  if (!existsSync(CONFIG_DIR)) {
    mkdirSync(CONFIG_DIR, { recursive: true });
  }
  writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), "utf-8");
}

export function profileToStorageConfig(
  profile: ProviderProfile,
): StorageConfig {
  const { id: _id, name: _name, ...config } = profile;
  return config as StorageConfig;
}

export function createStorageProviderFromProfile(
  profile: ProviderProfile,
): StorageProvider {
  return createStorageProvider(profileToStorageConfig(profile));
}

/** @deprecated Use loadMultiConfig instead */
export function loadConfigFromFile(): StorageConfig | null {
  const multi = loadMultiConfig();
  if (!multi?.activeProfileId) return null;
  const active = multi.profiles.find(p => p.id === multi.activeProfileId);
  return active ? profileToStorageConfig(active) : null;
}

export function deleteConfigFiles(): void {
  const gcsKeyPath = join(CONFIG_DIR, "gcs-key.json");
  if (existsSync(CONFIG_PATH)) rmSync(CONFIG_PATH);
  if (existsSync(gcsKeyPath)) rmSync(gcsKeyPath);
}

/** @deprecated Use saveMultiConfig instead */
export function saveConfigToFile(config: StorageConfig): void {
  if (!existsSync(CONFIG_DIR)) {
    mkdirSync(CONFIG_DIR, { recursive: true });
  }
  writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), "utf-8");
}

/**
 * Create a storage provider based on configuration
 */
export function createStorageProvider(config: StorageConfig): StorageProvider {
  console.log(`Creating storage provider: ${config.provider.toUpperCase()}`);
  switch (config.provider) {
    case "s3":
      return new S3StorageProvider(config.s3);
    case "gcs":
      return new GCSStorageProvider(config.gcs);
    case "azure":
      return new AzureStorageProvider(config.azure);
    default:
      throw new Error(
        `Unsupported storage provider: ${config.provider as string}`,
      );
  }
}

/**
 * Create a storage provider from environment variables (fallback)
 */
export function createStorageProviderFromEnv(): StorageProvider | null {
  dotenv.config();

  // First try the saved config file
  const saved = loadConfigFromFile();
  if (saved) return createStorageProvider(saved);

  const provider = process.env["TACK_PROVIDER"] as
    | StorageProviderType
    | undefined;
  if (!provider) return null;

  const config: StorageConfig = { provider };

  switch (provider) {
    case "s3":
      config.s3 = {
        accessKeyId: process.env["AWS_ACCESS_KEY_ID"],
        secretAccessKey: process.env["AWS_SECRET_ACCESS_KEY"],
        region: process.env["AWS_REGION"],
        endpoint: process.env["AWS_ENDPOINT_URL"],
      };
      break;
    case "gcs":
      config.gcs = {
        projectId: process.env["GCS_PROJECT_ID"],
        keyFilename: process.env["GOOGLE_APPLICATION_CREDENTIALS"],
      };
      break;
    case "azure":
      config.azure = {
        connectionString: process.env["AZURE_STORAGE_CONNECTION_STRING"],
        accountName: process.env["AZURE_STORAGE_ACCOUNT_NAME"],
        accountKey: process.env["AZURE_STORAGE_ACCOUNT_KEY"],
      };
      break;
    default:
      return null;
  }

  return createStorageProvider(config);
}

export type { StorageProvider } from "./provider.js";
export { S3StorageProvider } from "./s3.js";
export { GCSStorageProvider } from "./gcs.js";
export { AzureStorageProvider } from "./azure.js";
