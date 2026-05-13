import { createReadStream } from "node:fs";
import { resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { getPlatformProxy } from "wrangler";

import { importDrawingsFromLines } from "@/server/drawings/importer";

type CliOptions = {
  file: string;
  env?: string;
  remoteBindings: boolean;
  dryRun: boolean;
};

function parseArgs(args: string[]): CliOptions {
  const options: CliOptions = {
    file: "../drawings.ndjson",
    remoteBindings: false,
    dryRun: false,
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];

    if (arg === "--file") {
      options.file = args[index + 1] ?? options.file;
      index += 1;
    } else if (arg === "--env") {
      options.env = args[index + 1];
      index += 1;
    } else if (arg === "--remote-bindings") {
      options.remoteBindings = true;
    } else if (arg === "--dry-run") {
      options.dryRun = true;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return options;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const platform = await getPlatformProxy<CloudflareEnv>({
    configPath: "./wrangler.jsonc",
    environment: options.env,
    remoteBindings: options.remoteBindings,
  });

  try {
    const file = resolve(options.file);
    const lines = createInterface({
      input: createReadStream(file, { encoding: "utf8" }),
      crlfDelay: Infinity,
    });

    const result = await importDrawingsFromLines({
      lines,
      db: platform.env.DB,
      bucket: platform.env.SCENES_BUCKET,
      dryRun: options.dryRun,
    });

    console.log(`Imported: ${result.imported}`);
    console.log(`Failed: ${result.failed.length}`);
    console.log(`Total bytes: ${result.totalBytes}`);
    console.log(
      `Largest object: ${
        result.largestObject ? `${result.largestObject.id} (${result.largestObject.bytes} bytes)` : "none"
      }`,
    );

    for (const failure of result.failed) {
      console.error(`Line ${failure.line}${failure.id ? ` (${failure.id})` : ""}: ${failure.error}`);
    }

    if (result.failed.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    await platform.dispose();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
