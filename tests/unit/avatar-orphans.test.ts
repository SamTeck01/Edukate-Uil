import { describe, expect, it } from "vitest";
import { avatarKey, isOwnAvatarKey, isR2AvatarKey, matchesSignature, validateAvatar } from "@/lib/storage/avatar";
import { selectOrphans } from "@/lib/storage/orphans";

const U = "11111111-1111-4111-8111-111111111111";
const V = "22222222-2222-4222-8222-222222222222";

describe("avatar validation", () => {
  it("accepts jpeg/png/webp up to 2 MB", () => {
    expect(validateAvatar("image/png", 1000)).toBeNull();
    expect(validateAvatar("image/webp", 2 * 1024 * 1024)).toBeNull();
  });
  it("rejects other types, empty and oversize", () => {
    expect(validateAvatar("image/gif", 1000)).toMatch(/JPG/);
    expect(validateAvatar("image/png", 0)).toMatch(/empty/);
    expect(validateAvatar("image/jpeg", 2 * 1024 * 1024 + 1)).toMatch(/2 MB/);
  });
  it("checks file signatures", () => {
    expect(matchesSignature("image/png", Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0]))).toBe(true);
    expect(matchesSignature("image/jpeg", Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]))).toBe(true);
    expect(matchesSignature("image/png", Uint8Array.from([1, 2, 3, 4]))).toBe(false);
    const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBP");
    expect(matchesSignature("image/webp", webp)).toBe(true);
  });
  it("builds and recognises owned keys", () => {
    const key = avatarKey(U, V, "image/webp");
    expect(key).toBe(`avatars/${U}/${V}.webp`);
    expect(isOwnAvatarKey(key, U)).toBe(true);
    expect(isOwnAvatarKey(key, V)).toBe(false);
    expect(isR2AvatarKey(key)).toBe(true);
    expect(isR2AvatarKey("https://x.supabase.co/storage/v1/object/public/avatars/a.png")).toBe(false);
    expect(isOwnAvatarKey(`avatars/${U}/../x.png`, U)).toBe(false);
  });
});

describe("selectOrphans", () => {
  const now = new Date("2026-01-10T12:00:00Z");
  const ago = (h: number) => new Date(now.getTime() - h * 3_600_000);
  const objs = [
    { key: "uploads/a/old-orphan.pdf", lastModified: ago(30) },
    { key: "uploads/a/old-used.pdf", lastModified: ago(48) },
    { key: "uploads/a/fresh.pdf", lastModified: ago(2) },
    { key: "avatars/a/x.png", lastModified: ago(100) },
  ];
  it("returns only old, unreferenced uploads", () => {
    expect(selectOrphans(objs, new Set(["uploads/a/old-used.pdf"]), now)).toEqual(["uploads/a/old-orphan.pdf"]);
  });
});
