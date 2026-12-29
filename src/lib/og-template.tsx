import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getOgFonts } from "@/lib/og-fonts";

export const OG_SIZE = {
  width: 1200,
  height: 630,
};

export interface OgTemplateOptions {
  title: string | { lead: string; accent: string };
  description: string;
  footer: string;
  /** Optional subpage label shown quietly at top-left next to KAL'SITE (e.g. "TOOLS"). */
  section?: string;
  art?: {
    /** Filename relative to `/public`, e.g. "kaltsit-esperanta-e2.webp" */
    publicFile: string;
    /** Rendered CSS width/height in px inside the 1200x630 canvas */
    width: number;
    height: number;
    right: number;
    top: number;
    fit?: "contain" | "cover";
  };
}

const cachedArtDataUris = new Map<string, Promise<string | null>>();

function loadPublicArtDataUri(publicFile: string): Promise<string | null> {
  const existing = cachedArtDataUris.get(publicFile);
  if (existing) return existing;

  const task = (async () => {
    try {
      const filePath = join(process.cwd(), "public", publicFile);
      const pngBuffer = await sharp(filePath)
        .resize({ width: 1200, height: 1200, fit: "inside" })
        .png({ compressionLevel: 6 })
        .toBuffer();
      return `data:image/png;base64,${pngBuffer.toString("base64")}`;
    } catch {
      return null;
    }
  })();

  cachedArtDataUris.set(publicFile, task);
  return task;
}

export async function renderOgTemplate(
  options: OgTemplateOptions,
): Promise<ImageResponse> {
  const [artSrc, fonts] = await Promise.all([
    options.art ? loadPublicArtDataUri(options.art.publicFile) : null,
    getOgFonts(),
  ]);

  const isSplitTitle = typeof options.title !== "string";

  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          width: "1200px",
          height: "630px",
          display: "flex",
          alignItems: "center",
          backgroundColor: "#141920",
          color: "#eaf0f6",
          padding: "0 76px",
          fontFamily: '"JetBrains Mono", monospace',
          overflow: "hidden",
          backgroundImage:
            "linear-gradient(to right, rgba(46, 58, 74, 0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(46, 58, 74, 0.35) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      >
        {/* Ambient emerald glow behind right artwork */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "1200px",
            height: "630px",
            display: "flex",
            backgroundImage:
              "radial-gradient(circle at 74% 48%, rgba(52, 211, 153, 0.22), transparent 56%)",
          }}
        />

        {/* Right-side artwork */}
        {artSrc && options.art && (
          <img
            src={artSrc}
            alt=""
            width={options.art.width}
            height={options.art.height}
            style={{
              position: "absolute",
              right: `${options.art.right}px`,
              top: `${options.art.top}px`,
              width: `${options.art.width}px`,
              height: `${options.art.height}px`,
              objectFit: options.art.fit ?? "contain",
            }}
          />
        )}

        {/* Left-to-right fade scrim */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "1200px",
            height: "630px",
            display: "flex",
            backgroundImage:
              "linear-gradient(90deg, #141920 0%, #141920 34%, rgba(20, 25, 32, 0.9) 48%, rgba(20, 25, 32, 0.32) 68%, rgba(20, 25, 32, 0.05) 100%)",
          }}
        />

        {/* Subtle bottom vignette */}
        <div
          style={{
            position: "absolute",
            left: 0,
            bottom: 0,
            width: "1200px",
            height: "150px",
            display: "flex",
            backgroundImage:
              "linear-gradient(0deg, rgba(20, 25, 32, 0.85) 0%, transparent 100%)",
          }}
        />

        {/* Green corner registration marks (all 4 corners) */}
        <div
          style={{
            position: "absolute",
            top: "24px",
            left: "24px",
            width: "18px",
            height: "18px",
            borderTop: "2px solid #34d399",
            borderLeft: "2px solid #34d399",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "24px",
            right: "24px",
            width: "18px",
            height: "18px",
            borderTop: "2px solid #34d399",
            borderRight: "2px solid #34d399",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: "24px",
            left: "24px",
            width: "18px",
            height: "18px",
            borderBottom: "2px solid #34d399",
            borderLeft: "2px solid #34d399",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: "24px",
            right: "24px",
            width: "18px",
            height: "18px",
            borderBottom: "2px solid #34d399",
            borderRight: "2px solid #34d399",
            display: "flex",
          }}
        />

        {/* Optional quiet top-left breadcrumb for subpages */}
        {options.section && (
          <div
            style={{
              position: "absolute",
              top: "52px",
              left: "76px",
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: "19px",
              letterSpacing: "0.14em",
              color: "#93a3b8",
            }}
          >
            <div style={{ display: "flex", fontWeight: 700, color: "#eaf0f6" }}>
              <span>KAL&apos;</span>
              <span style={{ color: "#34d399" }}>SITE</span>
            </div>
            <span>·</span>
            <span>{options.section}</span>
          </div>
        )}

        {/* Foreground hero block */}
        <div
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "580px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "90px",
              fontWeight: 700,
              lineHeight: 0.95,
              letterSpacing: "0.04em",
            }}
          >
            {isSplitTitle ? (
              <>
                <span style={{ color: "#f1f5f9" }}>
                  {(options.title as { lead: string; accent: string }).lead}
                </span>
                <span style={{ color: "#34d399" }}>
                  {(options.title as { lead: string; accent: string }).accent}
                </span>
              </>
            ) : (
              <span style={{ color: "#f1f5f9" }}>
                {options.title as string}
              </span>
            )}
          </div>

          <div
            style={{
              fontSize: "24px",
              fontWeight: 400,
              lineHeight: 1.5,
              color: "#cbd5e1",
            }}
          >
            {options.description}
          </div>

          <div
            style={{
              marginTop: "6px",
              fontSize: "18px",
              fontWeight: 700,
              letterSpacing: "0.08em",
              color: "#34d399",
            }}
          >
            {options.footer}
          </div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: fonts.length > 0 ? fonts : undefined,
    },
  );
}
