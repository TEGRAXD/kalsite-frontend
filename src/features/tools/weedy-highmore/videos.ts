export type VideoPlatform = "youtube" | "bilibili" | "other";

export type HolemoreVideoInput =
  | string
  | {
    url: string;
    /** Optional short tag badge on the card (e.g. "D18", "3 Methods"). */
    tag?: string;
  };

export interface ResolvedHolemoreVideo {
  id: string;
  url: string;
  platform: VideoPlatform;
  title: string;
  thumbnail: string | null;
  channelName: string | null;
  channelUrl: string | null;
  channelAvatar: string | null;
  tag?: string;
}

/**
 * Add YouTube or Bilibili video URLs here.
 * Title, thumbnail, channel name, channel link, and channel profile avatar
 * are extracted dynamically from YouTube / Bilibili metadata on the server.
 */
export const HOLEMORE_VIDEOS: readonly HolemoreVideoInput[] = [
  "https://www.bilibili.com/video/BV1o24y1f7jB/",
  "https://www.youtube.com/watch?v=X4PdkL85iGA"
];

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function normalizeHttpsUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("//")) return `https:${trimmed}`;
  if (trimmed.startsWith("http://")) {
    return trimmed.replace(/^http:\/\//, "https://");
  }
  return trimmed;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16)),
    );
}

function extractMetaContent(
  html: string,
  attrName: "property" | "name",
  attrValue: string,
): string | null {
  const escaped = attrValue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(
      `<meta[^>]*\\b${attrName}=(["'])${escaped}\\1[^>]*\\bcontent=(["'])([\\s\\S]*?)\\2[^>]*>`,
      "i",
    ),
    new RegExp(
      `<meta[^>]*\\bcontent=(["'])([\\s\\S]*?)\\1[^>]*\\b${attrName}=(["'])${escaped}\\3[^>]*>`,
      "i",
    ),
  ];

  const match1 = html.match(patterns[0]);
  if (match1?.[3]) return decodeHtmlEntities(match1[3].trim());

  const match2 = html.match(patterns[1]);
  if (match2?.[2]) return decodeHtmlEntities(match2[2].trim());

  return null;
}

export function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const seg = parsed.pathname.split("/").filter(Boolean)[0];
      return seg && /^[a-zA-Z0-9_-]{11}$/.test(seg) ? seg : null;
    }

    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = parsed.searchParams.get("v");
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;

      const parts = parsed.pathname.split("/").filter(Boolean);
      if (
        (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") &&
        parts[1] &&
        /^[a-zA-Z0-9_-]{11}$/.test(parts[1])
      ) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function extractBilibiliBvid(url: string): string | null {
  const match = url.match(/\b(BV[0-9A-Za-z]{10})\b/);
  return match ? match[1] : null;
}

export function detectVideoPlatform(url: string): VideoPlatform {
  if (extractYouTubeId(url)) return "youtube";
  if (extractBilibiliBvid(url) || /bilibili\.com|b23\.tv/i.test(url)) {
    return "bilibili";
  }
  return "other";
}

async function fetchHtml(url: string, acceptLanguage = "en-US,en;q=0.9") {
  const res = await fetch(url, {
    headers: {
      "User-Agent": BROWSER_UA,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": acceptLanguage,
    },
    redirect: "follow",
    signal: AbortSignal.timeout(6000),
    next: { revalidate: 86400 },
  });

  if (!res.ok) return null;
  return res.text();
}

async function resolveBilibiliVideo(
  url: string,
  tag?: string,
): Promise<ResolvedHolemoreVideo> {
  const bvid = extractBilibiliBvid(url);
  const canonicalUrl = bvid
    ? `https://www.bilibili.com/video/${bvid}/`
    : url;

  let title: string | null = null;
  let thumbnail: string | null = null;
  let channelName: string | null = null;
  let channelUrl: string | null = null;
  let channelAvatar: string | null = null;

  try {
    const html = await fetchHtml(canonicalUrl, "zh-CN,zh;q=0.9,en;q=0.8");
    if (html) {
      const ogTitle = extractMetaContent(html, "property", "og:title");
      if (ogTitle) {
        title = ogTitle.replace(/_哔哩哔哩_bilibili$/i, "").trim();
      }

      const ogImage = extractMetaContent(html, "property", "og:image");
      if (ogImage) {
        thumbnail = normalizeHttpsUrl(ogImage);
      }

      channelName = extractMetaContent(html, "name", "author");

      const ownerMatch = html.match(/"owner"\s*:\s*(\{[^{}]+\})/);
      if (ownerMatch?.[1]) {
        try {
          const owner = JSON.parse(ownerMatch[1]) as {
            mid?: number | string;
            name?: string;
            face?: string;
          };
          if (owner.name) channelName = owner.name;
          if (owner.mid) {
            channelUrl = `https://space.bilibili.com/${owner.mid}`;
          }
          if (owner.face) {
            channelAvatar = normalizeHttpsUrl(owner.face);
          }
        } catch {
          // Ignore malformed JSON snippet and keep OG metadata
        }
      }
    }
  } catch {
    // Graceful fallback if Bilibili is unreachable
  }

  return {
    id: bvid ?? url,
    url: canonicalUrl,
    platform: "bilibili",
    title: title ?? (bvid ? `Bilibili · ${bvid}` : canonicalUrl),
    thumbnail,
    channelName,
    channelUrl,
    channelAvatar,
    tag,
  };
}

async function fetchYouTubeChannelAvatar(
  channelUrl: string,
): Promise<string | null> {
  try {
    const html = await fetchHtml(channelUrl);
    if (!html) return null;
    const ogImage = extractMetaContent(html, "property", "og:image");
    return normalizeHttpsUrl(ogImage);
  } catch {
    return null;
  }
}

async function resolveYouTubeVideo(
  url: string,
  tag?: string,
): Promise<ResolvedHolemoreVideo> {
  const ytId = extractYouTubeId(url);
  const canonicalUrl = ytId
    ? `https://www.youtube.com/watch?v=${ytId}`
    : url;

  let title: string | null = null;
  let thumbnail: string | null = ytId
    ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`
    : null;
  let channelName: string | null = null;
  let channelUrl: string | null = null;
  let channelAvatar: string | null = null;

  try {
    const oembedRes = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`,
      {
        headers: { "User-Agent": BROWSER_UA, Accept: "application/json" },
        signal: AbortSignal.timeout(5000),
        next: { revalidate: 86400 },
      },
    );

    if (oembedRes.ok) {
      const data = (await oembedRes.json()) as {
        title?: string;
        author_name?: string;
        author_url?: string;
        thumbnail_url?: string;
      };
      if (data.title) title = data.title;
      if (data.author_name) channelName = data.author_name;
      if (data.author_url) channelUrl = data.author_url;
      if (data.thumbnail_url) {
        thumbnail = normalizeHttpsUrl(data.thumbnail_url);
      }
    }
  } catch {
    // Fallback to HTML OG tags below
  }

  if (channelUrl) {
    channelAvatar = await fetchYouTubeChannelAvatar(channelUrl);
  }

  if (!title || !channelAvatar) {
    try {
      const watchHtml = await fetchHtml(canonicalUrl);
      if (watchHtml) {
        if (!title) {
          title = extractMetaContent(watchHtml, "property", "og:title");
        }
        if (!thumbnail) {
          thumbnail = normalizeHttpsUrl(
            extractMetaContent(watchHtml, "property", "og:image"),
          );
        }
        if (!channelAvatar) {
          const avatarMatch = watchHtml.match(
            /"videoOwnerRenderer"\s*:\s*\{[\s\S]*?"thumbnails"\s*:\s*\[\s*\{\s*"url"\s*:\s*"([^"]+)"/,
          );
          if (avatarMatch?.[1]) {
            channelAvatar = normalizeHttpsUrl(
              avatarMatch[1].replace(/\\u0026/g, "&"),
            );
          }
        }
      }
    } catch {
      // Keep whatever metadata was resolved
    }
  }

  return {
    id: ytId ?? url,
    url: canonicalUrl,
    platform: "youtube",
    title: title ?? (ytId ? `YouTube · ${ytId}` : canonicalUrl),
    thumbnail,
    channelName,
    channelUrl,
    channelAvatar,
    tag,
  };
}

async function resolveGenericVideo(
  url: string,
  tag?: string,
): Promise<ResolvedHolemoreVideo> {
  let title: string | null = null;
  let thumbnail: string | null = null;
  let channelName: string | null = null;

  try {
    const html = await fetchHtml(url);
    if (html) {
      title = extractMetaContent(html, "property", "og:title");
      thumbnail = normalizeHttpsUrl(
        extractMetaContent(html, "property", "og:image"),
      );
      channelName =
        extractMetaContent(html, "name", "author") ??
        extractMetaContent(html, "property", "og:site_name");
    }
  } catch {
    // Fallback to raw URL
  }

  return {
    id: url,
    url,
    platform: "other",
    title: title ?? url,
    thumbnail,
    channelName,
    channelUrl: null,
    channelAvatar: null,
    tag,
  };
}

export async function resolveHolemoreVideos(
  entries: readonly HolemoreVideoInput[] = HOLEMORE_VIDEOS,
): Promise<ResolvedHolemoreVideo[]> {
  return Promise.all(
    entries.map((entry) => {
      const url = typeof entry === "string" ? entry : entry.url;
      const tag = typeof entry === "string" ? undefined : entry.tag;
      const platform = detectVideoPlatform(url);

      if (platform === "bilibili") return resolveBilibiliVideo(url, tag);
      if (platform === "youtube") return resolveYouTubeVideo(url, tag);
      return resolveGenericVideo(url, tag);
    }),
  );
}
