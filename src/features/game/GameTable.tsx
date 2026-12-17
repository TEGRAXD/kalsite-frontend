"use client";

import { useEffect, useRef, useState } from "react";
import {
  BellRing,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Heart,
  LayoutGrid,
  Lock,
  LogOut,
  MessageSquare,
  SkipForward,
  Skull,
  Volume2,
  VolumeX,
} from "lucide-react";
import { resolveAssetUrl } from "@/lib/constants";
import { playTurnChime } from "@/lib/sound";
import {
  formatOperatorName,
  type Operator,
  type PersonalizedGamePlayer,
  type PersonalizedGameState,
  type RoomMemberSummary,
} from "@/lib/types";
import {
  ClassBadge,
  OperatorPortraitBadge,
  RarityStars,
} from "@/components/OperatorCard";
import { Button } from "@/components/Button";
import { OperatorAutocomplete } from "./OperatorAutocomplete";
import { ClueChatPanel } from "./ClueChatPanel";

interface GameTableProps {
  roomName: string;
  roomMembers: RoomMemberSummary[];
  gameState: PersonalizedGameState;
  currentUserId: string;
  isHost: boolean;
  onGuess: (operatorId: string) => void;
  onPass: () => void;
  onForcePass: () => void;
  onLeave: () => void;
  onSendChat: (message: string) => void;
  onSendSpectatorChat: (message: string) => void;
  onAskQuestion: (question: string) => void;
  onAnswerQuestion: (
    questionId: string,
    answer: "yes" | "no" | "unsure",
  ) => void;
  onSendReaction: (
    reaction: "warm" | "cold" | "close" | "yes" | "no" | "thinking" | "applause",
  ) => void;
}

function OpponentCard({
  player,
  maxLives,
  isMasked,
  onToggleMask,
}: {
  player: PersonalizedGamePlayer;
  maxLives: number;
  isMasked: boolean;
  onToggleMask: () => void;
}) {
  const solved = Boolean(player.guessedAt);
  const eliminated = Boolean(player.eliminatedAt);
  const canToggle = Boolean(player.operator);

  return (
    <div
      className={`relative overflow-hidden border bg-[var(--card)] transition-all duration-300 ${player.isTurn
        ? "border-[var(--primary)] active-turn-card"
        : solved
          ? "border-emerald-500/45"
          : eliminated
            ? "border-rose-500/35 opacity-75"
            : "border-[var(--border)]"
        }`}
      style={{
        borderTopWidth: "3px",
        borderTopColor: player.isTurn ? "var(--primary)" : player.color,
      }}
    >
      {/* PLAYER HEADER */}
      <div className="px-4 py-2.5 border-b border-[var(--border)]/70 flex items-center justify-between gap-2 text-xs bg-[var(--background)]/40">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="font-bold truncate"
            style={{ color: player.color }}
          >
            {player.globalName || player.username}
          </span>
          {player.isTurn && (
            <span className="text-[10px] px-1.5 py-0.5 bg-[var(--primary)] text-[var(--primary-foreground)] font-bold uppercase tracking-wider shrink-0">
              TURN
            </span>
          )}
          {solved && (
            <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 uppercase tracking-wider shrink-0">
              <CheckCircle2 className="h-3 w-3" />
              SOLVED
            </span>
          )}
          {eliminated && (
            <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 border border-rose-500/40 bg-rose-500/10 text-rose-400 uppercase tracking-wider shrink-0">
              <Skull className="h-3 w-3" />
              OUT
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canToggle && (
            <button
              type="button"
              onClick={onToggleMask}
              title={isMasked ? "Click to reveal card" : "Click to hide card"}
              aria-label={
                isMasked
                  ? `Reveal ${player.globalName || player.username}'s card`
                  : `Hide ${player.globalName || player.username}'s card`
              }
              className="text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors"
            >
              {isMasked ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          <div
            className="flex items-center gap-0.5 text-rose-400"
            aria-label={`${player.livesRemaining} lives remaining`}
          >
            {Array.from({ length: maxLives }).map((_, i) => (
              <Heart
                key={i}
                className={`h-3.5 w-3.5 ${i < player.livesRemaining ? "fill-current" : "opacity-25"
                  }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* OPERATOR CONTENT (CLICK TO HIDE / REVEAL) */}
      {canToggle ? (
        <button
          type="button"
          onClick={onToggleMask}
          className="relative w-full text-left p-4 block hover:bg-[var(--background)]/30 transition-colors cursor-pointer"
          title={isMasked ? "Click to reveal card" : "Click to hide card"}
        >
          {isMasked ? (
            <div className="w-full py-3.5 border border-dashed border-[var(--border)] bg-[var(--background)]/60 flex flex-col items-center justify-center gap-1 text-xs">
              <div className="flex items-center gap-2 text-[var(--primary)]">
                <EyeOff className="h-4 w-4" />
                <span className="tracking-[0.2em] font-bold">HIDDEN</span>
              </div>
              <span className="text-[10px] text-[var(--muted-foreground)]">
                Click to reveal
              </span>
            </div>
          ) : (
            <>
              {player.operator!.factionLogoUrl && (
                <img
                  src={resolveAssetUrl(player.operator!.factionLogoUrl) ?? ""}
                  alt=""
                  aria-hidden="true"
                  className="absolute right-3 bottom-2 h-16 w-16 object-contain opacity-15 invert dark:invert-0 select-none pointer-events-none"
                />
              )}

              <div className="relative flex items-start gap-3.5 min-w-0">
                <OperatorPortraitBadge operator={player.operator!} size="lg" />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-bold leading-snug break-words">
                    {formatOperatorName(player.operator!)}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <RarityStars rarity={player.operator!.rarity} />
                    <ClassBadge operatorClass={player.operator!.operatorClass} />
                    <span className="text-[11px] text-[var(--muted-foreground)]">
                      {player.operator!.branch}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--muted-foreground)] break-words">
                    {player.operator!.cnName}
                    {player.operator!.faction
                      ? ` · ${player.operator!.faction}`
                      : ""}
                  </p>
                </div>
              </div>
            </>
          )}
        </button>
      ) : (
        <div className="relative p-4">
          <div className="w-full py-3 flex items-center justify-center gap-2 text-xs text-[var(--muted-foreground)]">
            <EyeOff className="h-4 w-4 text-[var(--primary)]" />
            <span className="tracking-[0.25em] font-bold text-[var(--primary)]">
              [ ??? ]
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export function GameTable({
  roomName,
  roomMembers,
  gameState,
  currentUserId,
  isHost,
  onGuess,
  onPass,
  onForcePass,
  onLeave,
  onSendChat,
  onSendSpectatorChat,
  onAskQuestion,
  onAnswerQuestion,
  onSendReaction,
}: GameTableProps) {
  const [selectedOperator, setSelectedOperator] = useState<Operator | null>(
    null,
  );
  const [guessResetCount, setGuessResetCount] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [mobileTab, setMobileTab] = useState<"table" | "chat">("table");
  const [hideAllCards, setHideAllCards] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("kalsite:streamer-hide-cards") === "1";
  });
  const [cardVisibilityOverrides, setCardVisibilityOverrides] = useState<
    Record<string, boolean>
  >({});
  const [showSpectatorsList, setShowSpectatorsList] = useState(false);
  const [soundMuted, setSoundMuted] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("kalsite:turn-sound-muted") === "1";
  });
  const soundMutedRef = useRef(soundMuted);
  soundMutedRef.current = soundMuted;
  const [turnGuardMs, setTurnGuardMs] = useState(0);
  const [seenFeedCount, setSeenFeedCount] = useState(
    gameState.feed.length + gameState.spectatorFeed.length,
  );
  const spectators = roomMembers.filter((m) => m.role === "spectator");

  useEffect(() => {
    // Reset per-card overrides when a new match starts so streamer mode stays safe
    setCardVisibilityOverrides({});
  }, [gameState.gameId]);

  function toggleHideAll() {
    const next = !hideAllCards;
    setHideAllCards(next);
    setCardVisibilityOverrides({});
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        "kalsite:streamer-hide-cards",
        next ? "1" : "0",
      );
    }
  }

  function isCardMasked(userId: string): boolean {
    if (userId in cardVisibilityOverrides) {
      return Boolean(cardVisibilityOverrides[userId]);
    }
    return hideAllCards;
  }

  function toggleCardMask(userId: string) {
    setCardVisibilityOverrides((prev) => {
      const current = userId in prev ? Boolean(prev[userId]) : hideAllCards;
      return { ...prev, [userId]: !current };
    });
  }

  const totalFeedCount = gameState.feed.length + gameState.spectatorFeed.length;
  const unreadChatCount =
    mobileTab === "chat" ? 0 : Math.max(0, totalFeedCount - seenFeedCount);

  useEffect(() => {
    if (mobileTab === "chat") {
      setSeenFeedCount(totalFeedCount);
    }
  }, [mobileTab, totalFeedCount]);

  const selfPlayer = gameState.players.find((p) => p.isSelf);
  const otherPlayers = gameState.isSpectator
    ? gameState.players
    : gameState.players.filter((p) => !p.isSelf);
  const activePlayer = gameState.players.find(
    (p) => p.userId === gameState.currentTurnUserId,
  );
  const isMyTurn =
    !gameState.isSpectator && gameState.currentTurnUserId === currentUserId;
  const turnKey = isMyTurn
    ? `${gameState.gameId}:${gameState.turnNumber}:${gameState.currentTurnUserId}`
    : null;
  const maxLives = gameState.settings.lives;

  useEffect(() => {
    if (!turnKey) {
      setTurnGuardMs(0);
      return;
    }

    if (!soundMutedRef.current) {
      playTurnChime();
    }

    if (
      typeof document !== "undefined" &&
      document.activeElement instanceof HTMLElement &&
      (document.activeElement.tagName === "INPUT" ||
        document.activeElement.tagName === "TEXTAREA")
    ) {
      document.activeElement.blur();
    }

    const TURN_GUARD_MS = 2500;
    const unlockAt = Date.now() + TURN_GUARD_MS;
    setTurnGuardMs(TURN_GUARD_MS);

    const timer = setInterval(() => {
      const remaining = Math.max(0, unlockAt - Date.now());
      setTurnGuardMs(remaining);
      if (remaining === 0) {
        clearInterval(timer);
      }
    }, 200);

    return () => clearInterval(timer);
  }, [turnKey]);

  function toggleTurnSound() {
    const nextMuted = !soundMuted;
    setSoundMuted(nextMuted);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        "kalsite:turn-sound-muted",
        nextMuted ? "1" : "0",
      );
    }
    if (!nextMuted) {
      playTurnChime();
    }
  }

  useEffect(() => {
    if (!gameState.turnDeadlineAt) {
      setSecondsLeft(null);
      return;
    }

    const update = () => {
      const diff = Math.max(
        0,
        Math.ceil(
          (new Date(gameState.turnDeadlineAt!).getTime() - Date.now()) / 1000,
        ),
      );
      setSecondsLeft(diff);
    };

    update();
    const id = setInterval(update, 500);
    return () => clearInterval(id);
  }, [gameState.turnDeadlineAt]);

  const turnInputLocked = isMyTurn && turnGuardMs > 0;
  const turnGuardSeconds = Math.ceil(turnGuardMs / 1000);

  function handleLockGuess() {
    if (!selectedOperator || !isMyTurn || turnInputLocked) return;
    onGuess(selectedOperator.id);
    setSelectedOperator(null);
    setGuessResetCount((c) => c + 1);
  }

  const selfSolved = Boolean(selfPlayer?.guessedAt);
  const selfEliminated = Boolean(selfPlayer?.eliminatedAt);
  const remainingPlayersCount = gameState.players.filter(
    (p) => !p.guessedAt && !p.eliminatedAt,
  ).length;
  const isLastRemainingPlayer = isMyTurn && remainingPlayersCount <= 1;
  const canPassThisTurn =
    isMyTurn &&
    !turnInputLocked &&
    (!isLastRemainingPlayer || gameState.questionsAskedThisTurn > 0);

  const hasPendingQuestion = Boolean(
    gameState.activeQuestion &&
    !gameState.isSpectator &&
    gameState.activeQuestion.askerUserId !== currentUserId &&
    !gameState.activeQuestion.answers[currentUserId],
  );

  return (
    <div className="max-w-6xl mx-auto w-full px-3 sm:px-4 py-4 sm:py-6 space-y-4 sm:space-y-5">
      {/* STATUS BAR */}
      <div className="border border-[var(--border)] bg-[var(--card)] px-3 sm:px-4 py-2.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 text-xs">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-wrap">
            <span className="font-bold tracking-wider truncate max-w-[96px] sm:max-w-[180px]">
              {roomName}
            </span>
            <span className="px-1.5 py-0.5 border border-[var(--border)] bg-[var(--background)] text-[10px] font-bold text-[var(--primary)] tabular-nums">
              <span className="hidden sm:inline text-[var(--muted-foreground)] font-normal">
                CODE:{" "}
              </span>
              {gameState.roomCode}
            </span>
            <span className="text-[11px] text-[var(--muted-foreground)] tabular-nums">
              T<strong className="text-[var(--foreground)]">#{gameState.turnNumber}</strong>
            </span>
            {gameState.isSpectator && (
              <span className="px-1.5 py-0.5 border border-amber-500/50 bg-amber-500/10 text-amber-400 text-[10px] font-semibold uppercase tracking-wider">
                SPECTATING
              </span>
            )}
          </div>

          {/* COMPACT MOBILE ACTIONS */}
          <div className="flex lg:hidden items-center gap-1.5 shrink-0">
            {isHost && activePlayer && !activePlayer.isSelf && (
              <button
                type="button"
                onClick={onForcePass}
                className="h-7 px-2 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider border border-amber-500/50 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors"
                title={`Host: skip ${activePlayer.globalName || activePlayer.username}'s turn`}
              >
                <SkipForward className="h-3 w-3" />
                <span>SKIP</span>
              </button>
            )}
            {!gameState.isSpectator && (
              <button
                type="button"
                onClick={toggleTurnSound}
                className={`h-7 w-7 inline-flex items-center justify-center border transition-colors ${
                  !soundMuted
                    ? "border-[var(--primary)]/50 bg-[var(--primary)]/10 text-[var(--primary)]"
                    : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)]"
                }`}
                title={
                  soundMuted
                    ? "Turn alert sound muted (click to enable)"
                    : "Turn alert sound enabled (click to mute)"
                }
              >
                {soundMuted ? (
                  <VolumeX className="h-3.5 w-3.5" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowSpectatorsList((prev) => !prev)}
              className={`h-7 px-2 inline-flex items-center gap-1 text-[10px] font-semibold border transition-colors ${
                showSpectatorsList
                  ? "border-amber-500/60 bg-amber-500/15 text-amber-400"
                  : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)]"
              }`}
              title="Toggle spectator list"
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="tabular-nums">{spectators.length}</span>
            </button>
            <button
              type="button"
              onClick={onLeave}
              className="h-7 px-2 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider border border-rose-500/50 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-colors"
              title="Leave match"
            >
              <LogOut className="h-3 w-3" />
              <span>LEAVE</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between lg:justify-end gap-2.5 pt-1.5 border-t border-[var(--border)]/60 lg:pt-0 lg:border-t-0">
          <div className="flex items-center gap-2 min-w-0">
            {activePlayer && (
              <span className="px-2 py-0.5 border border-[var(--primary)]/60 bg-[var(--primary)]/10 text-[var(--primary)] text-[11px] font-semibold uppercase tracking-wider truncate max-w-[210px] sm:max-w-none">
                TURN: {activePlayer.globalName || activePlayer.username}
                {activePlayer.isSelf ? " (YOU)" : ""}
              </span>
            )}
          </div>

          {secondsLeft !== null && (
            <span
              className={`inline-flex items-center gap-1 tabular-nums font-bold shrink-0 ${
                secondsLeft <= 10 ? "text-rose-400" : "text-[var(--primary)]"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {secondsLeft}s
            </span>
          )}

          {/* DESKTOP ACTIONS */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            {isHost && activePlayer && !activePlayer.isSelf && (
              <button
                type="button"
                onClick={onForcePass}
                className="h-8 px-2.5 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider border border-amber-500/50 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors"
                title={`Host: skip ${activePlayer.globalName || activePlayer.username}'s turn`}
              >
                <SkipForward className="h-3.5 w-3.5" />
                <span>SKIP TURN</span>
              </button>
            )}
            {!gameState.isSpectator && (
              <button
                type="button"
                onClick={toggleTurnSound}
                className={`h-8 px-2.5 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider border transition-colors ${
                  !soundMuted
                    ? "border-[var(--primary)]/40 bg-[var(--primary)]/10 text-[var(--primary)]"
                    : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                }`}
                title={
                  soundMuted
                    ? "Turn alert sound muted (click to enable)"
                    : "Turn alert sound enabled (click to mute)"
                }
              >
                {soundMuted ? (
                  <VolumeX className="h-3.5 w-3.5" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
                <span>{soundMuted ? "MUTED" : "SOUND"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSpectatorsList((prev) => !prev)}
              className={`h-8 px-2.5 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider border transition-colors ${
                showSpectatorsList
                  ? "border-amber-500/60 bg-amber-500/15 text-amber-400"
                  : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:border-amber-500/40 hover:text-[var(--foreground)]"
              }`}
              title="Toggle spectator list"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>SPECTATORS</span>
              <span className="tabular-nums">({spectators.length})</span>
            </button>

            <button
              type="button"
              onClick={onLeave}
              className="h-8 px-2.5 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider border border-rose-500/50 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-colors"
              title="Leave match"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>LEAVE</span>
            </button>
          </div>
        </div>
      </div>

      {/* TURN-START ALERT & INPUT INTERCEPT BANNER */}
      {isMyTurn && (
        <div
          role="status"
          aria-live="polite"
          className={`border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs transition-colors ${
            turnInputLocked
              ? "border-amber-500/60 bg-amber-500/10 text-amber-300"
              : "border-[var(--primary)]/60 bg-[var(--primary)]/10 text-[var(--primary)]"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {turnInputLocked ? (
              <Lock className="h-4 w-4 shrink-0 text-amber-400" />
            ) : (
              <BellRing className="h-4 w-4 shrink-0" />
            )}
            <span className="font-bold uppercase tracking-wider">
              {turnInputLocked
                ? `YOUR TURN — INPUT PAUSED (${turnGuardSeconds}s)`
                : "YOUR TURN — ASK A QUESTION, GUESS, OR PASS"}
            </span>
          </div>
        </div>
      )}

      {/* OPTIONAL COLLAPSIBLE SPECTATORS LIST */}
      {showSpectatorsList && (
        <div className="border border-amber-500/35 bg-[var(--card)] px-3.5 py-2.5 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 inline-flex items-center gap-1.5 mr-1">
            <Eye className="h-3.5 w-3.5" />
            SPECTATORS ({spectators.length}):
          </span>
          {spectators.length === 0 ? (
            <span className="text-[11px] text-[var(--muted-foreground)]">
              No spectators right now.
            </span>
          ) : (
            spectators.map((spec) => (
              <span
                key={spec.userId}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-[var(--border)] bg-[var(--background)] text-[11px]"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    spec.isOnline ? "bg-emerald-400" : "bg-slate-500"
                  }`}
                />
                <span>{spec.globalName || spec.username}</span>
                {spec.userId === currentUserId && (
                  <span className="text-[9px] text-amber-400">(YOU)</span>
                )}
              </span>
            ))
          )}
        </div>
      )}

      {/* MOBILE TABLE / CHAT SWITCHER */}
      <div className="lg:hidden grid grid-cols-2 border border-[var(--border)] bg-[var(--card)]">
        <button
          type="button"
          onClick={() => setMobileTab("table")}
          className={`h-10 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors ${mobileTab === "table"
            ? "border-[var(--primary)] text-[var(--primary)] bg-[var(--primary)]/10"
            : "border-transparent text-[var(--muted-foreground)]"
            }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          TABLE
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("chat")}
          className={`h-10 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors ${mobileTab === "chat"
            ? "border-[var(--primary)] text-[var(--primary)] bg-[var(--primary)]/10"
            : "border-transparent text-[var(--muted-foreground)]"
            }`}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          CHAT
          {(unreadChatCount > 0 || hasPendingQuestion) && (
            <span className="px-1.5 py-0.5 text-[10px] leading-none bg-[var(--primary)] text-[var(--primary-foreground)] font-bold">
              {hasPendingQuestion ? "!" : unreadChatCount}
            </span>
          )}
        </button>
      </div>

      {/* MOBILE QUICK QUESTION ALERT WHEN ON TABLE TAB */}
      {mobileTab === "table" && hasPendingQuestion && gameState.activeQuestion && (
        <button
          type="button"
          onClick={() => setMobileTab("chat")}
          className="lg:hidden w-full text-left border border-[var(--primary)]/60 bg-[var(--primary)]/10 px-3.5 py-2.5 text-xs flex items-center justify-between gap-2"
        >
          <span className="truncate">
            <strong className="text-[var(--primary)]">
              {gameState.activeQuestion.askerName}:
            </strong>{" "}
            &quot;{gameState.activeQuestion.question}&quot;
          </span>
          <span className="shrink-0 text-[10px] uppercase tracking-wider font-bold text-[var(--primary)]">
            VOTE →
          </span>
        </button>
      )}

      {/* MAIN GRID: TABLE + CHAT PANEL */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div
          className={`lg:col-span-8 space-y-5 ${mobileTab === "table" ? "block" : "hidden lg:block"
            }`}
        >
          {/* OTHER PLAYERS (OR ALL PLAYERS FOR SPECTATORS) */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-[var(--muted-foreground)]">
              <span>
                {gameState.isSpectator
                  ? `PLAYERS (${otherPlayers.length})`
                  : `OTHER PLAYERS (${otherPlayers.length})`}
              </span>
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-[10px]">
                  CLICK CARD TO HIDE / REVEAL
                </span>
                <button
                  type="button"
                  onClick={toggleHideAll}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider border transition-colors ${
                    hideAllCards
                      ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]"
                      : "border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:border-[var(--primary)] hover:text-[var(--foreground)]"
                  }`}
                  title="Hide or show all other player cards (saved for streamer mode)"
                >
                  {hideAllCards ? (
                    <>
                      <Eye className="h-3 w-3" />
                      SHOW ALL
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3 w-3" />
                      HIDE ALL
                    </>
                  )}
                </button>
              </div>
            </div>

            <div
              className={`grid gap-3.5 ${otherPlayers.length === 1 ? "grid-cols-1" : "sm:grid-cols-2"
                }`}
            >
              {otherPlayers.map((player) => (
                <OpponentCard
                  key={player.userId}
                  player={player}
                  maxLives={maxLives}
                  isMasked={isCardMasked(player.userId)}
                  onToggleMask={() => toggleCardMask(player.userId)}
                />
              ))}
            </div>
          </section>

          {/* YOUR PERSONAL CARD + GUESS STATION (ALWAYS ANCHORED AT BOTTOM) */}
          {!gameState.isSpectator && selfPlayer && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[var(--muted-foreground)]">
                <span>YOUR CARD</span>
                <span>
                  {isMyTurn
                    ? "YOUR TURN — ASK A QUESTION, GUESS, OR PASS"
                    : selfSolved
                      ? "SOLVED — HELP OTHERS WITH CLUES"
                      : selfEliminated
                        ? "ELIMINATED — HELP OTHERS WITH CLUES"
                        : `WAITING FOR ${activePlayer?.globalName || activePlayer?.username || "TURN"}`}
                </span>
              </div>

              <div
                className={`border bg-[var(--card)] transition-all duration-300 ${isMyTurn
                  ? "border-[var(--primary)] active-turn-card"
                  : selfSolved
                    ? "border-emerald-500/50"
                    : selfEliminated
                      ? "border-rose-500/40"
                      : "border-[var(--border)]"
                  }`}
                style={{
                  borderLeftWidth: "4px",
                  borderLeftColor: isMyTurn
                    ? "var(--primary)"
                    : selfPlayer.color,
                }}
              >
                {/* SELF IDENTITY ROW */}
                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)]">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {selfPlayer.operatorHidden || !selfPlayer.operator ? (
                      <div className="h-16 w-16 shrink-0 border border-dashed border-[var(--primary)]/70 bg-[var(--primary)]/10 flex flex-col items-center justify-center">
                        <EyeOff className="h-5 w-5 text-[var(--primary)]" />
                        <span className="text-[10px] font-bold tracking-[0.2em] text-[var(--primary)] mt-1">
                          ???
                        </span>
                      </div>
                    ) : (
                      <OperatorPortraitBadge
                        operator={selfPlayer.operator}
                        size="lg"
                      />
                    )}

                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="text-sm font-bold truncate"
                          style={{ color: selfPlayer.color }}
                        >
                          {selfPlayer.globalName || selfPlayer.username}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 border border-[var(--primary)]/50 bg-[var(--primary)]/10 text-[var(--primary)] uppercase tracking-wider">
                          YOU
                        </span>
                        {isMyTurn && (
                          <span className="text-[10px] px-1.5 py-0.5 bg-[var(--primary)] text-[var(--primary-foreground)] font-bold uppercase tracking-wider">
                            YOUR TURN
                          </span>
                        )}
                        {selfSolved && (
                          <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 uppercase tracking-wider">
                            <CheckCircle2 className="h-3 w-3" />
                            SOLVED
                          </span>
                        )}
                        {selfEliminated && (
                          <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 border border-rose-500/40 bg-rose-500/10 text-rose-400 uppercase tracking-wider">
                            <Skull className="h-3 w-3" />
                            ELIMINATED
                          </span>
                        )}
                      </div>

                      {selfPlayer.operatorHidden || !selfPlayer.operator ? (
                        <p className="text-xs text-[var(--muted-foreground)]">
                          Your Operator is hidden. Deduce who you are from chat
                          clues.
                        </p>
                      ) : (
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold">
                            {formatOperatorName(selfPlayer.operator)}
                          </span>
                          <RarityStars rarity={selfPlayer.operator.rarity} />
                          <ClassBadge
                            operatorClass={selfPlayer.operator.operatorClass}
                          />
                          <span className="text-[11px] text-[var(--muted-foreground)]">
                            {selfPlayer.operator.branch}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* LIVES */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                    <div
                      className="flex items-center gap-1 text-rose-400"
                      aria-label={`${selfPlayer.livesRemaining} lives remaining`}
                    >
                      {Array.from({ length: maxLives }).map((_, i) => (
                        <Heart
                          key={i}
                          className={`h-4 w-4 ${i < selfPlayer.livesRemaining
                            ? "fill-current"
                            : "opacity-25"
                            }`}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)] tabular-nums">
                      {selfPlayer.livesRemaining} / {maxLives} LIVES
                    </span>
                  </div>
                </div>

                {/* GUESS CONTROLS */}
                <div className="p-3.5 sm:p-4 bg-[var(--background)]/40 flex flex-col sm:flex-row gap-2">
                  <OperatorAutocomplete
                    selected={selectedOperator}
                    onSelect={setSelectedOperator}
                    disabled={!isMyTurn || turnInputLocked}
                    resetSignal={guessResetCount}
                  />
                  <div className="flex gap-2 shrink-0">
                    <Button
                      size="md"
                      className="flex-1 sm:flex-none h-10 sm:h-9"
                      disabled={!isMyTurn || turnInputLocked || !selectedOperator}
                      onClick={handleLockGuess}
                    >
                      GUESS
                    </Button>
                    {gameState.settings.allowPass && (
                      <Button
                        variant="outline"
                        size="md"
                        className="flex-1 sm:flex-none h-10 sm:h-9"
                        disabled={!canPassThisTurn}
                        title={
                          isLastRemainingPlayer &&
                          gameState.questionsAskedThisTurn === 0
                            ? "Ask a question first before passing as the last player remaining"
                            : "Pass your turn"
                        }
                        onClick={onPass}
                      >
                        <SkipForward className="h-3.5 w-3.5" />
                        PASS
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* CHAT SIDE PANEL */}
        <div
          className={`lg:col-span-4 ${mobileTab === "chat" ? "block" : "hidden lg:block"
            }`}
        >
          <ClueChatPanel
            gameState={gameState}
            roomMembers={roomMembers}
            currentUserId={currentUserId}
            turnGuardSeconds={turnInputLocked ? turnGuardSeconds : 0}
            onSendChat={onSendChat}
            onSendSpectatorChat={onSendSpectatorChat}
            onAskQuestion={onAskQuestion}
            onAnswerQuestion={onAnswerQuestion}
            onSendReaction={onSendReaction}
          />
        </div>
      </div>
    </div>
  );
}
