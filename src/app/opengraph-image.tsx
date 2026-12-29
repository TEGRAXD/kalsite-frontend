import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "KAL'SITE — Arknights Mini-games, Operators & Tools";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const iconBuffer = await readFile(
    join(process.cwd(), "public", "kaltsit-e1.png"),
  );
  const iconDataUrl = `data:image/png;base64,${iconBuffer.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#141920",
          color: "#eaf0f6",
          padding: "56px 64px",
          fontFamily: "monospace",
          position: "relative",
          backgroundImage:
            "linear-gradient(to right, rgba(46, 58, 74, 0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(46, 58, 74, 0.4) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid #2e3a4a",
            paddingBottom: "24px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "60px",
                height: "60px",
                border: "2px solid #34d399",
                backgroundColor: "#1b222c",
                display: "flex",
                overflow: "hidden",
              }}
            >
              <img
                src={iconDataUrl}
                alt="Kal'site"
                width={60}
                height={60}
                style={{ objectFit: "cover" }}
              />
            </div>
            <div style={{ display: "flex", fontSize: "34px", fontWeight: 700, letterSpacing: "0.1em" }}>
              <span>KAL&apos;</span>
              <span style={{ color: "#34d399" }}>SITE</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              padding: "8px 16px",
              border: "1px solid #34d399",
              backgroundColor: "rgba(52, 211, 153, 0.12)",
              color: "#34d399",
              fontSize: "18px",
              fontWeight: 700,
              letterSpacing: "0.14em",
            }}
          >
            ARKNIGHTS HUB
          </div>
        </div>

        {/* Center headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            maxWidth: "960px",
          }}
        >
          <div
            style={{
              fontSize: "58px",
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: "-0.02em",
              color: "#eaf0f6",
            }}
          >
            Arknights Games, Operators &amp; Tools
          </div>
          <div
            style={{
              fontSize: "24px",
              lineHeight: 1.45,
              color: "#93a3b8",
            }}
          >
            Guess Who Am I, Zoom Out, Who&apos;s That Operator, Operator Index,
            and Holemore (Weedy single push Highmore).
          </div>
        </div>

        {/* Bottom feature row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #2e3a4a",
            paddingTop: "24px",
          }}
        >
          <div style={{ display: "flex", gap: "14px" }}>
            {["GUESS WHO AM I", "ZOOM OUT", "SILHOUETTE", "HOLEMORE"].map(
              (label) => (
                <div
                  key={label}
                  style={{
                    display: "flex",
                    padding: "8px 14px",
                    border: "1px solid #2e3a4a",
                    backgroundColor: "#1b222c",
                    color: "#d5e0ec",
                    fontSize: "16px",
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                  }}
                >
                  {label}
                </div>
              ),
            )}
          </div>

          <div
            style={{
              display: "flex",
              fontSize: "20px",
              fontWeight: 700,
              color: "#34d399",
              letterSpacing: "0.06em",
            }}
          >
            kalsite.me
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
