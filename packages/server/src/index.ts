import { createApp } from "./app.js";
import { createStorageProviderFromEnv } from "./storage/index.js";

export interface ServerOptions {
  port?: number;
  host?: string;
  staticDir?: string;
  logger?: boolean;
}

/**
 * Start the Tack server
 */
export async function startServer(options: ServerOptions = {}): Promise<void> {
  const port = options.port || parseInt(process.env["TACK_PORT"] || "3000", 10);
  const host = options.host || process.env["TACK_HOST"] || "localhost";

  // Create storage provider — null if not yet configured (wizard handles it)
  const storage = createStorageProviderFromEnv();

  // Create and configure the app
  const app = await createApp({
    storage,
    logger: options.logger ?? true,
    staticDir: options.staticDir,
  });

  try {
    await app.listen({ port, host });
    console.log(`\n🚀 Tack is running at http://${host}:${port}\n`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }

  // Graceful shutdown
  const shutdown = async () => {
    console.log("\nShutting down...");
    await app.close();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

// Export for CLI usage
export { createApp } from "./app.js";
export {
  createStorageProvider,
  createStorageProviderFromEnv,
} from "./storage/index.js";
export type { StorageProvider } from "./storage/index.js";
