import { Command } from "commander";
import open from "open";
import { startServer } from "@tack/server";
import type { StorageProviderType } from "@tack/shared";
import { loadConfig, validateConfig } from "../utils/index.js";
import { createConnection } from "node:net";

interface ServeOptions {
  port?: string;
  host?: string;
  provider?: StorageProviderType;
  open?: boolean;
}

/**
 * Check if a port is listening (for detecting Vite dev server)
 */
async function isPortListening(
  port: number,
  host = "localhost",
): Promise<boolean> {
  return new Promise(resolve => {
    const socket = createConnection({ port, host }, () => {
      socket.end();
      resolve(true);
    });
    socket.on("error", () => resolve(false));
    socket.setTimeout(100);
    socket.on("timeout", () => {
      socket.destroy();
      resolve(false);
    });
  });
}

export function createServeCommand(): Command {
  const serve = new Command("serve")
    .description("Start the Tack web server")
    .option("-p, --port <number>", "Port to run the server on", "3000")
    .option("-H, --host <host>", "Host to bind to", "localhost")
    .option("--provider <provider>", "Storage provider (s3, gcs, azure)", "s3")
    .option("--no-open", "Do not open browser automatically")
    .action(async (options: ServeOptions) => {
      try {
        const config = loadConfig({
          port: options.port ? parseInt(options.port, 10) : undefined,
          host: options.host,
          provider: options.provider,
          openBrowser: options.open,
        });

        validateConfig(config);

        // Set environment variable for provider
        process.env["TACK_PROVIDER"] = config.provider;

        console.log("");
        console.log("  ╔════════════════════════════════════════╗");
        console.log("  ║                                        ║");
        console.log("  ║   ████████╗ █████╗  ██████╗██╗  ██╗   ║");
        console.log("  ║   ╚══██╔══╝██╔══██╗██╔════╝██║ ██╔╝   ║");
        console.log("  ║      ██║   ███████║██║     █████╔╝    ║");
        console.log("  ║      ██║   ██╔══██║██║     ██╔═██╗    ║");
        console.log("  ║      ██║   ██║  ██║╚██████╗██║  ██╗   ║");
        console.log("  ║      ╚═╝   ╚═╝  ╚═╝ ╚═════╝╚═╝  ╚═╝   ║");
        console.log("  ║                                        ║");
        console.log("  ║      Object Storage File Explorer      ║");
        console.log("  ╚════════════════════════════════════════╝");
        console.log("");
        console.log(`  Provider: ${config.provider.toUpperCase()}`);
        console.log("");

        // Start the server
        await startServer({
          port: config.port,
          host: config.host,
          logger: true,
        });

        // Open browser
        if (config.openBrowser) {
          // In development mode, prefer Vite dev server (port 5173) for HMR
          const vitePort = 5173;
          const isViteRunning = await isPortListening(vitePort, config.host);

          const url = isViteRunning
            ? `http://${config.host}:${vitePort}`
            : `http://${config.host}:${config.port}`;

          if (isViteRunning) {
            console.log(`  🔥 Opening Vite dev server with HMR: ${url}`);
          }

          await open(url);
        }
      } catch (error) {
        console.error(
          "Error starting server:",
          error instanceof Error ? error.message : error,
        );
        process.exit(1);
      }
    });

  return serve;
}
