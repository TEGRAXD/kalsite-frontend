import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "HOLEMORE — Weedy single push Highmore";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function HolemoreOpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          justifyContent: "space-between",
          backgroundColor: "#141920",
          color: "#eaf0f6",
          padding: "56px 64px",
          fontFamily: "monospace",
          backgroundImage:
            "linear-gradient(to right, rgba(46, 58, 74, 0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(46, 58, 74, 0.4) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      >
        {/* Left copy */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "640px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                display: "flex",
                padding: "6px 14px",
                border: "1px solid #34d399",
                backgroundColor: "rgba(52, 211, 153, 0.14)",
                color: "#34d399",
                fontSize: "16px",
                fontWeight: 700,
                letterSpacing: "0.14em",
              }}
            >
              IS3 · CURSE OF COGNITION
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div
              style={{
                fontSize: "68px",
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: "-0.02em",
                color: "#eaf0f6",
              }}
            >
              HOLEMORE
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 700,
                color: "#34d399",
              }}
            >
              Weedy single push Highmore
            </div>
            <div
              style={{
                fontSize: "21px",
                lineHeight: 1.45,
                color: "#93a3b8",
              }}
            >
              Deploy timing calculator, Mod X SP checks, relic modifiers, and
              E10 stage map.
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: "18px",
              color: "#93a3b8",
            }}
          >
            <span style={{ color: "#eaf0f6", fontWeight: 700 }}>KAL&apos;SITE</span>
            <span>·</span>
            <span style={{ color: "#34d399", fontWeight: 700 }}>
              kalsite.me/tools/holemore
            </span>
          </div>
        </div>

        {/* Right tile schematic (E10 / D10 / C10 / B9 Weedy / B10 Cannon) */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            width: "360px",
            border: "1px solid #2e3a4a",
            backgroundColor: "#1b222c",
            padding: "28px",
            gap: "12px",
          }}
        >
          {/* E10 Hole */}
          <div style={{ display: "flex", gap: "12px" }}>
            <div style={{ width: "120px", height: "86px", display: "flex" }} />
            <div
              style={{
                width: "120px",
                height: "86px",
                border: "2px solid #f43f5e",
                backgroundColor: "rgba(244, 63, 94, 0.2)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <span style={{ fontSize: "15px", color: "#fda4af", fontWeight: 700 }}>E10</span>
              <span style={{ fontSize: "20px", color: "#ffffff", fontWeight: 700 }}>HOLE</span>
            </div>
          </div>

          {/* D10 Push */}
          <div style={{ display: "flex", gap: "12px" }}>
            <div style={{ width: "120px", height: "86px", display: "flex" }} />
            <div
              style={{
                width: "120px",
                height: "86px",
                border: "2px solid #22d3ee",
                backgroundColor: "rgba(34, 211, 238, 0.18)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <span style={{ fontSize: "15px", color: "#67e8f9", fontWeight: 700 }}>D10</span>
              <span style={{ fontSize: "18px", color: "#ffffff", fontWeight: 700 }}>PUSH</span>
            </div>
          </div>

          {/* C10 Approach */}
          <div style={{ display: "flex", gap: "12px" }}>
            <div style={{ width: "120px", height: "86px", display: "flex" }} />
            <div
              style={{
                width: "120px",
                height: "86px",
                border: "2px solid #f59e0b",
                backgroundColor: "rgba(245, 158, 11, 0.16)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <span style={{ fontSize: "15px", color: "#fcd34d", fontWeight: 700 }}>C10</span>
              <span style={{ fontSize: "16px", color: "#ffffff", fontWeight: 700 }}>APPROACH</span>
            </div>
          </div>

          {/* B9 Weedy + B10 Cannon */}
          <div style={{ display: "flex", gap: "12px" }}>
            <div
              style={{
                width: "120px",
                height: "86px",
                border: "2px solid #a78bfa",
                backgroundColor: "rgba(167, 139, 250, 0.18)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <span style={{ fontSize: "15px", color: "#ddd6fe", fontWeight: 700 }}>B9</span>
              <span style={{ fontSize: "17px", color: "#ffffff", fontWeight: 700 }}>WEEDY ←</span>
            </div>
            <div
              style={{
                width: "120px",
                height: "86px",
                border: "2px solid #34d399",
                backgroundColor: "rgba(52, 211, 153, 0.2)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <span style={{ fontSize: "15px", color: "#a7f3d0", fontWeight: 700 }}>B10</span>
              <span style={{ fontSize: "17px", color: "#ffffff", fontWeight: 700 }}>CANNON ↑</span>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
