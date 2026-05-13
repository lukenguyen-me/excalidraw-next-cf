import type { DrawingMetadata } from "./types";

export type ListDrawingMetadataOptions = {
  limit?: number;
  offset?: number;
};

export type UpdateDrawingMetadataInput = Partial<
  Pick<DrawingMetadata, "name" | "slug" | "share_token" | "r2_key" | "data_bytes" | "updated_at">
>;

type DrawingMetadataRow = DrawingMetadata;

const fields = [
  "id",
  "name",
  "slug",
  "share_token",
  "r2_key",
  "data_bytes",
  "created_at",
  "updated_at",
] as const;

const updateColumns = new Set<keyof UpdateDrawingMetadataInput>([
  "name",
  "slug",
  "share_token",
  "r2_key",
  "data_bytes",
  "updated_at",
]);

function normalize(row: DrawingMetadataRow | null): DrawingMetadata | null {
  return row;
}

export function createDrawingMetadataRepository(db: D1Database) {
  return {
    async create(metadata: DrawingMetadata): Promise<DrawingMetadata> {
      await db
        .prepare(
          `INSERT INTO drawings (${fields.join(", ")})
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          metadata.id,
          metadata.name,
          metadata.slug,
          metadata.share_token,
          metadata.r2_key,
          metadata.data_bytes,
          metadata.created_at,
          metadata.updated_at,
        )
        .run();

      return metadata;
    },

    async upsert(metadata: DrawingMetadata): Promise<DrawingMetadata> {
      await db
        .prepare(
          `INSERT INTO drawings (${fields.join(", ")})
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             name = excluded.name,
             slug = excluded.slug,
             share_token = excluded.share_token,
             r2_key = excluded.r2_key,
             data_bytes = excluded.data_bytes,
             created_at = excluded.created_at,
             updated_at = excluded.updated_at`,
        )
        .bind(
          metadata.id,
          metadata.name,
          metadata.slug,
          metadata.share_token,
          metadata.r2_key,
          metadata.data_bytes,
          metadata.created_at,
          metadata.updated_at,
        )
        .run();

      return metadata;
    },

    async list(options: ListDrawingMetadataOptions = {}): Promise<DrawingMetadata[]> {
      const limit = options.limit ?? 100;
      const offset = options.offset ?? 0;
      const result = await db
        .prepare(
          `SELECT ${fields.join(", ")}
           FROM drawings
           ORDER BY created_at DESC
           LIMIT ? OFFSET ?`,
        )
        .bind(limit, offset)
        .all<DrawingMetadataRow>();

      return result.results.map((row) => normalize(row)!);
    },

    async count(): Promise<number> {
      const row = await db.prepare("SELECT COUNT(*) AS total FROM drawings").first<{ total: number }>();

      return row?.total ?? 0;
    },

    async findById(id: string): Promise<DrawingMetadata | null> {
      const row = await db
        .prepare(`SELECT ${fields.join(", ")} FROM drawings WHERE id = ?`)
        .bind(id)
        .first<DrawingMetadataRow>();

      return normalize(row);
    },

    async findByShareToken(shareToken: string): Promise<DrawingMetadata | null> {
      const row = await db
        .prepare(`SELECT ${fields.join(", ")} FROM drawings WHERE share_token = ?`)
        .bind(shareToken)
        .first<DrawingMetadataRow>();

      return normalize(row);
    },

    async findBySlug(slug: string): Promise<DrawingMetadata | null> {
      const row = await db
        .prepare(`SELECT ${fields.join(", ")} FROM drawings WHERE slug = ?`)
        .bind(slug)
        .first<DrawingMetadataRow>();

      return normalize(row);
    },

    async update(id: string, input: UpdateDrawingMetadataInput): Promise<DrawingMetadata | null> {
      const entries = Object.entries(input).filter(
        (entry): entry is [keyof UpdateDrawingMetadataInput, string | number | null] =>
          updateColumns.has(entry[0] as keyof UpdateDrawingMetadataInput) && entry[1] !== undefined,
      );

      if (entries.length === 0) {
        return this.findById(id);
      }

      const assignments = entries.map(([column]) => `${column} = ?`).join(", ");
      const values = entries.map(([, value]) => value);

      await db
        .prepare(`UPDATE drawings SET ${assignments} WHERE id = ?`)
        .bind(...values, id)
        .run();

      return this.findById(id);
    },

    async delete(id: string): Promise<boolean> {
      const result = await db.prepare("DELETE FROM drawings WHERE id = ?").bind(id).run();

      return result.meta.changes > 0;
    },
  };
}
