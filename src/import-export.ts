// Import types and portable export / import handlers.

import type { Listed, Unsubscribe } from "./common";

/** What an import creates: shelves, or smart shelves. */
export type ImportTarget = "shelves" | "smart_shelves";

/** A file type a plugin adds to the import choices. */
export interface ExternalImportTypeDescriptor {
  /** The type's id; a handler with the same id converts what the importer reads. */
  id: string;
  /** The name shown for the type. */
  label?: string;
  /** The name shown for the type; takes the place of `label`. */
  displayName?: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** What the import creates. */
  target?: ImportTarget;
  /** The extension of the files the type reads. */
  fileExtension?: string;
  /** Drawn beside the name; opaque, so the package names no UI library. */
  icon?: unknown;
  /** Asks the user for the text to import; resolves to nothing when they cancel. */
  importer?(): Promise<unknown> | unknown;
  /** Reads the text of a file into a {@link ParsedImport}. */
  parse?(raw: string): Promise<unknown>;
  /** Runs the import itself. */
  runImport?(): void | Promise<void>;
}

/** Turns Deck Shelves' snapshot JSON (shelves, smart shelves and saved filters) into a plugin's own
 *  format. The snapshot travels as a JSON string, so the round trip is lossless. */
export interface ExportHandlerDescriptor {
  /** The handler's id, unique among export handlers. */
  id: string;
  /** The name shown for the handler. */
  displayName: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** The extension of the file it makes. */
  fileExtension?: string;
  /** Drawn beside the name; opaque, so the package names no UI library. */
  icon?: unknown;
  /** Converts Deck Shelves' snapshot, as JSON text, into the plugin's format. */
  export(snapshotJson: string): string | Promise<string>;
}

/** Turns a file in a plugin's own format into Deck Shelves' snapshot JSON, the reverse of an
 *  {@link ExportHandlerDescriptor}. */
export interface ImportHandlerDescriptor {
  /** The handler's id, unique among import handlers. */
  id: string;
  /** The name shown for the handler. */
  displayName: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** The extension of the files it reads. */
  fileExtension?: string;
  /** Drawn beside the name; opaque, so the package names no UI library. */
  icon?: unknown;
  /** Converts a file in the plugin's format into Deck Shelves' snapshot, as JSON text. */
  import(raw: string): string | Promise<string>;
}

/** An import file parsed into shelves and smart shelves, before Deck Shelves creates them. */
export interface ParsedImport {
  /** The shelves to create, each fed by a plugin's shelf source. */
  shelves?: Array<{
    title: string;
    source: { type: "external"; sourceId: string };
    limit?: number;
  }>;
  /** The smart shelves to create. */
  smartShelves?: Array<{
    title: string;
    mode: string;
    limit?: number;
  }>;
}

export interface ImportExportApi {
  registerImportType(d: ExternalImportTypeDescriptor): Unsubscribe;
  getRegisteredImportTypes(): ReadonlyArray<Listed<ExternalImportTypeDescriptor>>;
  getRegisteredImportTypesForTarget(
    target: ImportTarget,
  ): ReadonlyArray<Listed<ExternalImportTypeDescriptor>>;
  registerExportHandler(d: ExportHandlerDescriptor): Unsubscribe;
  registerImportHandler(d: ImportHandlerDescriptor): Unsubscribe;
  getRegisteredExportHandlers(): ReadonlyArray<Listed<ExportHandlerDescriptor>>;
  getRegisteredImportHandlers(): ReadonlyArray<Listed<ImportHandlerDescriptor>>;
}
