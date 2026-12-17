"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Eye, HelpCircle, Lock, MessageSquare, Send } from "lucide-react";
import type { PersonalizedGameState, RoomMemberSummary } from "@/lib/types";
import { Button } from "@/components/Button";

interface ClueChatPanelProps {
  gameState: PersonalizedGameState;
  roomMembers: RoomMemberSummary[];
  currentUserId: string;
  turnGuardSeconds?: number;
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

const REACTIONS: Array<{
  id: "warm" | "cold" | "close" | "yes" | "no" | "thinking";
  label: string;
}> = [
    { id: "warm", label: "WARM" },
    { id: "cold", label: "COLD" },
    { id: "close", label: "CLOSE!" },
    { id: "yes", label: "YES" },
    { id: "no", label: "NO" },
    { id: "thinking", label: "HMM" },
  ];

export function ClueChatPanel({
  gameState,
  roomMembers,
  currentUserId,
  turnGuardSeconds = 0,
  onSendChat,
  onSendSpectatorChat,
  onAskQuestion,
  onAnswerQuestion,
  onSendReaction,
}: ClueChatPanelProps) {
  const [inputText, setInputText] = useState("");
  const [spectatorText, setSpectatorText] = useState("");
  const [reactionCooldown, setReactionCooldown] = useState(0);
  const [panelTab, setPanelTab] = useState<"chat" | "questions">("chat");
  const [questionFilter, setQuestionFilter] = useState<"mine" | "all">(
    gameState.isSpectator ? "all" : "mine",
  );
  const feedContainerRef = useRef<HTMLDivElement>(null);
  const spectatorContainerRef = useRef<HTMLDivElement>(null);

  const isSpectator = gameState.isSpectator;
  const isMyTurn = !isSpectator && gameState.currentTurnUserId === currentUserId;
  const turnLocked = isMyTurn && turnGuardSeconds > 0;
  const maxQ = gameState.settings.maxQuestionsPerTurn;
  const askedQ = gameState.questionsAskedThisTurn;
  const canSend = !isSpectator && !turnLocked && (!isMyTurn || askedQ < maxQ);

  const latestFeedId = gameState.feed[gameState.feed.length - 1]?.id ?? null;
  const latestSpectatorFeedId =
    gameState.spectatorFeed[gameState.spectatorFeed.length - 1]?.id ?? null;

  useEffect(() => {
    const el = feedContainerRef.current;
    if (!el || !latestFeedId) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [latestFeedId]);

  useEffect(() => {
    const el = spectatorContainerRef.current;
    if (!isSpectator || !el || !latestSpectatorFeedId) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [isSpectator, latestSpectatorFeedId]);

  useEffect(() => {
    if (reactionCooldown <= 0) return;
    const timer = setTimeout(() => {
      setReactionCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [reactionCooldown]);

  function handleReactionClick(
    id: "warm" | "cold" | "close" | "yes" | "no" | "thinking",
  ) {
    if (reactionCooldown > 0) return;
    onSendReaction(id);
    setReactionCooldown(3);
  }

  function handlePlayerSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (turnLocked || !canSend) return;
    const text = inputText.trim();
    if (!text) return;

    if (isMyTurn) {
      onAskQuestion(text);
    } else {
      onSendChat(text);
    }
    setInputText("");
  }

  function handleSpectatorSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = spectatorText.trim();
    if (!text || !isSpectator) return;
    onSendSpectatorChat(text);
    setSpectatorText("");
  }

  const activeQ = gameState.activeQuestion;
  const myAnswer = activeQ ? activeQ.answers[currentUserId] : undefined;

  const questionLog = useMemo(() => {
    const answersByQId = new Map<
      string,
      Array<{ userId: string; username: string; value: "yes" | "no" | "unsure" }>
    >();

    for (const item of gameState.feed) {
      if (item.type !== "answer") continue;
      const qId =
        typeof item.meta?.questionId === "string" ? item.meta.questionId : null;
      const ans = item.meta?.answer;
      if (
        !qId ||
        !item.userId ||
        (ans !== "yes" && ans !== "no" && ans !== "unsure")
      ) {
        continue;
      }
      const list = answersByQId.get(qId) ?? [];
      const existingIdx = list.findIndex((a) => a.userId === item.userId);
      const entry = {
        userId: item.userId,
        username: item.username,
        value: ans as "yes" | "no" | "unsure",
      };
      if (existingIdx >= 0) list[existingIdx] = entry;
      else list.push(entry);
      answersByQId.set(qId, list);
    }

    if (activeQ) {
      const liveAnswers = Object.entries(activeQ.answers).map(([uid, a]) => ({
        userId: uid,
        username: a.username,
        value: (a.value === "yes" || a.value === "no" || a.value === "unsure"
          ? a.value
          : "unsure") as "yes" | "no" | "unsure",
      }));
      if (liveAnswers.length > 0) {
        answersByQId.set(activeQ.id, liveAnswers);
      }
    }

    const entries: Array<{
      id: string;
      number: number;
      userId: string | null;
      username: string;
      question: string;
      createdAt: string;
      answers: Array<{
        userId: string;
        username: string;
        value: "yes" | "no" | "unsure";
      }>;
    }> = [];

    let qNum = 0;
    for (const item of gameState.feed) {
      if (item.type !== "question") continue;
      qNum += 1;
      const qId =
        typeof item.meta?.questionId === "string"
          ? item.meta.questionId
          : item.id;
      entries.push({
        id: qId,
        number: qNum,
        userId: item.userId,
        username: item.username,
        question: item.text,
        createdAt: item.createdAt,
        answers: answersByQId.get(qId) ?? [],
      });
    }

    return entries;
  }, [gameState.feed, activeQ]);

  const myQuestionsCount = useMemo(
    () => questionLog.filter((q) => q.userId === currentUserId).length,
    [questionLog, currentUserId],
  );

  const visibleQuestions = useMemo(() => {
    const list =
      questionFilter === "mine" && !isSpectator
        ? questionLog.filter((q) => q.userId === currentUserId)
        : questionLog;
    return [...list].reverse();
  }, [questionLog, questionFilter, isSpectator, currentUserId]);

  const colorByUserId = new Map<string, string>();
  for (const m of roomMembers) {
    colorByUserId.set(m.userId, m.color);
  }
  for (const p of gameState.players) {
    colorByUserId.set(p.userId, p.color);
  }

  return (
    <div className="space-y-4">
      {/* PLAYER CHAT BOX */}
      <div
        className={`border border-[var(--border)] bg-[var(--card)] flex flex-col ${isSpectator
            ? "h-[300px] sm:h-[340px]"
            : "h-[calc(100dvh-235px)] min-h-[380px] max-h-[560px] lg:h-[540px]"
          }`}
      >
        <div className="px-3 py-2 border-b border-[var(--border)] flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPanelTab("chat")}
              className={`px-2 py-1 inline-flex items-center gap-1 font-bold border transition-colors ${panelTab === "chat"
                  ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]"
                  : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                }`}
            >
              <MessageSquare className="h-3 w-3" />
              CHAT
            </button>
            <button
              type="button"
              onClick={() => setPanelTab("questions")}
              className={`px-2 py-1 inline-flex items-center gap-1 font-bold border transition-colors ${panelTab === "questions"
                  ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]"
                  : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                }`}
            >
              <HelpCircle className="h-3 w-3" />
              QUESTIONS
              <span className="tabular-nums opacity-80">
                ({isSpectator ? questionLog.length : myQuestionsCount})
              </span>
            </button>
          </div>
          {isSpectator && (
            <span className="text-[var(--muted-foreground)]">READ-ONLY</span>
          )}
        </div>

        {/* ACTIVE QUESTION BANNER */}
        {activeQ && (
          <div className="p-3.5 border-b border-[var(--primary)]/50 bg-[var(--primary)]/10 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider text-[var(--primary)]">
              <span>QUESTION // {activeQ.askerName}</span>
              <span>{Object.keys(activeQ.answers).length} VOTED</span>
            </div>
            <p className="text-xs font-semibold">
              &quot;{activeQ.question}&quot;
            </p>

            {!isSpectator && activeQ.askerUserId !== currentUserId ? (
              <div className="flex items-center gap-2">
                {(["yes", "no", "unsure"] as const).map((ans) => (
                  <button
                    key={ans}
                    type="button"
                    disabled={myAnswer?.value === ans}
                    onClick={() => onAnswerQuestion(activeQ.id, ans)}
                    className={`flex-1 h-9 sm:h-7 text-[10px] font-bold uppercase tracking-wider border transition-colors ${myAnswer?.value === ans
                        ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
                        : "border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]"
                      }`}
                  >
                    {ans === "unsure" ? "NOT SURE" : ans}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                {Object.entries(activeQ.answers).length === 0 ? (
                  <span className="text-[var(--muted-foreground)]">
                    Waiting for teammates to answer...
                  </span>
                ) : (
                  Object.entries(activeQ.answers).map(([uid, entry]) => (
                    <span
                      key={uid}
                      className="px-1.5 py-0.5 border border-[var(--border)] bg-[var(--card)]"
                    >
                      {entry.username}:{" "}
                      <strong
                        className={
                          entry.value === "yes"
                            ? "text-emerald-400"
                            : entry.value === "no"
                              ? "text-rose-400"
                              : "text-amber-400"
                        }
                      >
                        {entry.value.toUpperCase()}
                      </strong>
                    </span>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {panelTab === "questions" ? (
          <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 space-y-3 text-xs">
            {!isSpectator && (
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
                <div className="inline-flex border border-[var(--border)] bg-[var(--background)]">
                  <button
                    type="button"
                    onClick={() => setQuestionFilter("mine")}
                    className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${questionFilter === "mine"
                        ? "bg-[var(--primary)]/15 text-[var(--primary)]"
                        : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                      }`}
                  >
                    MY QUESTIONS ({myQuestionsCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuestionFilter("all")}
                    className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${questionFilter === "all"
                        ? "bg-[var(--primary)]/15 text-[var(--primary)]"
                        : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                      }`}
                  >
                    ALL ({questionLog.length})
                  </button>
                </div>
                <span className="text-[10px] text-[var(--muted-foreground)]">
                  NEWEST FIRST
                </span>
              </div>
            )}

            {visibleQuestions.length === 0 ? (
              <p className="py-6 text-center text-[var(--muted-foreground)]">
                {questionFilter === "mine" && !isSpectator
                  ? "You haven't asked any questions yet."
                  : "No questions asked in this match yet."}
              </p>
            ) : (
              <div className="space-y-2.5">
                {visibleQuestions.map((q) => {
                  const yesCount = q.answers.filter(
                    (a) => a.value === "yes",
                  ).length;
                  const noCount = q.answers.filter(
                    (a) => a.value === "no",
                  ).length;
                  const unsureCount = q.answers.filter(
                    (a) => a.value === "unsure",
                  ).length;

                  return (
                    <div
                      key={q.id}
                      className="border border-[var(--border)] bg-[var(--background)]/70 p-2.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="px-1.5 py-0.5 border border-amber-500/40 bg-amber-500/10 text-amber-400 font-bold tabular-nums">
                            Q{q.number}
                          </span>
                          <span
                            className="font-semibold truncate"
                            style={{
                              color:
                                (q.userId && colorByUserId.get(q.userId)) ||
                                "var(--primary)",
                            }}
                          >
                            {q.username}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 tabular-nums font-bold">
                          {yesCount > 0 && (
                            <span className="text-emerald-400">
                              {yesCount} YES
                            </span>
                          )}
                          {noCount > 0 && (
                            <span className="text-rose-400">{noCount} NO</span>
                          )}
                          {unsureCount > 0 && (
                            <span className="text-amber-400">
                              {unsureCount} ?
                            </span>
                          )}
                          {q.answers.length === 0 && (
                            <span className="text-[var(--muted-foreground)] font-normal">
                              NO VOTES
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-xs font-semibold leading-snug break-words">
                        &quot;{q.question}&quot;
                      </p>

                      {q.answers.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {q.answers.map((ans) => (
                            <span
                              key={ans.userId}
                              className="px-1.5 py-0.5 text-[10px] border border-[var(--border)] bg-[var(--card)]"
                            >
                              {ans.username}:{" "}
                              <strong
                                className={
                                  ans.value === "yes"
                                    ? "text-emerald-400"
                                    : ans.value === "no"
                                      ? "text-rose-400"
                                      : "text-amber-400"
                                }
                              >
                                {ans.value === "unsure"
                                  ? "NOT SURE"
                                  : ans.value.toUpperCase()}
                              </strong>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* PLAYER FEED */
          <div
            ref={feedContainerRef}
            className="flex-1 overflow-y-auto overscroll-contain p-3.5 space-y-2 text-xs"
          >
            {gameState.feed.map((item) => {
              const badge =
                item.type === "clue"
                  ? "text-[var(--primary)]"
                  : item.type === "question"
                    ? "text-amber-400"
                    : item.type === "answer"
                      ? "text-emerald-400"
                      : item.type === "guess"
                        ? item.meta?.correct
                          ? "text-emerald-400 font-bold"
                          : "text-rose-400 font-bold"
                        : item.type === "system"
                          ? "text-[var(--muted-foreground)] italic"
                          : "text-[var(--foreground)]";

              return (
                <div
                  key={item.id}
                  className={`leading-relaxed break-words ${item.type === "clue"
                      ? "border-l-2 border-[var(--primary)] pl-2.5 py-0.5 bg-[var(--primary)]/5"
                      : item.type === "question"
                        ? "border-l-2 border-amber-400/70 pl-2.5 py-0.5 bg-amber-500/5"
                        : item.type === "guess"
                          ? "border-l-2 border-amber-400 pl-2.5 py-1 bg-[var(--secondary)]/60"
                          : ""
                    }`}
                >
                  <span
                    className="font-semibold mr-1.5"
                    style={{
                      color:
                        (item.userId && colorByUserId.get(item.userId)) ||
                        "var(--primary)",
                    }}
                  >
                    {item.username}:
                  </span>
                  <span className={badge}>{item.text}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* REACTIONS + COMPOSER (PLAYERS ONLY) */}
        {!isSpectator && (
          <>
            {!isMyTurn && (
              <div className="px-3 py-2 border-t border-[var(--border)] bg-[var(--background)]/60 flex items-center flex-wrap gap-1.5">
                <span className="text-[10px] text-[var(--muted-foreground)] mr-0.5 tabular-nums">
                  {reactionCooldown > 0
                    ? `REACT (${reactionCooldown}s):`
                    : "REACT:"}
                </span>
                {REACTIONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    disabled={reactionCooldown > 0}
                    onClick={() => handleReactionClick(r.id)}
                    className="px-2.5 py-1 sm:px-2 sm:py-0.5 text-[10px] border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] hover:text-[var(--primary)] disabled:opacity-45"
                  >
                    [{r.label}]
                  </button>
                ))}
              </div>
            )}

            <div className="p-3 border-t border-[var(--border)] space-y-1.5">
              {isMyTurn && (
                <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                  <span
                    className={`inline-flex items-center gap-1 font-bold ${turnLocked ? "text-amber-400" : "text-[var(--primary)]"
                      }`}
                  >
                    {turnLocked && <Lock className="h-3 w-3" />}
                    {turnLocked
                      ? `YOUR TURN — READY IN ${turnGuardSeconds}s`
                      : "YOUR TURN"}
                  </span>
                  <span>
                    QUESTIONS: {askedQ} / {maxQ}
                  </span>
                </div>
              )}
              <form onSubmit={handlePlayerSubmit} className="flex gap-2">
                <input
                  type="text"
                  disabled={!canSend}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={
                    turnLocked
                      ? `Turn started — input unlocked in ${turnGuardSeconds}s...`
                      : isMyTurn
                        ? canSend
                          ? "Ask a question about your Operator..."
                          : "Question limit reached — guess or pass"
                        : "Chat or give a clue..."
                  }
                  maxLength={isMyTurn ? 240 : 400}
                  className="flex-1 h-9 px-3 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)] disabled:opacity-50"
                />
                <Button
                  type="submit"
                  size="md"
                  disabled={!canSend || !inputText.trim()}
                >
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </form>
            </div>
          </>
        )}
      </div>

      {/* SPECTATOR CHAT BOX (VISIBLE ONLY TO SPECTATORS — HIDDEN SERVER-SIDE FROM PLAYERS) */}
      {isSpectator && (
        <div className="border border-amber-500/40 bg-[var(--card)] flex flex-col h-[260px]">
          <div className="px-3.5 py-2.5 border-b border-amber-500/30 bg-amber-500/5 flex items-center justify-between text-[10px] uppercase tracking-wider">
            <span className="font-bold text-amber-400 inline-flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5" />
              SPECTATOR CHAT
            </span>
            <span className="text-[var(--muted-foreground)]">
              HIDDEN FROM PLAYERS
            </span>
          </div>

          <div
            ref={spectatorContainerRef}
            className="flex-1 overflow-y-auto overscroll-contain p-3.5 space-y-2 text-xs"
          >
            {gameState.spectatorFeed.length === 0 ? (
              <p className="text-[var(--muted-foreground)]">
                Private spectator channel. Players cannot see messages sent
                here.
              </p>
            ) : (
              gameState.spectatorFeed.map((item) => (
                <div key={item.id} className="leading-relaxed break-words">
                  <span
                    className="font-semibold mr-1.5"
                    style={{
                      color:
                        (item.userId && colorByUserId.get(item.userId)) ||
                        "#fbbf24",
                    }}
                  >
                    {item.username}:
                  </span>
                  <span className="text-[var(--foreground)]">{item.text}</span>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleSpectatorSubmit}
            className="p-3 border-t border-[var(--border)] flex gap-2"
          >
            <input
              type="text"
              value={spectatorText}
              onChange={(e) => setSpectatorText(e.target.value)}
              placeholder="Chat with other spectators..."
              maxLength={400}
              className="flex-1 h-9 px-3 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-amber-400"
            />
            <Button
              type="submit"
              size="md"
              disabled={!spectatorText.trim()}
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
