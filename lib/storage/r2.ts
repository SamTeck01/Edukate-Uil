import "server-only";
import { AwsClient } from "aws4fetch";

/**
 * Cloudflare R2 via its S3 API. Server-only: the key never reaches the browser.
 * The app checks permissions in Supabase (RLS) first, then hands out short-lived signed URLs.
 */
function env() {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = process.env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET) throw new Error("R2 is not configured");
  return { account: R2_ACCOUNT_ID, key: R2_ACCESS_KEY_ID, secret: R2_SECRET_ACCESS_KEY, bucket: R2_BUCKET };
}

let client: AwsClient | null = null;
const r2 = () => (client ??= new AwsClient({ accessKeyId: env().key, secretAccessKey: env().secret, service: "s3", region: "auto" }));

const objectUrl = (key: string) => {
  const { account, bucket } = env();
  if (!/^[A-Za-z0-9/_.-]{1,300}$/.test(key) || key.includes("..")) throw new Error("Bad object key");
  return new URL(`https://${account}.r2.cloudflarestorage.com/${bucket}/${key}`);
};

async function presign(method: "GET" | "PUT", key: string, expiresIn: number, extra: Record<string, string> = {}) {
  const url = objectUrl(key);
  url.searchParams.set("X-Amz-Expires", String(expiresIn));
  for (const [k, v] of Object.entries(extra)) url.searchParams.set(k, v);
  const signed = await r2().sign(new Request(url, { method }), { aws: { signQuery: true } });
  return signed.url;
}

/** Read link (default 10 min). `downloadName` makes the browser save the file instead of showing it. */
export function signedGetUrl(key: string, opts: { expiresIn?: number; downloadName?: string } = {}) {
  const extra: Record<string, string> = {};
  if (opts.downloadName) extra["response-content-disposition"] = `attachment; filename="${opts.downloadName.replace(/["\\\r\n]/g, "")}"`;
  return presign("GET", key, opts.expiresIn ?? 600, extra);
}

/** Upload link (default 5 min). The browser must PUT with the same Content-Type. */
export function signedPutUrl(key: string, expiresIn = 300) {
  return presign("PUT", key, expiresIn);
}

/** Server-side existence/size check (used to validate uploads before trusting them). */
export async function headObject(key: string): Promise<{ size: number; type: string | null } | null> {
  const res = await r2().fetch(objectUrl(key), { method: "HEAD" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`R2 HEAD failed: ${res.status}`);
  return { size: Number(res.headers.get("content-length") ?? 0), type: res.headers.get("content-type") };
}

export async function deleteObject(key: string) {
  const res = await r2().fetch(objectUrl(key), { method: "DELETE" });
  if (!res.ok && res.status !== 404) throw new Error(`R2 DELETE failed: ${res.status}`);
}

/** List objects under a prefix (ListObjectsV2, follows pagination). */
export async function listObjects(prefix: string): Promise<{ key: string; lastModified: Date }[]> {
  const { account, bucket } = env();
  const out: { key: string; lastModified: Date }[] = [];
  let token: string | undefined;
  do {
    const url = new URL(`https://${account}.r2.cloudflarestorage.com/${bucket}`);
    url.searchParams.set("list-type", "2");
    url.searchParams.set("prefix", prefix);
    if (token) url.searchParams.set("continuation-token", token);
    const res = await r2().fetch(url, { method: "GET" });
    if (!res.ok) throw new Error(`R2 LIST failed: ${res.status}`);
    const xml = await res.text();
    for (const m of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
      const key = /<Key>([^<]*)<\/Key>/.exec(m[1])?.[1];
      const lm = /<LastModified>([^<]*)<\/LastModified>/.exec(m[1])?.[1];
      if (key && lm) out.push({ key, lastModified: new Date(lm) });
    }
    token = /<IsTruncated>true<\/IsTruncated>/.test(xml) ? /<NextContinuationToken>([^<]*)<\/NextContinuationToken>/.exec(xml)?.[1] : undefined;
  } while (token);
  return out;
}

/** Server-side upload (tests, staff tools). */
export async function putObject(key: string, body: BodyInit, contentType: string) {
  const res = await r2().fetch(objectUrl(key), { method: "PUT", body, headers: { "content-type": contentType } });
  if (!res.ok) throw new Error(`R2 PUT failed: ${res.status}`);
}
