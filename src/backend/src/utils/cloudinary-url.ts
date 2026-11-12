import { env } from '../config/env';

/**
 * Clients send back the URL they got from the upload endpoint, not always the publicId. Without
 * a publicId a replaced image can never be deleted from Cloudinary, so recover it from the URL.
 */
export function publicIdFromUrl(url: string): string | null {
  const match = url.match(/^https?:\/\/res\.cloudinary\.com\/([^/]+)\/image\/upload\/(.+)$/);
  if (!match) return null;

  const [, cloud, rest] = match;
  if (cloud !== env.CLOUDINARY_CLOUD_NAME) return null;

  // Anything before the version segment is a transformation, not part of the id.
  const parts = rest.split('/');
  const version = parts.findIndex((p) => /^v\d+$/.test(p));
  const path = (version >= 0 ? parts.slice(version + 1) : parts).join('/');

  return path.replace(/\.[a-z0-9]+$/i, '') || null;
}
