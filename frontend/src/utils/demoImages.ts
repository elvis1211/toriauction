/**
 * Demo images utilities for testing and lab workflows.
 * PNG data URIs are compliant with real PNG magic bytes (0x89, 0x50, 0x4E, 0x47),
 * ensuring they pass backend server-side binary validation.
 */

export const DEMO_PRODUCT_IMAGES: string[] = [
  // 1. Amber/Gold Product Image (PNG 100x80)
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGQAAABQCAIAAABga0e4AAAAl0lEQVR4nO3QsQkAIBDAwO/dv3VLe1ewC8JBBgg3Zy89NvnBR8GCBSsPFixYebBgwcqDBQtWHixYsPJgwYKVBwsWrDxYsGDlwYIFKw8WLFh5sGDByoMFC1YeLFiw8mDBgpUHCxasPFiwYOXBggUrDxYsWHmwYMHKgwULVh4sWLDyYMGClQcLFqw8WLBg5cGCBSsPFixYeRcIxYxvQ0JfIwAAAABJRU5ErkJggg==",
  // 2. Sky Blue Product Image (PNG 100x80)
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGQAAABQCAIAAABga0e4AAAAl0lEQVR4nO3QwQkAIBDAsBvL5d3Lpyv4K0KgA5TM2kePTX7wUbBgwcqDBQtWHixYsPJgwYKVBwsWrDxYsGDlwYIFKw8WLFh5sGDByoMFC1YeLFiw8mDBgpUHCxasPFiwYOXBggUrDxYsWHmwYMHKgwULVh4sWLDyYMGClQcLFqw8WLBg5cGCBSsPFixYebBgwcqDBQtW3gUAAjHFrsaOjgAAAABJRU5ErkJggg==",
  // 3. Emerald Green Product Image (PNG 100x80)
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGQAAABQCAIAAABga0e4AAAAl0lEQVR4nO3QUQkAIBTAwBfBysaynRX8G8LBAoybdbYem/zgo2DBgpUHCxasPFiwYOXBggUrDxYsWHmwYMHKgwULVh4sWLDyYMGClQcLFqw8WLBg5cGCBSsPFixYebBgwcqDBQtWHixYsPJgwYKVBwsWrDxYsGDlwYIFKw8WLFh5sGDByoMFC1YeLFiw8mDBgpUHCxasvAtfDUrZPRIRMQAAAABJRU5ErkJggg==",
];

/**
 * Safely encode any UTF-8 string to base64 without throwing DOMException
 * on Unicode characters (e.g. Vietnamese).
 */
export function utf8ToBase64(str: string): string {
  try {
    return btoa(
      encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_, p1) =>
        String.fromCharCode(parseInt(p1, 16)),
      ),
    );
  } catch {
    return btoa(str);
  }
}
