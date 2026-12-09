"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  getMoveForPhase,
  LOBBY_COPY,
  MAX_CONCURRENT_PARTICIPANTS,
  MoveRanking,
  OptionId,
  Organization,
  ORGANIZATIONS,
} from "@/lib/quiz-data";
import {
  clearSavedParticipantId,
  getSavedParticipantId,
  useQuizSession,
} from "@/lib/session-store";
import {
  computeCabinetDistribution,
  scoreParticipant,
} from "@/lib/scoring";
import { MoveIllustration } from "@/components/MoveIllustration";
import {
  CabinetDistributionBar,
  CabinetMemberCard,
  GroupVoicesBarGraph,
  PersonalHeroScoreCard,
} from "@/components/ScoreboardComponents";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  GripVertical,
  LayoutGrid,
  Lock,
  LogOut,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Users,
} from "lucide-react";

type RankValue = 1 | 2 | 3;
type RankMap = Record<OptionId, RankValue | null>;

const ALL_OPTION_IDS: OptionId[] = ["A", "B", "C"];
const EMPTY_RANK_MAP: RankMap = { A: null, B: null, C: null };
const RANK_LABELS: Record<RankValue, string> = { 1: "1st", 2: "2nd", 3: "3rd" };

function autoCompleteThirdRank(map: RankMap): RankMap {
  const assigned = ALL_OPTION_IDS.filter((id) => map[id] !== null);
  if (assigned.length !== 2) return map;
  const unassigned = ALL_OPTION_IDS.find((id) => map[id] === null);
  if (!unassigned) return map;
  const used = new Set(assigned.map((id) => map[id]));
  const remaining = ([1, 2, 3] as RankValue[]).find((r) => !used.has(r));
  if (!remaining) return map;
  return { ...map, [unassigned]: remaining };
}

function rankMapToMoveRanking(map: RankMap): MoveRanking | null {
  const first = ALL_OPTION_IDS.find((id) => map[id] === 1);
  const second = ALL_OPTION_IDS.find((id) => map[id] === 2);
  const third = ALL_OPTION_IDS.find((id) => map[id] === 3);
  if (!first || !second || !third) return null;
  return [first, second, third];
}

export default function ParticipantPage() {
  const {
    state,
    isLoaded,
    backend,
    refreshState,
    joinSession,
    submitMoveRanking,
    sendHeartbeat,
    freeSlot,
    heartbeatIntervalMs,
  } = useQuizSession();

  const [participantId, setParticipantId] = useState<string | null>(null);
  const [nickname, setNickname] = useState("");
  const [organization, setOrganization] = useState<Organization>(
    ORGANIZATIONS[0]
  );
  const [joinError, setJoinError] = useState<string | null>(null);
  const [isFullBlocked, setIsFullBlocked] = useState(false);
  const [isSubmittingJoin, setIsSubmittingJoin] = useState(false);

  // Per-move ranking state: supports drag-to-reorder, dropdown selection, and auto-completing 3rd rank
  const [cardOrder, setCardOrder] = useState<OptionId[]>(["A", "B", "C"]);
  const [rankMap, setRankMap] = useState<RankMap>(EMPTY_RANK_MAP);
  const [draggedOptionId, setDraggedOptionId] = useState<OptionId | null>(null);
  const [dragOverOptionId, setDragOverOptionId] = useState<OptionId | null>(
    null
  );
  const [isLockingMove, setIsLockingMove] = useState(false);

  // Collapsible full cabinet scoreboard on Screen 6
  const [showFullScoreboard, setShowFullScoreboard] = useState(false);
  const [cabinetView, setCabinetView] = useState<"graph" | "individual">(
    "graph"
  );

  // Restore saved participantId from localStorage on mount
  useEffect(() => {
    const saved = getSavedParticipantId();
    if (saved) {
      setParticipantId(saved);
    }
  }, []);

  const currentParticipant = useMemo(() => {
    if (!participantId) return null;
    return state.participants.find((p) => p.id === participantId) ?? null;
  }, [participantId, state.participants]);

  // If the host reset the session or freed this participant's slot, return to sign-in
  useEffect(() => {
    if (!isLoaded) return;
    if (participantId && !currentParticipant) {
      clearSavedParticipantId();
      setParticipantId(null);
      setCardOrder(["A", "B", "C"]);
      setRankMap(EMPTY_RANK_MAP);
    }
  }, [isLoaded, participantId, currentParticipant]);

  // 15-second presence heartbeat while sworn in
  useEffect(() => {
    if (!currentParticipant) return;
    const id = currentParticipant.id;
    const timer = window.setInterval(() => {
      void sendHeartbeat(id);
    }, heartbeatIntervalMs);
    return () => window.clearInterval(timer);
  }, [currentParticipant, sendHeartbeat, heartbeatIntervalMs]);

  const activeMove = useMemo(
    () => getMoveForPhase(state.phase),
    [state.phase]
  );

  // Reset draft ranking whenever active move changes
  useEffect(() => {
    setCardOrder(["A", "B", "C"]);
    setRankMap(EMPTY_RANK_MAP);
    setDraggedOptionId(null);
    setDragOverOptionId(null);
    setIsLockingMove(false);
  }, [state.phase]);

  const lockedRankingForActiveMove = useMemo(() => {
    if (!currentParticipant || !activeMove) return null;
    return currentParticipant.rankings[activeMove.number] ?? null;
  }, [currentParticipant, activeMove]);

  const seatsFullForNewUser =
    !currentParticipant &&
    state.participants.length >= MAX_CONCURRENT_PARTICIPANTS;

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError(null);
    if (!nickname.trim()) {
      setJoinError("Please enter your nickname to take the oath.");
      return;
    }

    setIsSubmittingJoin(true);
    try {
      const res = await joinSession({
        id: participantId ?? undefined,
        nickname: nickname.trim(),
        organization,
      });

      if (res.status === "full") {
        setIsFullBlocked(true);
      } else if (res.status === "error") {
        setJoinError(res.message ?? "Unable to join right now. Please try again.");
      } else if (res.participant) {
        setIsFullBlocked(false);
        setParticipantId(res.participant.id);
      }
    } finally {
      setIsSubmittingJoin(false);
    }
  };

  const handleCheckAvailability = async () => {
    await refreshState();
    setIsFullBlocked(false);
  };

  const handleResetRank = () => {
    setCardOrder(["A", "B", "C"]);
    setRankMap(EMPTY_RANK_MAP);
    setDraggedOptionId(null);
    setDragOverOptionId(null);
  };

  // Dropdown selection: assigns 1st/2nd/3rd, swaps if taken, auto-ranks the 3rd when 2 are ranked
  const handleSelectRank = (optionId: OptionId, value: RankValue | null) => {
    if (lockedRankingForActiveMove || isLockingMove) return;
    setRankMap((prev) => {
      const next: RankMap = { ...prev };
      const previousRank = prev[optionId];

      if (value === null) {
        next[optionId] = null;
        return next;
      }

      const existingHolder = ALL_OPTION_IDS.find(
        (id) => id !== optionId && prev[id] === value
      );
      next[optionId] = value;
      if (existingHolder) {
        next[existingHolder] = previousRank;
      }

      return autoCompleteThirdRank(next);
    });
  };

  // Drag-and-drop reorder: moves dragged card to target slot and ranks 1st/2nd/3rd top-to-bottom
  const applyReorder = (sourceId: OptionId, targetId: OptionId) => {
    if (lockedRankingForActiveMove || isLockingMove) return;
    const next = [...cardOrder];
    const fromIdx = next.indexOf(sourceId);
    const toIdx = next.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    if (fromIdx !== toIdx) {
      next.splice(fromIdx, 1);
      next.splice(toIdx, 0, sourceId);
    }
    setCardOrder(next);
    setRankMap({
      [next[0]]: 1,
      [next[1]]: 2,
      [next[2]]: 3,
    } as RankMap);
  };

  // Tap card body: assigns next lowest unused rank (and auto-ranks 3rd once 2 are chosen)
  const handleCardTap = (optionId: OptionId) => {
    if (lockedRankingForActiveMove || isLockingMove) return;
    setRankMap((prev) => {
      if (prev[optionId] !== null) return prev;
      const used = new Set(ALL_OPTION_IDS.map((id) => prev[id]).filter(Boolean));
      const nextAvailable = ([1, 2, 3] as RankValue[]).find(
        (r) => !used.has(r)
      );
      if (!nextAvailable) return prev;
      return autoCompleteThirdRank({ ...prev, [optionId]: nextAvailable });
    });
  };

  const completedRanking = useMemo(
    () => rankMapToMoveRanking(rankMap),
    [rankMap]
  );

  const rankedCount = useMemo(
    () => ALL_OPTION_IDS.filter((id) => rankMap[id] !== null).length,
    [rankMap]
  );

  const handleLockInMove = async () => {
    if (!currentParticipant || !activeMove || !completedRanking) return;
    setIsLockingMove(true);
    try {
      await submitMoveRanking(
        currentParticipant.id,
        activeMove.number,
        completedRanking
      );
    } finally {
      setIsLockingMove(false);
    }
  };

  const distribution = useMemo(
    () => computeCabinetDistribution(state.participants),
    [state.participants]
  );

  const myProfile = useMemo(() => {
    if (!currentParticipant) return null;
    return scoreParticipant(currentParticipant);
  }, [currentParticipant]);

  if (!isLoaded) {
    return (
      <main className="min-h-dvh flex items-center justify-center px-4">
        <div className="flex items-center gap-3 text-sm font-medium text-ink-muted">
          <RefreshCw className="h-4 w-4 animate-spin" />
          <span>Connecting to live session…</span>
        </div>
      </main>
    );
  }

  // 21st user blocked: Session Full screen
  if (seatsFullForNewUser || isFullBlocked) {
    return (
      <main className="min-h-dvh flex flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-md surface-card p-6 sm:p-8 text-center animate-fade-up">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas border border-line text-ink">
            <Users className="h-6 w-6" />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-1">
            REI Philippines · Live Session
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-ink">
            Session Full ({MAX_CONCURRENT_PARTICIPANTS} /{" "}
            {MAX_CONCURRENT_PARTICIPANTS} Seats Active)
          </h1>
          <p className="mt-3 text-sm text-ink-muted leading-relaxed">
            All {MAX_CONCURRENT_PARTICIPANTS} Cabinet seats are currently
            occupied. If someone joined twice or dropped off, please message the
            online host in <strong>Zoom chat</strong> so they can free a seat
            for you.
          </p>
          <button
            type="button"
            onClick={() => void handleCheckAvailability()}
            className="btn-primary w-full mt-6"
            id="check-availability-btn"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Check Availability Again</span>
          </button>
        </div>
      </main>
    );
  }

  // Sign-In Screen (Screen 0 — not yet joined)
  if (!currentParticipant) {
    return (
      <main className="min-h-dvh flex flex-col items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-md animate-fade-up">
          <header className="text-center mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-muted mb-2">
              REI Philippines Steering Committee
            </p>
            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-ink leading-tight">
              {LOBBY_COPY.headline}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-ink-muted leading-relaxed">
              {LOBBY_COPY.subhead}
            </p>
          </header>

          <form
            onSubmit={handleJoinSubmit}
            className="surface-card p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-center justify-between text-xs text-ink-muted pb-3 border-b border-line">
              <span className="font-semibold text-ink">Cabinet Swearing-In</span>
              <span className="font-mono font-semibold tabular-nums">
                Seats: {state.participants.length} / {MAX_CONCURRENT_PARTICIPANTS}
              </span>
            </div>

            {/* Field 1: Nickname */}
            <div>
              <label
                htmlFor="participant-nickname"
                className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5"
              >
                Nickname <span className="text-brand-ochre">*</span>
              </label>
              <input
                id="participant-nickname"
                type="text"
                required
                maxLength={32}
                autoComplete="given-name"
                placeholder="e.g., Maya, Sec. Marco, Tala"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-full rounded-xl border border-line bg-canvas/50 px-3.5 py-3 text-base text-ink placeholder:text-ink-muted/60 focus:border-ink focus:bg-white focus:outline-none transition-colors"
              />
            </div>

            {/* Field 2: Organization */}
            <div>
              <label
                htmlFor="participant-org"
                className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5"
              >
                Organization
              </label>
              <select
                id="participant-org"
                value={organization}
                onChange={(e) => setOrganization(e.target.value as Organization)}
                className="w-full rounded-xl border border-line bg-canvas/50 px-3.5 py-3 text-base text-ink focus:border-ink focus:bg-white focus:outline-none transition-colors"
              >
                {ORGANIZATIONS.map((org) => (
                  <option key={org} value={org}>
                    {org}
                  </option>
                ))}
              </select>
            </div>

            {joinError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs font-medium text-amber-900"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{joinError}</span>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isSubmittingJoin || !nickname.trim()}
              className="btn-primary w-full py-3.5 text-base"
              id="take-oath-btn"
            >
              <span>
                {isSubmittingJoin
                  ? "Swearing you in…"
                  : "Take the Oath & Join"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <footer className="mt-6 text-center">
            <Link
              href="/host"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted/75 hover:text-ink transition-colors"
              id="facilitator-access-link"
            >
              <Lock className="h-3 w-3" />
              <span>Facilitator Access</span>
            </Link>
          </footer>
        </div>
      </main>
    );
  }

  const handleLeaveSession = async () => {
    const id = currentParticipant.id;
    clearSavedParticipantId();
    setParticipantId(null);
    setCardOrder(["A", "B", "C"]);
    setRankMap(EMPTY_RANK_MAP);
    await freeSlot(id);
  };

  // Signed-In Shell Header (minimal, zero spoiler)
  const renderTopBar = () => (
    <header className="sticky top-0 z-20 bg-canvas/90 backdrop-blur-md border-b border-line/80">
      <div className="mx-auto max-w-2xl px-4 py-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-heading text-sm font-bold text-ink truncate">
            Secretary {currentParticipant.nickname}
          </p>
          <p className="text-[11px] text-ink-muted truncate">
            {currentParticipant.organization}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              backend === "supabase"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-amber-50 text-amber-800 border-amber-200"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                backend === "supabase" ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {backend === "supabase" ? "Live" : "Local Demo"}
          </span>
          <button
            type="button"
            onClick={() => void handleLeaveSession()}
            title="Leave session and return to sign-in"
            className="inline-flex items-center gap-1 rounded-full bg-surface border border-line px-2.5 py-1 text-[11px] font-semibold text-ink-muted hover:text-ink transition-colors"
            id="leave-session-btn"
          >
            <LogOut className="h-3 w-3" />
            <span>Leave</span>
          </button>
          <Link
            href="/host"
            title="Facilitator Access"
            className="inline-flex items-center gap-1 rounded-full bg-surface border border-line px-2.5 py-1 text-[11px] font-semibold text-ink-muted hover:text-ink transition-colors"
            id="topbar-host-link"
          >
            <Lock className="h-3 w-3" />
            <span>Host</span>
          </Link>
          {state.phase !== "lobby" ? (
            <div className="rounded-lg bg-black px-1.5 py-0.5 shadow-sm border border-ink/10 shrink-0">
              <img
                src="/rei-ph-logo.jpg"
                alt="Responsible Energy Initiative Philippines"
                className="h-6 sm:h-7 w-auto object-contain block"
              />
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );

  // SCREEN 0 (Waiting in Lobby)
  if (state.phase === "lobby") {
    return (
      <div className="min-h-dvh flex flex-col">
        {renderTopBar()}
        <main className="flex-1 flex items-center justify-center px-4 py-10">
          <div className="w-full max-w-md surface-card p-6 sm:p-8 text-center animate-fade-up">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-canvas border border-line text-ink">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-ink leading-tight">
              You&apos;re sworn in, Secretary {currentParticipant.nickname}!
            </h1>
            <p className="mt-3 text-sm sm:text-base text-ink-muted leading-relaxed">
              Eyes on the main screen—waiting for the facilitator to start Move
              1...
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-canvas border border-line px-4 py-2 text-xs font-semibold text-ink">
              <Users className="h-3.5 w-3.5 text-ink-muted" />
              <span className="tabular-nums">
                Cabinet Assembled: {state.participants.length} /{" "}
                {MAX_CONCURRENT_PARTICIPANTS}
              </span>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // SCREENS 1–5 (The Five Moves — Drag-to-Reorder or Rank Dropdown)
  if (activeMove) {
    const isLocked = Boolean(lockedRankingForActiveMove);
    const displayOrder: OptionId[] = lockedRankingForActiveMove
      ? [...lockedRankingForActiveMove]
      : cardOrder;

    const getDisplayedRank = (optId: OptionId): RankValue | null => {
      if (lockedRankingForActiveMove) {
        const idx = lockedRankingForActiveMove.indexOf(optId);
        return idx === -1 ? null : ((idx + 1) as RankValue);
      }
      return rankMap[optId];
    };

    const currentRankedCount = isLocked ? 3 : rankedCount;

    return (
      <div className="min-h-dvh flex flex-col">
        {renderTopBar()}
        <main className="flex-1 mx-auto w-full max-w-2xl px-4 py-5 sm:py-7 pb-10 animate-fade-up">
          {/* Move Header */}
          <div className="mb-4">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                {activeMove.eyebrow}
              </span>
              {!isLocked && rankedCount > 0 ? (
                <button
                  type="button"
                  onClick={handleResetRank}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-ink transition-colors"
                  id="reset-rank-btn"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Rank
                </button>
              ) : null}
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-ink leading-tight">
              {activeMove.title}
            </h1>
          </div>

          {/* Editorial Illustration + Prompt */}
          <div className="surface-card p-4 sm:p-5 mb-5">
            <div className="mb-3.5 overflow-hidden rounded-xl border border-line/70">
              <MoveIllustration
                moveNumber={activeMove.number}
                className="w-full h-36 sm:h-44 object-cover"
              />
            </div>
            <p className="text-sm sm:text-base text-ink leading-relaxed font-medium">
              {activeMove.prompt}
            </p>
          </div>

          {/* Ranking Instruction Bar (Strict No-Spoiler: identical neutral styling) */}
          <div className="flex items-center justify-between gap-2 mb-3 px-0.5">
            <p className="text-xs font-semibold text-ink-muted">
              {isLocked
                ? "Your final order for this move:"
                : "Drag cards to order, or pick 1st / 2nd / 3rd (ranking 2 auto-fills the 3rd):"}
            </p>
            <span className="text-xs font-mono font-bold text-ink tabular-nums shrink-0">
              {currentRankedCount} / 3
            </span>
          </div>

          {/* Three Identical Neutral Option Cards (Draggable + Rank Dropdown) */}
          <div className="space-y-3" role="group" aria-label="Move options">
            {displayOrder.map((optId) => {
              const opt = activeMove.options.find((o) => o.id === optId);
              if (!opt) return null;
              const rank = getDisplayedRank(opt.id);
              const isRanked = rank !== null;
              const isDragging = draggedOptionId === opt.id;
              const isDropTarget =
                dragOverOptionId === opt.id && draggedOptionId !== opt.id;

              return (
                <div
                  key={opt.id}
                  data-option-card={opt.id}
                  id={`option-card-${opt.id}`}
                  draggable={!isLocked}
                  onDragStart={(e) => {
                    if (isLocked) return;
                    setDraggedOptionId(opt.id);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", opt.id);
                  }}
                  onDragOver={(e) => {
                    if (isLocked) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (dragOverOptionId !== opt.id) {
                      setDragOverOptionId(opt.id);
                    }
                  }}
                  onDragLeave={() => {
                    if (dragOverOptionId === opt.id) {
                      setDragOverOptionId(null);
                    }
                  }}
                  onDrop={(e) => {
                    if (isLocked) return;
                    e.preventDefault();
                    const source =
                      (e.dataTransfer.getData("text/plain") as OptionId) ||
                      draggedOptionId;
                    if (source && ALL_OPTION_IDS.includes(source)) {
                      applyReorder(source, opt.id);
                    }
                    setDraggedOptionId(null);
                    setDragOverOptionId(null);
                  }}
                  onDragEnd={() => {
                    setDraggedOptionId(null);
                    setDragOverOptionId(null);
                  }}
                  onClick={() => handleCardTap(opt.id)}
                  className={`w-full text-left rounded-2xl border p-3.5 sm:p-4 transition-all duration-150 select-none ${
                    isLocked
                      ? "bg-surface/90 border-line cursor-default"
                      : isDropTarget
                        ? "bg-canvas border-ink border-dashed shadow-card"
                        : isDragging
                          ? "bg-surface border-ink/40 opacity-60 scale-[0.99]"
                          : isRanked
                            ? "bg-surface border-ink shadow-card cursor-grab active:cursor-grabbing"
                            : "bg-surface border-line hover:border-ink/40 cursor-grab active:cursor-grabbing"
                  }`}
                >
                  <div className="flex items-start gap-2.5 sm:gap-3">
                    {/* Drag Handle (supports touch drag on mobile) */}
                    {!isLocked ? (
                      <div
                        className="pt-2 text-ink-muted/60 hover:text-ink touch-none shrink-0"
                        title="Drag to reorder"
                        aria-hidden="true"
                        onTouchStart={(e) => {
                          e.stopPropagation();
                          setDraggedOptionId(opt.id);
                        }}
                        onTouchMove={(e) => {
                          if (!draggedOptionId) return;
                          const touch = e.touches[0];
                          if (!touch) return;
                          const el = document.elementFromPoint(
                            touch.clientX,
                            touch.clientY
                          );
                          const cardEl = el?.closest<HTMLElement>(
                            "[data-option-card]"
                          );
                          const targetId = cardEl?.dataset.optionCard as
                            | OptionId
                            | undefined;
                          if (targetId && targetId !== dragOverOptionId) {
                            setDragOverOptionId(targetId);
                          }
                        }}
                        onTouchEnd={() => {
                          if (draggedOptionId && dragOverOptionId) {
                            applyReorder(draggedOptionId, dragOverOptionId);
                          }
                          setDraggedOptionId(null);
                          setDragOverOptionId(null);
                        }}
                      >
                        <GripVertical className="h-4 w-4" />
                      </div>
                    ) : null}

                    {/* Neutral Option Letter Badge */}
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-heading text-base font-extrabold transition-colors ${
                        isRanked
                          ? "bg-ink text-white"
                          : "bg-canvas text-ink border border-line"
                      }`}
                    >
                      {opt.id}
                    </span>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm sm:text-[15px] text-ink leading-relaxed">
                        {opt.text}
                      </p>
                    </div>

                    {/* Rank Dropdown / Locked Rank Badge */}
                    <div
                      className="shrink-0 pt-0.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isLocked ? (
                        rank ? (
                          <span className="inline-flex items-center rounded-full bg-ink px-2.5 py-1 text-xs font-bold text-white tabular-nums">
                            {RANK_LABELS[rank]}
                          </span>
                        ) : null
                      ) : (
                        <select
                          aria-label={`Rank for Option ${opt.id}`}
                          id={`rank-select-${opt.id}`}
                          value={rank ?? ""}
                          onChange={(e) => {
                            const raw = e.target.value;
                            handleSelectRank(
                              opt.id,
                              raw ? (Number(raw) as RankValue) : null
                            );
                          }}
                          className={`rounded-xl border px-2.5 py-1.5 text-xs font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-ink/20 transition-colors cursor-pointer ${
                            isRanked
                              ? "bg-ink text-white border-ink"
                              : "bg-canvas text-ink border-line hover:border-ink/40"
                          }`}
                        >
                          <option value="" className="bg-white text-ink">
                            Rank…
                          </option>
                          <option value="1" className="bg-white text-ink">
                            1st
                          </option>
                          <option value="2" className="bg-white text-ink">
                            2nd
                          </option>
                          <option value="3" className="bg-white text-ink">
                            3rd
                          </option>
                        </select>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Lock In Action / Locked Confirmation */}
          <div className="mt-6">
            {isLocked ? (
              <div
                className="surface-card p-4 sm:p-5 flex items-center gap-3.5 bg-canvas/80 border-ink/20 animate-pop-in"
                role="status"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink text-white">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-heading text-base font-bold text-ink">
                    Move locked! Waiting for the rest of the Cabinet...
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Your screen will advance automatically when the facilitator
                    starts the next move.
                  </p>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={!completedRanking || isLockingMove}
                onClick={() => void handleLockInMove()}
                className="btn-primary w-full py-4 text-base"
                id="lock-in-move-btn"
              >
                <CheckCircle2 className="h-5 w-5" />
                <span>
                  {isLockingMove
                    ? "Locking in…"
                    : completedRanking
                      ? "Lock In My Move"
                      : `Rank 2 options to complete (${rankedCount}/3)`}
                </span>
              </button>
            )}
          </div>
        </main>
      </div>
    );
  }

  // SCREEN 6 (FINALE): THE CABINET SCOREBOARD REVEAL
  return (
    <div className="min-h-dvh flex flex-col">
      {renderTopBar()}
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-6 sm:py-8 space-y-6 pb-12">
        <header className="text-center animate-fade-up">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-teal mb-1.5">
            Term Complete · The Reveal
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-ink">
            The Cabinet Scoreboard
          </h1>
          <p className="mt-2 text-sm text-ink-muted max-w-xl mx-auto">
            Every decision you ranked reflected one of the Three Horizons
            voices: <strong>H1 Stability</strong>,{" "}
            <strong>H2 Transition</strong>, and{" "}
            <strong>H3 Transformation</strong>.
          </p>
        </header>

        {/* Pinned Personalized Hero Card */}
        {myProfile ? <PersonalHeroScoreCard profile={myProfile} /> : null}

        {/* Collapsible Full Cabinet Scoreboard */}
        <section className="space-y-4">
          <button
            type="button"
            onClick={() => setShowFullScoreboard((prev) => !prev)}
            className="w-full surface-card px-5 py-4 flex items-center justify-between gap-3 hover:border-ink/30 transition-colors"
            id="toggle-full-scoreboard-btn"
          >
            <div className="flex items-center gap-2.5 text-left">
              <Users className="h-5 w-5 text-ink" />
              <div>
                <p className="font-heading text-base font-bold text-ink">
                  View Full Cabinet Scoreboard
                </p>
                <p className="text-xs text-ink-muted">
                  See how all {state.participants.length} Cabinet members scored
                  across the room
                </p>
              </div>
            </div>
            {showFullScoreboard ? (
              <ChevronUp className="h-5 w-5 text-ink-muted shrink-0" />
            ) : (
              <ChevronDown className="h-5 w-5 text-ink-muted shrink-0" />
            )}
          </button>

          {showFullScoreboard ? (
            <div className="space-y-4 animate-fade-up">
              {/* Toggle: Group Bar Graph vs. Individual Scores */}
              <div className="flex justify-center">
                <div
                  className="inline-flex items-center rounded-xl bg-surface border border-line p-1 shadow-sm"
                  role="tablist"
                  aria-label="Cabinet scoreboard view"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={cabinetView === "graph"}
                    onClick={() => setCabinetView("graph")}
                    id="participant-view-graph-btn"
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                      cabinetView === "graph"
                        ? "bg-ink text-white"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    <span>Group Bar Graph</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={cabinetView === "individual"}
                    onClick={() => setCabinetView("individual")}
                    id="participant-view-individual-btn"
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                      cabinetView === "individual"
                        ? "bg-ink text-white"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span>Individual Scores</span>
                  </button>
                </div>
              </div>

              {cabinetView === "graph" ? (
                <GroupVoicesBarGraph distribution={distribution} />
              ) : (
                <div className="space-y-4">
                  <CabinetDistributionBar distribution={distribution} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {distribution.profiles.map((profile) => (
                      <CabinetMemberCard
                        key={profile.participant.id}
                        profile={profile}
                        highlightSelf={
                          profile.participant.id === currentParticipant.id
                        }
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </section>

        <footer className="text-center pt-2 text-xs text-ink-muted flex items-center justify-center gap-1.5">
          <Check className="h-3.5 w-3.5 text-brand-teal" />
          <span>REI Philippines Steering Committee · Session Complete</span>
        </footer>
      </main>
    </div>
  );
}
