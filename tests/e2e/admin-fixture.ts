import { AwsClient } from "aws4fetch";
import { makePdf } from "./make-pdf";

/** Uploads/deletes the PDF used by admin review specs (same R2 key the fixture materials point at). */
function client() {
  const { R2_ACCOUNT_ID: a, R2_ACCESS_KEY_ID: k, R2_SECRET_ACCESS_KEY: s, R2_BUCKET: b } = process.env;
  return { aws: new AwsClient({ accessKeyId: k!, secretAccessKey: s!, service: "s3", region: "auto" }), url: `https://${a}.r2.cloudflarestorage.com/${b}/e2e-admin/fixture.pdf` };
}
export async function putFixturePdf() {
  const { aws, url } = client();
  const res = await aws.fetch(url, { method: "PUT", body: new Uint8Array(makePdf(2)), headers: { "content-type": "application/pdf" } });
  if (!res.ok) throw new Error(`R2 PUT ${res.status}`);
}
export async function deleteFixturePdf() { const { aws, url } = client(); await aws.fetch(url, { method: "DELETE" }); }
