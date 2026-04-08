import { defineConfig } from "tsup";
import { resolve } from "node:path";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  clean: true,
  dts: false,
  splitting: false,
  esbuildOptions(options) {
    options.alias = {
      "@tack/server": resolve(__dirname, "../server/src/index.ts"),
      "@tack/shared": resolve(__dirname, "../shared/src/index.ts"),
    };
  },
});
