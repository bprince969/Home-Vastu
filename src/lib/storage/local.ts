import { mkdir, readFile, rm, stat, writeFile } from "fs/promises";
import path from "path";
import type { StorageAdapter } from "./types";
import { signStorageUrl } from "./sign";

// turbopackIgnore: STORAGE_DIR is always a local dev/single-instance path, never
// bundled into deployed server code (this adapter is swapped for a cloud one in prod).
const STORAGE_DIR = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.STORAGE_DIR ?? "./storage");

function resolveKeyPath(key: string): string {
  const resolved = path.resolve(/* turbopackIgnore: true */ STORAGE_DIR, key);
  if (!resolved.startsWith(STORAGE_DIR + path.sep)) {
    throw new Error("Invalid storage key");
  }
  return resolved;
}

/**
 * Stores files on local disk, outside /public, served through a signed
 * route (/api/storage/[...path]) so access control matches what a real
 * S3/R2 presigned URL would give us. Swap for a cloud adapter later by
 * implementing the same StorageAdapter interface.
 */
export const localStorage: StorageAdapter = {
  async putObject(key, body) {
    const filePath = resolveKeyPath(key);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, body);
    const { size } = await stat(filePath);
    return { key, sizeBytes: size };
  },

  async getSignedUrl(key, expirySeconds = 600) {
    return signStorageUrl(key, expirySeconds);
  },

  async deleteObject(key) {
    const filePath = resolveKeyPath(key);
    await rm(filePath, { force: true });
  },
};

/** Used only by the /api/storage route handler — not part of the public interface. */
export async function readLocalObject(key: string): Promise<Buffer> {
  const filePath = resolveKeyPath(key);
  return readFile(filePath);
}
