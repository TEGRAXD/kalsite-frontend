"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Database,
  ExternalLink,
  Eye,
  Gamepad2,
  History,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { resolveAssetUrl } from "@/lib/constants";
import type { RoleSummary, RoomSummary, User } from "@/lib/types";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUiStore } from "@/stores/useUiStore";
import { Button } from "@/components/Button";

interface AdminOverviewData {
  counts: {
    users: number;
    operators: number;
    roles: number;
    activeRooms: number;
    totalMatches: number;
  };
  rooms: RoomSummary[];
}

interface AdminMatchPlayer {
  userId: string;
  username: string;
  globalName: string | null;
  avatar: string | null;
  seatOrder: number;
  livesRemaining: number;
  guessedAt: string | null;
  eliminatedAt: string | null;
  operator: {
    id: string;
    name: string;
    slug: string;
    rarity: number;
    operatorClass: string;
    branch?: string;
    imageUrl: string;
  };
}

interface AdminMatchSummary {
  id: string;
  roomId: string | null;
  roomCode: string | null;
  roomName: string | null;
  roomStillOpen: boolean;
  status: string;
  turnNumber: number;
  startedAt: string;
  endedAt: string | null;
  playerCount: number;
  solvedCount: number;
  eliminatedCount: number;
  players: AdminMatchPlayer[];
}

interface AdminMatchEvent {
  id: string;
  eventType: string;
  userId: string | null;
  username: string;
  text: string;
  createdAt: string;
}

interface AdminMatchDetail {
  id: string;
  roomId: string | null;
  roomCode: string | null;
  roomName: string | null;
  roomStillOpen: boolean;
  status: string;
  turnNumber: number;
  startedAt: string;
  endedAt: string | null;
  players: AdminMatchPlayer[];
  events: AdminMatchEvent[];
}

function formatDateTime(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function formatDuration(startIso: string, endIso: string | null) {
  if (!endIso) return "In progress";
  const ms = Math.max(
    0,
    new Date(endIso).getTime() - new Date(startIso).getTime(),
  );
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

const MATCHES_PER_PAGE = 15;

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, initialized, fetchUser } = useAuthStore();
  const { pushToast } = useUiStore();

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [rolesList, setRolesList] = useState<RoleSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [closingRoomId, setClosingRoomId] = useState<string | null>(null);

  // Match history state
  const [matches, setMatches] = useState<AdminMatchSummary[]>([]);
  const [matchesTotal, setMatchesTotal] = useState(0);
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [matchStatus, setMatchStatus] = useState<"all" | "active" | "ended">(
    "all",
  );
  const [matchSearch, setMatchSearch] = useState("");
  const [matchOffset, setMatchOffset] = useState(0);

  // Match detail modal state
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [matchDetail, setMatchDetail] = useState<AdminMatchDetail | null>(null);
  const [matchDetailLoading, setMatchDetailLoading] = useState(false);

  const isSuperAdmin = user?.roleId === "super-administrator";
  const isAdmin =
    user?.roleId === "administrator" ||
    user?.roleId === "super-administrator";

  useEffect(() => {
    if (!initialized) void fetchUser();
  }, [initialized, fetchUser]);

  useEffect(() => {
    if (initialized && !user) {
      router.replace("/login?next=/admin");
    }
  }, [initialized, user, router]);

  const loadMatches = useCallback(
    async (opts?: {
      status?: "all" | "active" | "ended";
      search?: string;
      offset?: number;
    }) => {
      const st = opts?.status ?? matchStatus;
      const q = opts?.search ?? matchSearch;
      const off = opts?.offset ?? matchOffset;

      setMatchesLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("status", st);
        params.set("limit", String(MATCHES_PER_PAGE));
        params.set("offset", String(off));
        if (q.trim()) params.set("search", q.trim());

        const res = await api.get(`/admin/matches?${params.toString()}`);
        const data = res.data?.data;
        setMatches(data?.matches ?? []);
        setMatchesTotal(data?.total ?? 0);
      } catch (err) {
        pushToast({
          tone: "error",
          title: "Failed to load match history",
          description: getErrorMessage(err),
        });
      } finally {
        setMatchesLoading(false);
      }
    },
    [matchStatus, matchSearch, matchOffset, pushToast],
  );

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const overviewPromise = api.get("/admin/overview");
      const usersPromise = isSuperAdmin ? api.get("/users") : Promise.resolve(null);
      const [overviewRes, usersRes] = await Promise.all([
        overviewPromise,
        usersPromise,
      ]);
      setOverview(overviewRes.data?.data ?? null);
      if (usersRes) {
        setUsersList(usersRes.data?.data?.users ?? []);
        setRolesList(usersRes.data?.data?.roles ?? []);
      }
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Failed to load dashboard",
        description: getErrorMessage(err),
      });
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin, pushToast]);

  useEffect(() => {
    if (!initialized || !isAdmin) return;
    void loadDashboard();
  }, [initialized, isAdmin, loadDashboard]);

  useEffect(() => {
    if (!initialized || !isAdmin) return;
    const t = setTimeout(() => {
      void loadMatches();
    }, 150);
    return () => clearTimeout(t);
  }, [initialized, isAdmin, loadMatches]);

  async function openMatchDetail(matchId: string) {
    setSelectedMatchId(matchId);
    setMatchDetail(null);
    setMatchDetailLoading(true);
    try {
      const res = await api.get(
        `/admin/matches/${encodeURIComponent(matchId)}`,
      );
      setMatchDetail(res.data?.data ?? null);
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Failed to load match detail",
        description: getErrorMessage(err),
      });
      setSelectedMatchId(null);
    } finally {
      setMatchDetailLoading(false);
    }
  }

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return usersList;
    return usersList.filter((u) => {
      return (
        u.username.toLowerCase().includes(q) ||
        (u.globalName?.toLowerCase().includes(q) ?? false) ||
        u.discordId.toLowerCase().includes(q) ||
        u.roleId.toLowerCase().includes(q)
      );
    });
  }, [usersList, search]);

  async function handleRoleChange(targetUser: User, nextRoleId: string) {
    if (nextRoleId === targetUser.roleId) return;
    setUpdatingUserId(targetUser.id);
    try {
      const res = await api.patch(`/users/${targetUser.id}/role`, {
        roleId: nextRoleId,
      });
      const updated = res.data?.data as User;
      setUsersList((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, ...updated } : u)),
      );
      pushToast({
        tone: "success",
        title: "Role updated",
        description: `${targetUser.globalName || targetUser.username} is now ${updated.role?.name || nextRoleId}.`,
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Role update failed",
        description: getErrorMessage(err),
      });
    } finally {
      setUpdatingUserId(null);
    }
  }

  async function handleCloseRoom(room: RoomSummary) {
    setClosingRoomId(room.id);
    try {
      await api.delete(`/admin/rooms/${room.id}`);
      setOverview((prev) => {
        if (!prev) return prev;
        const nextRooms = prev.rooms.filter((r) => r.id !== room.id);
        return {
          ...prev,
          counts: { ...prev.counts, activeRooms: nextRooms.length },
          rooms: nextRooms,
        };
      });
      void loadMatches();
      pushToast({
        tone: "info",
        title: "Room closed",
        description: `Room ${room.code} (${room.name}) was closed.`,
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Failed to close room",
        description: getErrorMessage(err),
      });
    } finally {
      setClosingRoomId(null);
    }
  }

  if (!initialized || !user) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-xs text-[var(--muted-foreground)]">
        Loading...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-md w-full border border-rose-500/40 bg-[var(--card)] p-6 space-y-4 text-center">
          <div className="mx-auto h-11 w-11 border border-rose-500/40 bg-rose-500/10 flex items-center justify-center text-rose-400">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-sm font-bold uppercase tracking-wider">
              ACCESS RESTRICTED
            </h1>
            <p className="text-xs text-[var(--muted-foreground)]">
              Administrator permissions are required to view this dashboard.
            </p>
          </div>
          <Link href="/">
            <Button variant="outline" size="sm">
              RETURN HOME
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto w-full px-3 sm:px-4 py-6 sm:py-10 space-y-6">
      {/* HEADER */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--primary)] flex items-center gap-1.5">
            <Shield className="h-3.5 w-3.5" />
            {isSuperAdmin ? "SUPER ADMINISTRATOR" : "ADMINISTRATOR"}
          </p>
          <h1 className="text-2xl font-bold tracking-wider">ADMIN DASHBOARD</h1>
          <p className="text-xs text-[var(--muted-foreground)]">
            Monitor active rooms, Guess Who Am I match history, and site data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="md"
            onClick={() => {
              void loadDashboard();
              void loadMatches();
            }}
            disabled={loading || matchesLoading}
            title="Refresh dashboard"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading || matchesLoading ? "animate-spin" : ""}`}
            />
            REFRESH
          </Button>
        </div>
      </header>

      {/* STATS */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="border border-[var(--border)] bg-[var(--card)] p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
              TOTAL USERS
            </p>
            <p className="text-2xl font-bold tabular-nums mt-1">
              {overview?.counts.users ?? "—"}
            </p>
          </div>
          <Users className="h-5 w-5 text-[var(--primary)]" />
        </div>

        <div className="border border-[var(--border)] bg-[var(--card)] p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
              ACTIVE ROOMS
            </p>
            <p className="text-2xl font-bold tabular-nums mt-1">
              {overview?.counts.activeRooms ?? "—"}
            </p>
          </div>
          <Gamepad2 className="h-5 w-5 text-[var(--primary)]" />
        </div>

        <div className="border border-[var(--border)] bg-[var(--card)] p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
              TOTAL MATCHES
            </p>
            <p className="text-2xl font-bold tabular-nums mt-1">
              {overview?.counts.totalMatches ?? "—"}
            </p>
          </div>
          <History className="h-5 w-5 text-[var(--primary)]" />
        </div>

        <div className="border border-[var(--border)] bg-[var(--card)] p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
              ENABLED OPERATORS
            </p>
            <p className="text-2xl font-bold tabular-nums mt-1">
              {overview?.counts.operators ?? "—"}
            </p>
          </div>
          <Database className="h-5 w-5 text-[var(--primary)]" />
        </div>
      </section>

      {/* MATCH HISTORY (GUESS WHO AM I) */}
      <section className="border border-[var(--border)] bg-[var(--card)]">
        <div className="p-4 border-b border-[var(--border)] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider">
              GUESS WHO AM I — MATCH HISTORY ({matchesTotal})
            </h2>
            <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5">
              Inspect live and completed matches, assigned Operators, and game
              logs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex border border-[var(--border)] bg-[var(--background)]">
              {(["all", "active", "ended"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setMatchStatus(st);
                    setMatchOffset(0);
                  }}
                  className={`px-2.5 h-9 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                    matchStatus === st
                      ? "bg-[var(--primary)]/15 text-[var(--primary)]"
                      : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
              <input
                type="text"
                value={matchSearch}
                onChange={(e) => {
                  setMatchSearch(e.target.value);
                  setMatchOffset(0);
                }}
                placeholder="Room, player, or Operator..."
                className="w-full h-9 pl-8 pr-3 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)]"
              />
            </div>
          </div>
        </div>

        {matchesLoading && matches.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--muted-foreground)]">
            Loading matches...
          </div>
        ) : matches.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--muted-foreground)]">
            No matches found.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {matches.map((m) => (
              <div
                key={m.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-[var(--primary)]">
                      {m.roomCode || "CLOSED"}
                    </span>
                    <span className="text-xs font-semibold truncate">
                      {m.roomName || "Unnamed Room"}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-bold uppercase border ${
                        m.status === "active"
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                          : "border-[var(--border)] text-[var(--muted-foreground)]"
                      }`}
                    >
                      {m.status}
                    </span>
                    <span className="text-[11px] text-[var(--muted-foreground)] tabular-nums">
                      Turn {m.turnNumber} · {formatDuration(m.startedAt, m.endedAt)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap text-[11px] text-[var(--muted-foreground)]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDateTime(m.startedAt)}
                    </span>
                    <span>·</span>
                    <span>
                      {m.playerCount} players ({m.solvedCount} solved,{" "}
                      {m.eliminatedCount} eliminated)
                    </span>
                  </div>

                  {m.players.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      {m.players.map((p) => (
                        <span
                          key={p.userId}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-[var(--border)] bg-[var(--background)] text-[10px]"
                          title={`${p.globalName || p.username} → ${p.operator.name}`}
                        >
                          <img
                            src={resolveAssetUrl(p.operator.imageUrl) ?? ""}
                            alt={p.operator.name}
                            className="h-4 w-4 object-cover border border-[var(--border)]"
                          />
                          <span className="font-semibold">
                            {p.globalName || p.username}
                          </span>
                          <span className="text-[var(--muted-foreground)]">
                            ({p.operator.name})
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {m.roomStillOpen && m.roomCode && (
                    <Link href={`/guess-who-am-i/${m.roomCode}`}>
                      <Button variant="outline" size="sm">
                        ROOM
                      </Button>
                    </Link>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void openMatchDetail(m.id)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    INSPECT
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {matchesTotal > MATCHES_PER_PAGE && (
          <div className="px-4 py-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
            <span className="text-[var(--muted-foreground)] tabular-nums">
              Showing {matchOffset + 1}–
              {Math.min(matchOffset + MATCHES_PER_PAGE, matchesTotal)} of{" "}
              {matchesTotal}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                disabled={matchOffset === 0 || matchesLoading}
                onClick={() =>
                  setMatchOffset((o) => Math.max(0, o - MATCHES_PER_PAGE))
                }
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                PREV
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={
                  matchOffset + MATCHES_PER_PAGE >= matchesTotal ||
                  matchesLoading
                }
                onClick={() => setMatchOffset((o) => o + MATCHES_PER_PAGE)}
              >
                NEXT
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* ACTIVE ROOMS */}
      <section className="border border-[var(--border)] bg-[var(--card)]">
        <div className="p-4 border-b border-[var(--border)] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider">
              ACTIVE ROOMS ({overview?.rooms.length ?? 0})
            </h2>
            <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5">
              Monitor live rooms or force-close stuck lobbies.
            </p>
          </div>
          <Link
            href="/guess-who-am-i"
            className="text-[11px] text-[var(--primary)] hover:underline inline-flex items-center gap-1"
          >
            ROOMS PAGE
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>

        {!overview || overview.rooms.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--muted-foreground)]">
            No active rooms right now.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {overview.rooms.map((room) => (
              <div
                key={room.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-[var(--primary)]">
                      {room.code}
                    </span>
                    <span className="text-xs font-semibold truncate">
                      {room.name}
                    </span>
                    <span className="px-1.5 py-0.5 text-[10px] uppercase border border-[var(--border)] text-[var(--muted-foreground)]">
                      {room.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--muted-foreground)]">
                    Host: {room.hostName} · {room.playerCount}/{room.maxPlayers}{" "}
                    players
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link href={`/guess-who-am-i/${room.code}`}>
                    <Button variant="outline" size="sm">
                      OPEN
                    </Button>
                  </Link>
                  <Button
                    variant="danger"
                    size="sm"
                    disabled={closingRoomId === room.id}
                    onClick={() => void handleCloseRoom(room)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {closingRoomId === room.id ? "CLOSING..." : "CLOSE"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* USERS & ROLES (SUPER ADMIN ONLY) */}
      {isSuperAdmin && (
        <section className="border border-[var(--border)] bg-[var(--card)]">
          <div className="p-4 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider">
                USERS &amp; ROLES ({filteredUsers.length})
              </h2>
              <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5">
                Assign roles across Kal&apos;site accounts.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user or Discord ID..."
                className="w-full h-9 pl-8 pr-3 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)]"
              />
            </div>
          </div>

          {loading && usersList.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--muted-foreground)]">
              Loading users...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--muted-foreground)]">
              No matching users found.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {filteredUsers.map((u) => {
                const isSelf = u.id === user.id;
                return (
                  <div
                    key={u.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {u.avatar ? (
                        <img
                          src={u.avatar}
                          alt={u.globalName || u.username}
                          className="h-9 w-9 border border-[var(--border)] object-cover shrink-0"
                        />
                      ) : (
                        <div className="h-9 w-9 border border-[var(--border)] bg-[var(--background)] flex items-center justify-center text-xs font-bold text-[var(--primary)] shrink-0">
                          {(u.globalName || u.username)
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold truncate">
                            {u.globalName || u.username}
                          </span>
                          <span className="text-[11px] text-[var(--muted-foreground)]">
                            @{u.username}
                          </span>
                          {isSelf && (
                            <span className="px-1.5 py-0.5 text-[10px] border border-[var(--primary)]/50 bg-[var(--primary)]/10 text-[var(--primary)]">
                              YOU
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-[var(--muted-foreground)] truncate mt-0.5">
                          ID: {u.discordId}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:shrink-0">
                      <select
                        aria-label={`Role for ${u.username}`}
                        value={u.roleId}
                        disabled={isSelf || updatingUserId === u.id}
                        onChange={(e) => void handleRoleChange(u, e.target.value)}
                        className="h-9 px-2.5 w-full sm:w-48 bg-[var(--input)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)] disabled:opacity-50"
                      >
                        {rolesList.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* MATCH DETAIL MODAL */}
      {selectedMatchId && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6"
          onClick={() => setSelectedMatchId(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[85vh] border border-[var(--border)] bg-[var(--card)] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-[var(--primary)]">
                    {matchDetail?.roomCode || "MATCH"}
                  </span>
                  <span className="text-xs font-bold truncate">
                    {matchDetail?.roomName || "Match Details"}
                  </span>
                  {matchDetail && (
                    <span className="px-1.5 py-0.5 text-[10px] uppercase border border-[var(--border)] text-[var(--muted-foreground)]">
                      {matchDetail.status}
                    </span>
                  )}
                </div>
                {matchDetail && (
                  <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5">
                    Started {formatDateTime(matchDetail.startedAt)} · Turn{" "}
                    {matchDetail.turnNumber} ·{" "}
                    {formatDuration(matchDetail.startedAt, matchDetail.endedAt)}
                  </p>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedMatchId(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {matchDetailLoading || !matchDetail ? (
              <div className="p-10 text-center text-xs text-[var(--muted-foreground)]">
                Loading match details...
              </div>
            ) : (
              <div className="overflow-y-auto p-4 space-y-5">
                {/* PLAYERS */}
                <div className="space-y-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                    PLAYERS &amp; ASSIGNED OPERATORS ({matchDetail.players.length})
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {matchDetail.players.map((p) => {
                      const outcome = p.guessedAt
                        ? "SOLVED"
                        : p.eliminatedAt
                          ? "ELIMINATED"
                          : "PLAYING";
                      return (
                        <div
                          key={p.userId}
                          className="border border-[var(--border)] bg-[var(--background)] p-3 flex items-center gap-3"
                        >
                          <img
                            src={resolveAssetUrl(p.operator.imageUrl) ?? ""}
                            alt={p.operator.name}
                            className="h-11 w-11 border border-[var(--border)] object-cover shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold truncate">
                                {p.globalName || p.username}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 text-[10px] font-bold uppercase border shrink-0 ${
                                  outcome === "SOLVED"
                                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                                    : outcome === "ELIMINATED"
                                      ? "border-rose-500/40 bg-rose-500/10 text-rose-400"
                                      : "border-[var(--border)] text-[var(--muted-foreground)]"
                                }`}
                              >
                                {outcome}
                              </span>
                            </div>
                            <p className="text-[11px] text-[var(--muted-foreground)] truncate mt-0.5">
                              {p.operator.name} · {p.operator.rarity}★{" "}
                              {p.operator.operatorClass}
                            </p>
                            <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5">
                              Lives left: {p.livesRemaining}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* EVENT LOG */}
                <div className="space-y-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                    MATCH LOG ({matchDetail.events.length})
                  </h3>
                  {matchDetail.events.length === 0 ? (
                    <div className="border border-[var(--border)] bg-[var(--background)] p-4 text-xs text-[var(--muted-foreground)]">
                      No events recorded for this match.
                    </div>
                  ) : (
                    <div className="border border-[var(--border)] bg-[var(--background)] divide-y divide-[var(--border)] max-h-72 overflow-y-auto">
                      {matchDetail.events.map((ev) => (
                        <div
                          key={ev.id}
                          className="px-3 py-2 text-xs flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-1.5 py-0.5 text-[9px] uppercase tracking-wider border border-[var(--border)] text-[var(--muted-foreground)]">
                                {ev.eventType}
                              </span>
                              <span className="font-semibold text-[var(--foreground)]">
                                {ev.username}
                              </span>
                            </div>
                            <p className="text-[11px] text-[var(--muted-foreground)] break-words">
                              {ev.text}
                            </p>
                          </div>
                          <span className="text-[10px] text-[var(--muted-foreground)] tabular-nums shrink-0">
                            {new Date(ev.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                              second: "2-digit",
                            })}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
