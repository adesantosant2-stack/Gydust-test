export type VideoUrlKind = "hls" | "video" | "page" | "unknown";

const VIDEO_EXT = /\.(mp4|webm|m4v|mov)$/i;
const PAGE_EXT = /\.(html?|php|aspx?|jsp)$/i;
const PAGE_PATH = /\/(episode|watch|anime|series|film|movie)\//i;

/**
 * Tells whether a URL looks like a direct video link, a web page, or something else.
 * "unknown" covers extension-less links that can still be direct streams; those are allowed.
 */
export function classifyVideoUrl(raw: string): VideoUrlKind {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return "page";
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return "page";
  const path = u.pathname;
  if (/\.m3u8$/i.test(path)) return "hls";
  if (VIDEO_EXT.test(path)) return "video";
  if (PAGE_EXT.test(path) || path.endsWith("/") || PAGE_PATH.test(path)) return "page";
  return "unknown";
}

/** True when the URL is a web page (for example /episode/.../), not a video link. */
export function isPageVideoUrl(raw: string): boolean {
  return classifyVideoUrl(raw) === "page";
}

export const PAGE_URL_MESSAGE =
  "Tautan ini halaman web, bukan tautan video. Hapus sumber ini, lalu tambahkan tautan .m3u8 atau .mp4.";
