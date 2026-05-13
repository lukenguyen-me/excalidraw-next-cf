import "vitest";

declare module "vitest" {
  export interface ProvidedContext {
    d1Migrations: string;
    drawingDump: string;
  }
}
