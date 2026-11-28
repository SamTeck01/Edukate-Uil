/** External community link (WhatsApp/Telegram) from env; falls back to the in-app community page. */
export const COMMUNITY_URL = process.env.NEXT_PUBLIC_COMMUNITY_URL || "/community";
export const COMMUNITY_IS_EXTERNAL = /^https?:\/\//.test(COMMUNITY_URL);
