export interface OgFont {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 700;
  style: "normal";
}

let cachedFontsPromise: Promise<OgFont[]> | null = null;

async function fetchFontWeight(weight: 400 | 700): Promise<OgFont | null> {
  try {
    const cssRes = await fetch(
      `https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@${weight}&display=swap`,
      {
        // Older UA instructs Google Fonts to serve TTF (supported by Satori) instead of WOFF2
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; en-US) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1",
        },
        signal: AbortSignal.timeout(4000),
      },
    );
    if (!cssRes.ok) return null;
    const css = await cssRes.text();
    const match = css.match(/src:\s*url\(([^)]+)\)\s*format\(['"]?(?:truetype|opentype)['"]?\)/i) ??
      css.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.ttf)\)/i);
    if (!match?.[1]) return null;

    const fontRes = await fetch(match[1].replace(/['"]/g, ""), {
      signal: AbortSignal.timeout(4000),
    });
    if (!fontRes.ok) return null;

    return {
      name: "JetBrains Mono",
      data: await fontRes.arrayBuffer(),
      weight,
      style: "normal",
    };
  } catch {
    return null;
  }
}

export function getOgFonts(): Promise<OgFont[]> {
  if (!cachedFontsPromise) {
    cachedFontsPromise = Promise.all([
      fetchFontWeight(400),
      fetchFontWeight(700),
    ]).then((list) => list.filter((f): f is OgFont => f !== null));
  }
  return cachedFontsPromise;
}
