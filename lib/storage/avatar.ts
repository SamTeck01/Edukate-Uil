/** Pure avatar helpers (no I/O) so they can be unit-tested. */
export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export function validateAvatar(type: string, size: number): string | null {
  if (!(AVATAR_TYPES as readonly string[]).includes(type)) return "Use a JPG, PNG or WebP image.";
  if (size <= 0) return "That file is empty.";
  if (size > AVATAR_MAX_BYTES) return "Use an image under 2 MB.";
  return null;
}

/** Checks the real file signature so a renamed non-image can't pass on its declared type alone. */
export function matchesSignature(type: string, b: Uint8Array): boolean {
  if (type === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (type === "image/png") return [0x89, 0x50, 0x4e, 0x47].every((v, i) => b[i] === v);
  if (type === "image/webp") return String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP";
  return false;
}

export const avatarKey = (userId: string, uuid: string, type: string) => `avatars/${userId}/${uuid}.${EXT[type]}`;

const KEY_RE = /^avatars\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;
/** True for an R2 avatar key owned by `userId`. */
export const isOwnAvatarKey = (key: string, userId: string) => KEY_RE.test(key) && key.startsWith(`avatars/${userId}/`);
/** profiles.avatar_url is either an R2 key (new) or a full Supabase-hosted URL (legacy). */
export const isR2AvatarKey = (v: string | null | undefined): v is string => !!v && KEY_RE.test(v);
