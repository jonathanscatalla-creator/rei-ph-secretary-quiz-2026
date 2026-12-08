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
  LayoutGrid,
  Lock,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Users,
} from "lucide-react";

const RANK_LABELS = ["1st", "2nd", "3rd"] as const;

export default function ParticipantPage() {
  const {
    state,
    isLoaded,
    refreshState,
    joinSession,
    submitMoveRanking,
    sendHeartbeat,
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

  // Per-move draft ranking: ordered list of selected OptionIds (length 0..3)
  const [draftOrder, setDraftOrder] = useState<OptionId[]>([]);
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
      setDraftOrder([]);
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
    setDraftOrder([]);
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

  const handleToggleOptionRank = (optionId: OptionId) => {
    if (lockedRankingForActiveMove || isLockingMove) return;
    setDraftOrder((prev) => {
      if (prev.includes(optionId)) {
        return prev.filter((id) => id !== optionId);
      }
      if (prev.length >= 3) return prev;
      return [...prev, optionId];
    });
  };

  const handleLockInMove = async () => {
    if (!currentParticipant || !activeMove || draftOrder.length !== 3) return;
    setIsLockingMove(true);
    try {
      await submitMoveRanking(
        currentParticipant.id,
        activeMove.number,
        draftOrder as MoveRanking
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
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface border border-line px-2.5 py-1 text-[11px] font-semibold text-ink shrink-0">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Live
        </span>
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

  // SCREENS 1–5 (The Five Moves — Mandatory Tap-to-Rank All 3)
  if (activeMove) {
    const activeOrder: OptionId[] = lockedRankingForActiveMove
      ? [...lockedRankingForActiveMove]
      : draftOrder;
    const isLocked = Boolean(lockedRankingForActiveMove);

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
              {!isLocked && draftOrder.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setDraftOrder([])}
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
                : "Tap all 3 options in order of instinct (1st → 2nd → 3rd):"}
            </p>
            <span className="text-xs font-mono font-bold text-ink tabular-nums">
              {activeOrder.length} / 3
            </span>
          </div>

          {/* Three Identical Neutral Option Cards */}
          <div className="space-y-3" role="group" aria-label="Move options">
            {activeMove.options.map((opt) => {
              const rankIdx = activeOrder.indexOf(opt.id);
              const isRanked = rankIdx !== -1;

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => handleToggleOptionRank(opt.id)}
                  id={`option-card-${opt.id}`}
                  className={`w-full text-left rounded-2xl border p-4 sm:p-5 transition-all duration-150 ${
                    isLocked
                      ? "bg-surface/90 border-line cursor-default"
                      : isRanked
                        ? "bg-surface border-ink shadow-card"
                        : "bg-surface border-line hover:border-ink/40 active:scale-[0.99]"
                  }`}
                >
                  <div className="flex items-start gap-3.5">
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

                    {/* Rank Pill */}
                    <div className="shrink-0 flex flex-col items-end justify-center pt-0.5">
                      {isRanked ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-xs font-bold text-white tabular-nums animate-pop-in">
                          {RANK_LABELS[rankIdx]}
                        </span>
                      ) : (
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-line text-[11px] font-semibold text-ink-muted">
                          —
                        </span>
                      )}
                    </div>
                  </div>
                </button>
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
                disabled={draftOrder.length !== 3 || isLockingMove}
                onClick={() => void handleLockInMove()}
                className="btn-primary w-full py-4 text-base"
                id="lock-in-move-btn"
              >
                <CheckCircle2 className="h-5 w-5" />
                <span>
                  {isLockingMove
                    ? "Locking in…"
                    : draftOrder.length === 3
                      ? "Lock In My Move"
                      : `Rank all 3 options to lock in (${draftOrder.length}/3)`}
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
