import "server-only";
import { isR2AvatarKey } from "./avatar";
import { signedGetUrl } from "./r2";

/** Display URL for profiles.avatar_url: R2 key -> 1h signed URL; legacy full URL -> as-is. */
export async function resolveAvatarUrl(value: string | null | undefined): Promise<string | null> {
  if (!value) return null;
  if (!isR2AvatarKey(value)) return value;
  try { return await signedGetUrl(value, { expiresIn: 3600 }); } catch { return null; }
}
