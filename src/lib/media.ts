/** Image types the admin may upload. */
export const MEDIA_TYPES: Record<string, string> = {
  "image/webp": "webp",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/avif": "avif",
  "image/gif": "gif",
};
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MEDIA_ID = /^[0-9a-f-]{36}$/;
export const mediaUrl = (id: string) => `/api/img/${id}`;
