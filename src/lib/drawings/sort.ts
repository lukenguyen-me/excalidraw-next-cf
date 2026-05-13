import type { DrawingMetadata } from "./types";

export type SortField = "name" | "created_at" | "updated_at";
export type SortDirection = "asc" | "desc";

export function sortDrawings(
  drawings: DrawingMetadata[],
  field: SortField,
  direction: SortDirection,
): DrawingMetadata[] {
  const sorted = [...drawings].sort((a, b) => {
    const comparison = field === "name"
      ? a.name.localeCompare(b.name)
      : new Date(a[field]).getTime() - new Date(b[field]).getTime();

    return direction === "asc" ? comparison : -comparison;
  });

  return sorted;
}

