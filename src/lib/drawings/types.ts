export type DrawingScene = {
  elements: unknown[];
  appState: Record<string, unknown>;
  files: Record<string, unknown>;
};

export type Drawing = {
  id: string;
  name: string;
  data: Record<string, unknown>;
  share_token: string | null;
  created_at: string;
  updated_at: string;
};

export type DrawingMetadata = Omit<Drawing, "data">;

export type DrawingListResponse = {
  drawings: DrawingMetadata[];
  total: number;
  limit: number;
  offset: number;
};

export type CreateDrawingRequest = {
  name: string;
  data: Record<string, unknown>;
};

export type UpdateDrawingRequest = {
  name?: string;
  data?: Record<string, unknown>;
};

