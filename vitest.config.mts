import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-pool-workers";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const d1Migrations = await readD1Migrations("./migrations");
const drawingDump = readFileSync(new URL("../drawings.ndjson", import.meta.url), "utf8");

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  plugins: [
    cloudflareTest({
      main: "./src/test-worker.ts",
      wrangler: { configPath: "./wrangler.jsonc" },
    }),
  ],
  test: {
    include: ["src/**/*.test.ts"],
    provide: {
      d1Migrations: JSON.stringify(d1Migrations),
      drawingDump,
    },
  },
});
