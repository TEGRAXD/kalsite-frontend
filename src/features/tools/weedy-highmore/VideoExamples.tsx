"use client";

import { useState } from "react";
import { ExternalLink, Play, User, Video } from "lucide-react";
import type { ResolvedHolemoreVideo, VideoPlatform } from "./videos";

interface VideoExamplesProps {
  videos: readonly ResolvedHolemoreVideo[];
}

function getPlatformMeta(platform: VideoPlatform): {
  label: string;
  badgeClass: string;
} {
  switch (platform) {
    case "youtube":
      return {
        label: "YOUTUBE",
        badgeClass: "border-red-500/50 bg-[#141920]/90 text-red-400",
      };
    case "bilibili":
      return {
        label: "BILIBILI",
        badgeClass: "border-sky-400/50 bg-[#141920]/90 text-sky-300",
      };
    default:
      return {
        label: "VIDEO",
        badgeClass:
          "border-[var(--border)] bg-[#141920]/90 text-[var(--foreground)]",
      };
  }
}

function VideoCard({ video }: { video: ResolvedHolemoreVideo }) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const meta = getPlatformMeta(video.platform);
  const showThumb = Boolean(video.thumbnail) && !thumbFailed;
  const showAvatar = Boolean(video.channelAvatar) && !avatarFailed;

  return (
    <article className="border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] transition-colors flex flex-col overflow-hidden">
      <a
        href={video.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group block focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
      >
        <div className="relative aspect-video bg-[var(--background)] border-b border-[var(--border)] overflow-hidden">
          {showThumb ? (
            <img
              src={video.thumbnail!}
              alt={video.title}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setThumbFailed(true)}
              className="w-full h-full object-cover block group-hover:scale-[1.03] transition-transform duration-200"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[var(--muted)]/40 text-[var(--muted-foreground)]">
              <Play className="h-6 w-6 text-[var(--primary)]/80" />
              <span className="text-[10px] font-bold uppercase tracking-[0.16em]">
                {meta.label}
              </span>
            </div>
          )}

          <span
            className={`absolute top-2 left-2 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] border ${meta.badgeClass}`}
          >
            {meta.label}
          </span>

          {video.tag && (
            <span className="absolute top-2 right-2 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider border border-[var(--border)] bg-[#141920]/85 text-zinc-200">
              {video.tag}
            </span>
          )}

          <span
            aria-hidden="true"
            className="absolute bottom-2 right-2 h-7 w-7 border border-[var(--border)] bg-[#141920]/85 text-white flex items-center justify-center group-hover:border-[var(--primary)] group-hover:bg-[var(--primary)] group-hover:text-[var(--primary-foreground)] transition-colors"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
          </span>
        </div>

        <div className="px-3 pt-3 pb-2">
          <p className="text-xs font-semibold text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors leading-snug line-clamp-2">
            {video.title}
          </p>
        </div>
      </a>

      <div className="mt-auto px-3 pb-3 pt-1 flex items-center justify-between gap-2 text-[11px] text-[var(--muted-foreground)]">
        <a
          href={video.channelUrl ?? video.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 min-w-0 hover:text-[var(--primary)] transition-colors"
        >
          <span className="h-5 w-5 shrink-0 border border-[var(--border)] bg-[var(--background)] overflow-hidden flex items-center justify-center">
            {showAvatar ? (
              <img
                src={video.channelAvatar!}
                alt={video.channelName ?? meta.label}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover block"
              />
            ) : (
              <User className="h-3 w-3 text-[var(--muted-foreground)]" />
            )}
          </span>
          <span className="truncate font-medium">
            {video.channelName ?? meta.label}
          </span>
        </a>

        <a
          href={video.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${video.title}`}
          className="shrink-0 hover:text-[var(--primary)] transition-colors"
        >
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </article>
  );
}

export function VideoExamples({ videos }: VideoExamplesProps) {
  if (videos.length === 0) return null;

  return (
    <section
      aria-label="Video examples"
      className="border border-[var(--border)] bg-[var(--card)]"
    >
      <div className="px-4 py-2.5 border-b border-[var(--border)] bg-[var(--muted)]/50 flex items-center justify-between gap-2">
        <h2 className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[var(--foreground)]">
          <Video className="h-3.5 w-3.5 text-[var(--primary)]" />
          Video Examples
        </h2>
        <span className="text-[11px] text-[var(--muted-foreground)] tabular-nums">
          {videos.length} {videos.length === 1 ? "video" : "videos"}
        </span>
      </div>

      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {videos.map((video) => (
          <VideoCard key={video.id} video={video} />
        ))}
      </div>
    </section>
  );
}
