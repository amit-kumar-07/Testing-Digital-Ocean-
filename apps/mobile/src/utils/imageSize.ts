// ════════════════════════════════════════════════════════════
//  Image Size Utilities
// ════════════════════════════════════════════════════════════

/** Maximum allowed image file size in bytes (2 MB) */
export const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024;

/** Human-readable max size label */
export const MAX_IMAGE_SIZE_LABEL = '2 MB';

/**
 * Returns true if the file size exceeds the allowed limit.
 * Pass `fileSize` from react-native-image-picker asset.
 */
export function isImageTooLarge(fileSize?: number): boolean {
  return !!fileSize && fileSize > MAX_IMAGE_SIZE_BYTES;
}
