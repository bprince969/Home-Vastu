import { localStorage } from "./local";
import type { StorageAdapter } from "./types";

// Only adapter for now. Swapping to R2/S3 later means adding a new file
// here and changing this one line — every caller uses the interface.
export const storage: StorageAdapter = localStorage;

export type { StorageAdapter } from "./types";
