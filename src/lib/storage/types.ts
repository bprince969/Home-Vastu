/**
 * Storage is kept behind this interface so a provider swap (e.g. to
 * Cloudflare R2 or S3 later) only means writing a new adapter — nothing
 * else in the app imports a provider SDK directly.
 */
export type StorageAdapter = {
  /** Writes a buffer under `key` and returns it unchanged for convenience. */
  putObject(key: string, body: Buffer, contentType: string): Promise<{ key: string; sizeBytes: number }>;
  /** Returns a time-limited URL the browser can GET the object from. */
  getSignedUrl(key: string, expirySeconds?: number): Promise<string>;
  deleteObject(key: string): Promise<void>;
};
