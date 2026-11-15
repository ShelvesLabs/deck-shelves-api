// Import types and portable export / import handlers.

import type { Unsubscribe } from "./common";

export type ImportTarget = "shelves" | "smart_shelves";

export interface ExternalImportTypeDescriptor {
  id: string;
  label?: string;
  displayName?: string;
  version?: string | number;
  target?: ImportTarget;
  fileExtension?: string;
  icon?: unknown;
  importer?(): Promise<unknown> | unknown;
  parse?(raw: string): Promise<unknown>;
  runImport?(): void | Promise<void>;
}

// A handler converts between Deck Shelves' snapshot JSON (shelves, smart shelves and saved
// filters) and a plugin's own format. The snapshot travels as a JSON string, so the round trip
// is lossless.

export interface ExportHandlerDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  fileExtension?: string;
  icon?: unknown;
  export(snapshotJson: string): string | Promise<string>;
}

export interface ImportHandlerDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  fileExtension?: string;
  icon?: unknown;
  import(raw: string): string | Promise<string>;
}

// An import file parsed into shelves and smart shelves, before the host creates them.
export interface ParsedImport {
  shelves?: Array<{
    title: string;
    source: { type: "external"; sourceId: string };
    limit?: number;
  }>;
  smartShelves?: Array<{
    title: string;
    mode: string;
    limit?: number;
  }>;
}

export interface ImportExportApi {
  registerImportType(d: ExternalImportTypeDescriptor): Unsubscribe;
  getRegisteredImportTypes(): ReadonlyArray<ExternalImportTypeDescriptor>;
  getRegisteredImportTypesForTarget(
    target: ImportTarget,
  ): ReadonlyArray<ExternalImportTypeDescriptor>;
  registerExportHandler(d: ExportHandlerDescriptor): Unsubscribe;
  registerImportHandler(d: ImportHandlerDescriptor): Unsubscribe;
  getRegisteredExportHandlers(): ReadonlyArray<ExportHandlerDescriptor>;
  getRegisteredImportHandlers(): ReadonlyArray<ImportHandlerDescriptor>;
}
