import { createDrawingMetadataRepository } from "./metadata-repository";
import { createR2SceneStore, sceneKey } from "./scene-store";
import type { DrawingMetadata } from "./types";

export type ImportFailure = {
  line: number;
  id?: string;
  error: string;
};

export type ImportLargestObject = {
  id: string;
  bytes: number;
};

export type ImportDrawingsResult = {
  imported: number;
  failed: ImportFailure[];
  totalBytes: number;
  largestObject: ImportLargestObject | null;
};

export type ImportDrawingsOptions = {
  lines: AsyncIterable<string> | Iterable<string>;
  db: D1Database;
  bucket: R2Bucket;
  dryRun?: boolean;
};

type DumpRow = {
  id: string;
  slug?: string | null;
  name: string;
  data: string;
  share_token?: string | null;
  created_at: string;
  updated_at: string;
};

function byteLength(value: string): number {
  return new TextEncoder().encode(value).byteLength;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseRow(line: string): DumpRow {
  const parsed = JSON.parse(line) as unknown;

  if (!isRecord(parsed)) {
    throw new Error("Row must be a JSON object");
  }

  if (
    typeof parsed.id !== "string" ||
    typeof parsed.name !== "string" ||
    typeof parsed.data !== "string" ||
    typeof parsed.created_at !== "string" ||
    typeof parsed.updated_at !== "string"
  ) {
    throw new Error("Row is missing required drawing fields");
  }

  return {
    id: parsed.id,
    slug: typeof parsed.slug === "string" ? parsed.slug : "",
    name: parsed.name,
    data: parsed.data,
    share_token: typeof parsed.share_token === "string" ? parsed.share_token : null,
    created_at: parsed.created_at,
    updated_at: parsed.updated_at,
  };
}

async function putDrawing(
  row: DumpRow,
  metadata: ReturnType<typeof createDrawingMetadataRepository>,
  scenes: ReturnType<typeof createR2SceneStore>,
  dryRun: boolean,
): Promise<number> {
  try {
    JSON.parse(row.data);
  } catch (error) {
    throw new Error(`Invalid scene JSON: ${errorMessage(error)}`);
  }

  const bytes = byteLength(row.data);
  const record: DrawingMetadata = {
    id: row.id,
    name: row.name,
    slug: row.slug ?? "",
    share_token: row.share_token ?? null,
    r2_key: sceneKey(row.id),
    data_bytes: bytes,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };

  if (!dryRun) {
    await scenes.put(row.id, row.data);
    try {
      await metadata.upsert(record);
    } catch (error) {
      await scenes.delete(row.id).catch(() => undefined);
      throw error;
    }
  }

  return bytes;
}

export async function importDrawingsFromLines(options: ImportDrawingsOptions): Promise<ImportDrawingsResult> {
  const metadata = createDrawingMetadataRepository(options.db);
  const scenes = createR2SceneStore(options.bucket);
  const failed: ImportFailure[] = [];
  let imported = 0;
  let totalBytes = 0;
  let largestObject: ImportLargestObject | null = null;
  let lineNumber = 0;

  for await (const line of options.lines) {
    lineNumber += 1;

    if (line.trim() === "") {
      continue;
    }

    let row: DumpRow;

    try {
      row = parseRow(line);
    } catch (error) {
      failed.push({ line: lineNumber, error: `Invalid row JSON: ${errorMessage(error)}` });
      continue;
    }

    try {
      const bytes = await putDrawing(row, metadata, scenes, options.dryRun ?? false);
      imported += 1;
      totalBytes += bytes;

      if (!largestObject || bytes > largestObject.bytes) {
        largestObject = { id: row.id, bytes };
      }
    } catch (error) {
      failed.push({ line: lineNumber, id: row.id, error: errorMessage(error) });
    }
  }

  return { imported, failed, totalBytes, largestObject };
}
