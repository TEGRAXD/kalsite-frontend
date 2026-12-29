"use client";

import { useState } from "react";
import { Eye, EyeOff, Maximize2, Minimize2 } from "lucide-react";
import {
  describeTileOffset,
  formatOrdinal,
  type MarkerPoint,
} from "./calculator";

interface TileOverlaySpec {
  id: "E10" | "D10" | "C10" | "B9" | "B10";
  code: string;
  role: string;
  shortRole: string;
  points: string;
  codePos: [number, number];
  rolePos?: [number, number];
  color: string;
  facing?: {
    cx: number;
    cy: number;
    rotateDeg: number;
    directionLabel: string;
  };
}

/**
 * Perspective-calibrated quadrilaterals on the 1280×720
 * `public/map_curse_of_cognition.webp` stage image.
 */
const TILE_OVERLAYS: readonly TileOverlaySpec[] = [
  {
    id: "E10",
    code: "E10",
    role: "Hole (Pitfall Target)",
    shortRole: "Hole",
    points: "912,248 998,248 1012,321 922,321",
    codePos: [920, 265],
    rolePos: [962, 294],
    color: "#f43f5e",
  },
  {
    id: "D10",
    code: "D10",
    role: "Push Tile (Target Midline)",
    shortRole: "Push Tile",
    points: "924,326 1017,326 1035,405 937,405",
    codePos: [932, 343],
    color: "#22d3ee",
  },
  {
    id: "C10",
    code: "C10",
    role: "Approach Tile",
    shortRole: "Approach",
    points: "937,408 1036,408 1052,495 948,495",
    codePos: [944, 425],
    color: "#f59e0b",
  },
  {
    id: "B9",
    code: "B9",
    role: "Weedy (Facing Left)",
    // shortRole: "Weedy ←",
    shortRole: "Weedy",
    points: "850,500 953,500 962,596 853,596",
    codePos: [858, 518],
    rolePos: [906, 585],
    color: "#a78bfa",
    facing: {
      cx: 906,
      cy: 548,
      rotateDeg: 180,
      directionLabel: "Left",
    },
  },
  {
    id: "B10",
    code: "B10",
    role: "Water Cannon (Facing Up)",
    // shortRole: "Cannon ↑",
    shortRole: "Cannon",
    points: "955,500 1055,500 1072,596 964,596",
    codePos: [963, 518],
    rolePos: [1015, 585],
    color: "#34d399",
    facing: {
      cx: 1012,
      cy: 548,
      rotateDeg: -90,
      directionLabel: "Up",
    },
  },
];

/** Converts a tile offset below the middle of D10 into 1280×720 map pixel coordinates. */
function offsetToMapCoords(offsetTiles: number): [number, number] {
  const clamped = Math.max(-0.4, Math.min(1.45, offsetTiles));
  return [978 + clamped * 15, 366 + clamped * 85];
}

interface StageMapProps {
  markers: MarkerPoint[];
  highlightedAtk: number | null;
  onHighlightAtk: (atk: number | null) => void;
  isBlockFallback: boolean;
}

export function StageMap({
  markers,
  highlightedAtk,
  onHighlightAtk,
  isBlockFallback,
}: StageMapProps) {
  const [viewMode, setViewMode] = useState<"zone" | "full">("zone");
  const [showOverlays, setShowOverlays] = useState(true);
  const [hoveredTile, setHoveredTile] = useState<TileOverlaySpec["id"] | null>(
    null,
  );

  const viewBox = viewMode === "zone" ? "640 200 540 440" : "0 0 1280 720";
  const markerCoords = markers.map((m) => ({
    ...m,
    coords: offsetToMapCoords(m.offsetTiles),
  }));

  const activeMarker =
    highlightedAtk !== null
      ? markers.find((m) => m.atk === highlightedAtk) ?? null
      : null;

  const activeTile =
    hoveredTile !== null
      ? TILE_OVERLAYS.find((t) => t.id === hoveredTile) ?? null
      : null;

  return (
    <section className="border border-[var(--border)] bg-[var(--card)] flex flex-col">
      {/* Map toolbar */}
      <div className="px-4 py-2.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 bg-[var(--muted)]/50">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--foreground)]">
            CURSE OF COGNITION
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <div
            role="group"
            aria-label="Map zoom view"
            className="inline-flex border border-[var(--border)] bg-[var(--background)]"
          >
            <button
              type="button"
              onClick={() => setViewMode("zone")}
              aria-pressed={viewMode === "zone"}
              className={`h-7 px-2.5 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider transition-colors ${viewMode === "zone"
                ? "bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                }`}
            >
              <Minimize2 className="h-3 w-3" />
              Push Zone
            </button>
            <button
              type="button"
              onClick={() => setViewMode("full")}
              aria-pressed={viewMode === "full"}
              className={`h-7 px-2.5 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider border-l border-[var(--border)] transition-colors ${viewMode === "full"
                ? "bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                }`}
            >
              <Maximize2 className="h-3 w-3" />
              Full Stage
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowOverlays((prev) => !prev)}
            aria-pressed={showOverlays}
            title={showOverlays ? "Hide tile overlays" : "Show tile overlays"}
            className={`h-7 px-2.5 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider border transition-colors ${showOverlays
              ? "border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:border-[var(--primary)]"
              : "border-[var(--border)] bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
          >
            {showOverlays ? (
              <Eye className="h-3 w-3 text-[var(--primary)]" />
            ) : (
              <EyeOff className="h-3 w-3" />
            )}
            <span className="hidden sm:inline">Overlays</span>
          </button>
        </div>
      </div>

      {/* SVG Map Stage */}
      <div className="relative bg-[#0b1016] overflow-hidden">
        <svg
          viewBox={viewBox}
          style={{
            aspectRatio: viewMode === "zone" ? "540 / 440" : "1280 / 720",
          }}
          role="img"
          aria-label="Curse of Cognition map showing Hole E10, push tile D10, C10 below it, Weedy on B9 facing left, Water Cannon on B10 facing up, and Highmore auto-attack positions"
          className="block w-full h-auto select-none"
        >
          {/* Full 1280x720 stage map */}
          <image
            href="/map_curse_of_cognition.webp"
            x={0}
            y={0}
            width={1280}
            height={720}
            preserveAspectRatio="xMidYMid slice"
          />

          {/* Subtle viewport frame when viewing Full Stage */}
          {viewMode === "full" && showOverlays && (
            <rect
              x={640}
              y={200}
              width={540}
              height={440}
              fill="none"
              stroke="rgba(52, 211, 153, 0.5)"
              strokeWidth={2}
              strokeDasharray="8 6"
              pointerEvents="none"
            />
          )}

          {/* Perspective Tile Polygons */}
          {showOverlays && (
            <g>
              {TILE_OVERLAYS.map((tile) => {
                const isHovered = hoveredTile === tile.id;
                const isDimmed = hoveredTile !== null && !isHovered;

                return (
                  <g
                    key={tile.id}
                    onMouseEnter={() => setHoveredTile(tile.id)}
                    onMouseLeave={() => setHoveredTile(null)}
                    style={{ cursor: "pointer" }}
                  >
                    <polygon
                      points={tile.points}
                      fill={tile.color}
                      fillOpacity={isHovered ? 0.42 : isDimmed ? 0.14 : 0.28}
                      stroke={tile.color}
                      strokeOpacity={isDimmed ? 0.45 : 1}
                      strokeWidth={isHovered ? 4 : 2.75}
                      strokeLinejoin="miter"
                    />

                    {/* Subtle midline reference inside D10 push tile */}
                    {tile.id === "D10" && (
                      <line
                        x1={931}
                        y1={366}
                        x2={1026}
                        y2={366}
                        stroke="#22d3ee"
                        strokeOpacity={isDimmed ? 0.35 : 0.8}
                        strokeWidth={1.75}
                        strokeDasharray="5 4"
                        pointerEvents="none"
                      />
                    )}

                    {/* Tile coordinate code */}
                    <text
                      x={tile.codePos[0]}
                      y={tile.codePos[1]}
                      fill="#ffffff"
                      stroke="#090d12"
                      strokeWidth={3.5}
                      paintOrder="stroke"
                      fontSize={viewMode === "zone" ? 14 : 18}
                      fontWeight={700}
                      fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
                      opacity={isDimmed ? 0.55 : 1}
                      pointerEvents="none"
                    >
                      {tile.code}
                    </text>

                    {/* Role label on Hole / Weedy / Cannon */}
                    {tile.rolePos && (
                      <text
                        x={tile.rolePos[0]}
                        y={tile.rolePos[1]}
                        textAnchor="middle"
                        fill="#ffffff"
                        stroke="#090d12"
                        strokeWidth={3.5}
                        paintOrder="stroke"
                        fontSize={viewMode === "zone" ? 15 : 19}
                        fontWeight={700}
                        fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
                        opacity={isDimmed ? 0.55 : 1}
                        pointerEvents="none"
                      >
                        {tile.id === "E10"
                          ? "Hole"
                          : tile.id === "B9"
                            ? "Weedy"
                            : "Cannon"}
                      </text>
                    )}

                    {/* Facing direction badge for Weedy (B9) and Water Cannon (B10) */}
                    {tile.facing && (
                      <g
                        transform={`translate(${tile.facing.cx} ${tile.facing.cy})`}
                        opacity={isDimmed ? 0.5 : 1}
                        pointerEvents="none"
                      >
                        <rect
                          x={-16}
                          y={-16}
                          width={32}
                          height={32}
                          fill="#0d131a"
                          fillOpacity={0.92}
                          stroke={tile.color}
                          strokeWidth={2.5}
                        />
                        <path
                          transform={`rotate(${tile.facing.rotateDeg})`}
                          d="M-7 0H7M1-6L7 0L1 6"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth={3}
                          strokeLinecap="square"
                          strokeLinejoin="miter"
                        />
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* Highmore Position Track & Numbered Auto-Atk Markers */}
          {showOverlays && markerCoords.length > 0 && (
            <g>
              {markerCoords.length > 1 && (
                <path
                  d={`M${markerCoords[0]!.coords[0]} ${markerCoords[0]!.coords[1]} L${markerCoords[markerCoords.length - 1]!.coords[0]} ${markerCoords[markerCoords.length - 1]!.coords[1]}`}
                  stroke="#ffffff"
                  strokeOpacity={0.9}
                  strokeWidth={2.5}
                  strokeDasharray="3 6"
                  strokeLinecap="square"
                  fill="none"
                  pointerEvents="none"
                />
              )}

              {markerCoords.map((m) => {
                const [x, y] = m.coords;
                const calloutX = x + (m.atk % 2 === 1 ? -38 : 38);
                const isSelected = highlightedAtk === m.atk;

                const badgeFill = m.isActivation
                  ? "#34d399"
                  : m.isPushback
                    ? "#fbbf24"
                    : "#f8fafc";
                const badgeStroke = isSelected
                  ? "#ffffff"
                  : "#0b1117";

                return (
                  <g
                    key={m.atk}
                    onMouseEnter={() => onHighlightAtk(m.atk)}
                    onMouseLeave={() => onHighlightAtk(null)}
                    style={{ cursor: "pointer" }}
                  >
                    <line
                      x1={x}
                      y1={y}
                      x2={calloutX}
                      y2={y}
                      stroke={m.isActivation ? "#34d399" : "#ffffff"}
                      strokeWidth={isSelected ? 3 : 2}
                    />
                    <circle
                      cx={x}
                      cy={y}
                      r={isSelected ? 6 : 4.5}
                      fill={badgeFill}
                      stroke="#0b1117"
                      strokeWidth={2}
                    />
                    <rect
                      x={calloutX - 12}
                      y={y - 12}
                      width={24}
                      height={24}
                      fill={badgeFill}
                      stroke={badgeStroke}
                      strokeWidth={isSelected ? 3 : 2.25}
                    />
                    <text
                      x={calloutX}
                      y={y + 5}
                      textAnchor="middle"
                      fill="#090f14"
                      fontSize={14}
                      fontWeight={700}
                      fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
                    >
                      {m.atk}
                    </text>
                  </g>
                );
              })}
            </g>
          )}
        </svg>

        {/* Live map inspector strip overlaid cleanly at bottom-left when hovering a tile or marker */}
        {(activeMarker || activeTile) && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 sm:right-auto max-w-full bg-[#0d131a]/92 border border-[var(--border)] px-3 py-1.5 text-[11px] text-[#eaf0f6] tabular-nums">
            {activeMarker ? (
              <span>
                <strong className="text-[#34d399]">
                  {formatOrdinal(activeMarker.atk).toUpperCase()} AUTO ATK
                </strong>
                {activeMarker.isActivation && " (ACTIVATE SKILL)"}
                {activeMarker.isPushback && " (PUSHBACK ON D10)"}
                {" · "}
                {describeTileOffset(activeMarker.offsetTiles)} of D10
              </span>
            ) : activeTile ? (
              <span>
                <strong style={{ color: activeTile.color }}>
                  {activeTile.code}
                </strong>
                {" · "}
                {activeTile.role}
              </span>
            ) : null}
          </div>
        )}
      </div>

      {/* Interactive Tile Legend & Marker Key */}
      <div className="border-t border-[var(--border)] bg-[var(--background)]/60 px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {TILE_OVERLAYS.map((tile) => {
            const active = hoveredTile === tile.id;
            return (
              <button
                key={tile.id}
                type="button"
                onMouseEnter={() => setHoveredTile(tile.id)}
                onMouseLeave={() => setHoveredTile(null)}
                onFocus={() => setHoveredTile(tile.id)}
                onBlur={() => setHoveredTile(null)}
                className={`inline-flex items-center gap-1.5 px-2 py-1 text-[11px] border transition-colors ${active
                  ? "border-[var(--primary)] bg-[var(--card)] text-[var(--foreground)]"
                  : "border-[var(--border)] bg-[var(--card)]/70 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  }`}
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 border"
                  style={{
                    backgroundColor: `${tile.color}55`,
                    borderColor: tile.color,
                  }}
                />
                <span className="font-bold text-[var(--foreground)]">
                  {tile.code}
                </span>
                <span>{tile.shortRole}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]/70 text-[11px] text-[var(--muted-foreground)]">
          {isBlockFallback ? (
            <span>
              Track hidden in block mode — hold Highmore on D10 with a ground
              blocker until skill is ready.
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 bg-[#f8fafc] border border-[#0b1117]"
                />
                Highmore position at each auto atk
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 bg-[#34d399] border border-[#0b1117]"
                />
                Activate skill
              </span>
              {markers.some((m) => m.isPushback) && (
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="inline-block h-2.5 w-2.5 bg-[#fbbf24] border border-[#0b1117]"
                  />
                  Pushback blockshift on D10
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
