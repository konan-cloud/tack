import type { StorageProviderType } from "@tack/shared";

export interface TackConfig {
  port: number;
  host: string;
  provider: StorageProviderType;
  openBrowser: boolean;
}

export function loadConfig(options: Partial<TackConfig> = {}): TackConfig {
  return {
    port: options.port ?? parseInt(process.env["TACK_PORT"] || "3000", 10),
    host: options.host ?? process.env["TACK_HOST"] ?? "localhost",
    provider:
      options.provider ??
      (process.env["TACK_PROVIDER"] as StorageProviderType) ??
      "s3",
    openBrowser: options.openBrowser ?? true,
  };
}

export function validateConfig(config: TackConfig): void {
  if (config.port < 1 || config.port > 65535) {
    throw new Error(`Invalid port number: ${config.port}`);
  }

  const validProviders: StorageProviderType[] = ["s3", "gcs", "azure"];
  if (!validProviders.includes(config.provider)) {
    throw new Error(
      `Invalid provider: ${config.provider}. Must be one of: ${validProviders.join(", ")}`,
    );
  }
}
