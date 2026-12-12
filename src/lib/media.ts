/** Image types the admin may upload, with the extension each is stored under. */
export const MEDIA_TYPES: Record<string, string> = {
  "image/webp": "webp",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/avif": "avif",
  "image/gif": "gif",
};
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MEDIA_NAME = /^[0-9a-f-]{36}\.(webp|png|jpg|avif|gif)$/;
export const mediaUrl = (name: string) => `/api/public/media/${name}`;
