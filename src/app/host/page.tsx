"use client";

import React, { useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  DEFAULT_HOST_PIN,
  getMoveForPhase,
  getPhaseIndex,
  LOBBY_COPY,
  MAX_CONCURRENT_PARTICIPANTS,
  ParticipantRecord,
  PHASE_ORDER,
} from "@/lib/quiz-data";
import { useQuizSession } from "@/lib/session-store";
import {
  buildScoreboardCsv,
  buildScoreboardJson,
  buildSpotlightSpeakerOrder,
  computeCabinetDistribution,
  VOICE_META,
} from "@/lib/scoring";
import { MoveIllustration } from "@/components/MoveIllustration";
import {
  CompactCabinetMemberCard,
  CompactCabinetSummaryStrip,
  GroupVoicesBarGraph,
  VoiceBadge,
} from "@/components/ScoreboardComponents";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FastForward,
  KeyRound,
  LayoutGrid,
  Lock,
  Mic,
  Radio,
  RotateCcw,
  Sparkles,
  Users,
  X,
} from "lucide-react";

const HOST_AUTH_SESSION_KEY = "rei_secretary_host_unlocked_v1";

function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function isParticipantOnline(p: ParticipantRecord, nowMs: number): boolean {
  if (p.id.startsWith("demo-")) return true;
  const lastSeen = new Date(p.lastSeenAt).getTime();
  return nowMs - lastSeen < 45_000;
}

export default function HostPresenterPage() {
  const {
    state,
    isLoaded,
    backend,
    setPhase,
    goNextPhase,
    goPrevPhase,
    freeSlot,
    seedDemoCabinet,
    resetSession,
  } = useQuizSession();

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);

  const [joinUrl, setJoinUrl] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);

  // Facilitator dock controls
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showRosterDrawer, setShowRosterDrawer] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [seedNotice, setSeedNotice] = useState<string | null>(null);

  // Scoreboard: View toggle + "Last-In, First-On-Mic" Spotlight Drawer
  const [scoreboardView, setScoreboardView] = useState<"individual" | "graph">(
    "individual"
  );
  const [showSpotlightDrawer, setShowSpotlightDrawer] = useState(false);
  const [spotlightIndex, setSpotlightIndex] = useState(0);

  // Periodic tick to refresh active presence indicators
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 10_000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setJoinUrl(window.location.origin);
    if (window.sessionStorage.getItem(HOST_AUTH_SESSION_KEY) === "1") {
      setIsUnlocked(true);
    }
  }, []);

  const activeMove = useMemo(
    () => getMoveForPhase(state.phase),
    [state.phase]
  );

  const phaseIndex = getPhaseIndex(state.phase);
  const isFirstPhase = phaseIndex === 0;
  const isLastPhase = phaseIndex === PHASE_ORDER.length - 1;

  // Lock-in progress for active move
  const lockInStats = useMemo(() => {
    if (!activeMove) {
      return { lockedCount: 0, total: state.participants.length, allLocked: false };
    }
    const lockedCount = state.participants.filter((p) =>
      Boolean(p.rankings[activeMove.number])
    ).length;
    const total = state.participants.length;
    return {
      lockedCount,
      total,
      allLocked: total > 0 && lockedCount === total,
    };
  }, [activeMove, state.participants]);

  const distribution = useMemo(
    () => computeCabinetDistribution(state.participants),
    [state.participants]
  );

  const spotlightOrder = useMemo(
    () => buildSpotlightSpeakerOrder(distribution.profiles),
    [distribution.profiles]
  );

  useEffect(() => {
    if (spotlightIndex >= spotlightOrder.length && spotlightOrder.length > 0) {
      setSpotlightIndex(0);
    }
  }, [spotlightIndex, spotlightOrder.length]);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim().toUpperCase() === DEFAULT_HOST_PIN.toUpperCase()) {
      setIsUnlocked(true);
      setPinError(null);
      window.sessionStorage.setItem(HOST_AUTH_SESSION_KEY, "1");
    } else {
      setPinError("Incorrect facilitator PIN. Default PIN is REI2026.");
    }
  };

  const handleCopyJoinLink = async () => {
    if (!joinUrl) return;
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Clipboard blocked in non-HTTPS context
    }
  };

  const handleSeedDemo = async () => {
    const added = await seedDemoCabinet();
    if (added > 0) {
      setSeedNotice(`Added ${added} demo Cabinet members`);
    } else {
      setSeedNotice("Cabinet is already at the 20-seat cap");
    }
    window.setTimeout(() => setSeedNotice(null), 2600);
  };

  const handleConfirmReset = async () => {
    await resetSession();
    setConfirmingReset(false);
    setShowSpotlightDrawer(false);
    setSpotlightIndex(0);
  };

  const handleExportCsv = () => {
    const csv = buildScoreboardCsv(distribution.profiles);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      csv,
      `rei-ph-cabinet-scoreboard-${stamp}.csv`,
      "text/csv;charset=utf-8;"
    );
  };

  const handleExportJson = () => {
    const json = buildScoreboardJson(distribution.profiles);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      json,
      `rei-ph-cabinet-scoreboard-${stamp}.json`,
      "application/json;charset=utf-8;"
    );
  };

  // PIN Gate Screen
  if (!isUnlocked) {
    return (
      <main className="min-h-dvh flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm surface-card p-6 sm:p-8 animate-fade-up">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas border border-line text-ink">
            <KeyRound className="h-6 w-6" />
          </div>
          <p className="text-center text-xs font-bold uppercase tracking-wider text-ink-muted">
            Presenter / Projector View
          </p>
          <h1 className="font-heading text-2xl font-extrabold text-ink text-center mt-1">
            Facilitator Access
          </h1>
          <p className="text-xs text-ink-muted text-center mt-2">
            Enter the facilitator PIN to launch the live projector screen and
            session controls.
          </p>

          <form onSubmit={handlePinSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="host-pin-input"
                className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5"
              >
                Facilitator PIN
              </label>
              <input
                id="host-pin-input"
                type="password"
                autoFocus
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter PIN (default: REI2026)"
                className="w-full rounded-xl border border-line bg-canvas/50 px-3.5 py-3 text-base text-ink tracking-widest focus:border-ink focus:bg-white focus:outline-none"
              />
            </div>

            {pinError ? (
              <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                {pinError}
              </p>
            ) : null}

            <button
              type="submit"
              className="btn-primary w-full py-3"
              id="unlock-host-btn"
            >
              Unlock Presenter View
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </main>
    );
  }

  if (!isLoaded) {
    return (
      <main className="min-h-dvh flex items-center justify-center">
        <p className="text-sm font-medium text-ink-muted">
          Loading Presenter View…
        </p>
      </main>
    );
  }

  const nextLabel =
    state.phase === "lobby"
      ? "Start Move 1"
      : state.phase === "move-5"
        ? "Reveal Scoreboard"
        : "Next Move";

  const currentSpeaker = spotlightOrder[spotlightIndex] ?? null;

  const isScoreboard = state.phase === "scoreboard";

  return (
    <div
      className={`flex flex-col bg-canvas text-ink ${
        isScoreboard ? "min-h-dvh lg:h-dvh lg:overflow-hidden" : "min-h-dvh"
      }`}
    >
      {/* Main 16:9 Projector Framing Canvas */}
      <main
        className={`flex-1 mx-auto w-full max-w-[1440px] flex flex-col transition-all ${
          isScoreboard
            ? `px-4 sm:px-6 pt-3 ${dockCollapsed ? "pb-14" : "pb-28"} lg:min-h-0`
            : `px-5 sm:px-8 pt-6 sm:pt-8 ${dockCollapsed ? "pb-20" : "pb-36"}`
        }`}
      >
        {/* Top Presenter Header Strip */}
        <header
          className={`flex flex-wrap items-center justify-between gap-2 border-b border-line/80 shrink-0 ${
            isScoreboard ? "pb-2.5 mb-3" : "pb-5 mb-6"
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white font-heading text-sm font-extrabold">
              REI
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                REI Philippines · Steering Committee Check-In
              </p>
              <p className="font-heading text-base font-bold text-ink">
                {state.phase === "lobby"
                  ? "Cabinet Join Lobby"
                  : activeMove
                    ? activeMove.eyebrow
                    : "The Cabinet Scoreboard Reveal"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                backend === "supabase"
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-surface text-ink-muted border-line"
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              {backend === "supabase" ? "Supabase Live" : "Local Demo Mode"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface border border-line px-3 py-1 text-xs font-bold text-ink tabular-nums">
              <Users className="h-3.5 w-3.5 text-ink-muted" />
              Seats: {state.participants.length} / {MAX_CONCURRENT_PARTICIPANTS}
            </span>
            <button
              type="button"
              onClick={() => {
                window.sessionStorage.removeItem(HOST_AUTH_SESSION_KEY);
                setIsUnlocked(false);
                setPinInput("");
              }}
              className="inline-flex items-center gap-1 rounded-full bg-surface border border-line px-3 py-1 text-xs font-semibold text-ink-muted hover:text-ink transition-colors"
              title="Lock Presenter View"
            >
              <Lock className="h-3 w-3" />
              Lock
            </button>
          </div>
        </header>

        {/* ============================================================== */}
        {/* SCREEN 0: MENTI-STYLE JOIN LOBBY                               */}
        {/* ============================================================== */}
        {state.phase === "lobby" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start animate-fade-up">
            {/* Left Column: Headline + Live Roster */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
              <div>
                <h1 className="font-heading text-4xl sm:text-5xl xl:text-6xl font-extrabold text-ink leading-[1.05]">
                  {LOBBY_COPY.headline}
                </h1>
                <p className="mt-4 text-lg sm:text-xl text-ink-muted leading-relaxed max-w-2xl">
                  {LOBBY_COPY.subhead}
                </p>
              </div>

              {/* Live Joined Cabinet Grid */}
              <div className="surface-card p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-sm font-bold text-ink">
                      {state.participants.length === 0
                        ? "Waiting for participants..."
                        : `Cabinet Sworn In (${state.participants.length} / ${MAX_CONCURRENT_PARTICIPANTS})`}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-ink-muted tabular-nums">
                    Seats: {state.participants.length} /{" "}
                    {MAX_CONCURRENT_PARTICIPANTS}
                  </span>
                </div>

                {state.participants.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-line bg-canvas/60 py-10 px-4 text-center">
                    <p className="text-sm font-medium text-ink-muted">
                      Scan the QR code or open the join link to take the oath.
                    </p>
                    <p className="text-xs text-ink-muted/80 mt-1">
                      Participant chips will pop in here live as members join.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                    {state.participants.map((p) => {
                      const online = isParticipantOnline(p, nowMs);
                      return (
                        <div
                          key={p.id}
                          className="group flex items-center justify-between gap-2 rounded-xl border border-line bg-canvas/70 px-3 py-2.5 animate-pop-in"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`h-2 w-2 rounded-full shrink-0 ${
                                  online ? "bg-emerald-500" : "bg-amber-400"
                                }`}
                                title={online ? "Active" : "Idle / Dropped"}
                              />
                              <p className="font-heading text-sm font-bold text-ink truncate">
                                {p.nickname}
                              </p>
                            </div>
                            <p className="text-[11px] text-ink-muted truncate mt-0.5">
                              {p.organization}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void freeSlot(p.id)}
                            title={`Free slot for ${p.nickname}`}
                            aria-label={`Free slot for ${p.nickname}`}
                            className="h-6 w-6 rounded-lg flex items-center justify-center text-ink-muted/60 hover:bg-red-50 hover:text-red-600 transition-colors shrink-0"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => void setPhase("move-1")}
                  className="btn-primary px-7 py-4 text-base sm:text-lg"
                  id="host-start-move-1-btn"
                >
                  <span>Start Move 1</span>
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Right Column: Large High-Contrast QR Code Card */}
            <div className="lg:col-span-5">
              <div className="surface-card p-6 sm:p-8 flex flex-col items-center text-center">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-muted mb-4">
                  Scan to Join — No Room Code Required
                </p>
                <div className="p-4 bg-white rounded-2xl border-2 border-ink/10 shadow-sm">
                  {joinUrl ? (
                    <QRCodeSVG
                      value={joinUrl}
                      size={240}
                      bgColor="#FFFFFF"
                      fgColor="#192B41"
                      level="M"
                    />
                  ) : (
                    <div className="h-[240px] w-[240px] rounded-xl bg-canvas animate-pulse" />
                  )}
                </div>

                <div className="mt-5 w-full rounded-xl bg-canvas border border-line px-4 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">
                    Or open directly in your browser
                  </p>
                  <p className="font-mono text-sm sm:text-base font-bold text-ink break-all">
                    {joinUrl || "Loading URL…"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopyJoinLink()}
                  className="btn-secondary w-full mt-3.5"
                  id="copy-join-link-btn"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-600" />
                      <span>Join Link Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copy Join Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* ============================================================== */}
        {/* SCREENS 1–5: THE FIVE MOVES (STRICT NO-SPOILER NEUTRAL CARDS)  */}
        {/* ============================================================== */}
        {activeMove ? (
          <div className="space-y-6 animate-fade-up">
            {/* Top Scenario Grid: Illustration + Prompt + Persistent Mini QR */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-4 surface-card p-3 flex items-center justify-center">
                <MoveIllustration
                  moveNumber={activeMove.number}
                  className="w-full h-full max-h-[210px] object-contain"
                />
              </div>

              <div className="lg:col-span-6 surface-card p-6 flex flex-col justify-center">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-ink-muted mb-1.5">
                  {activeMove.eyebrow}
                </span>
                <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-ink leading-tight">
                  {activeMove.title}
                </h1>
                <p className="mt-3 text-base sm:text-lg text-ink/90 leading-relaxed">
                  {activeMove.prompt}
                </p>
              </div>

              {/* Persistent Mini QR for Latecomers */}
              <div className="lg:col-span-2 surface-card p-4 flex flex-col items-center justify-center text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted mb-2">
                  Late Join QR
                </p>
                <div className="p-2 bg-white rounded-xl border border-line">
                  {joinUrl ? (
                    <QRCodeSVG
                      value={joinUrl}
                      size={92}
                      bgColor="#FFFFFF"
                      fgColor="#192B41"
                      level="M"
                    />
                  ) : null}
                </div>
                <p className="mt-2 text-[11px] font-semibold text-ink-muted">
                  Rank A, B &amp; C on your device
                </p>
              </div>
            </div>

            {/* Three Identical Neutral Option Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {activeMove.options.map((opt) => (
                <div
                  key={opt.id}
                  className="surface-card p-5 sm:p-6 flex flex-col gap-3.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-canvas border border-line font-heading text-xl font-extrabold text-ink">
                      {opt.id}
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                      Option {opt.id}
                    </span>
                  </div>
                  <p className="text-base text-ink leading-relaxed">
                    {opt.text}
                  </p>
                </div>
              ))}
            </div>

            {/* Live Lock-In Progress Bar */}
            <div className="surface-card p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <span className="text-sm font-bold text-ink">
                  Cabinet Lock-In Progress
                </span>
                <span className="font-mono text-sm font-bold text-ink tabular-nums">
                  Locked In: {lockInStats.lockedCount} / {lockInStats.total}
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-canvas border border-line overflow-hidden">
                <div
                  className="h-full rounded-full bg-ink transition-all duration-500"
                  style={{
                    width: `${
                      lockInStats.total > 0
                        ? Math.round(
                            (lockInStats.lockedCount / lockInStats.total) * 100
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>
        ) : null}

        {/* ============================================================== */}
        {/* SCREEN 6 (FINALE): THE CABINET SCOREBOARD REVEAL               */}
        {/* ============================================================== */}
        {state.phase === "scoreboard" ? (
          <div className="flex-1 flex flex-col gap-3 lg:min-h-0 animate-fade-up">
            {/* Compact Reveal Header + View Toggle + Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 shrink-0">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-ink leading-none">
                  The Cabinet Scoreboard
                </h1>
                <span className="text-xs font-bold uppercase tracking-[0.12em] text-brand-teal">
                  Three Horizons Reveal
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Toggle: Individual Scores vs. Group Bar Graph */}
                <div
                  className="inline-flex items-center rounded-xl bg-surface border border-line p-1 shadow-sm"
                  role="tablist"
                  aria-label="Scoreboard view mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={scoreboardView === "individual"}
                    onClick={() => setScoreboardView("individual")}
                    id="scoreboard-view-individual-btn"
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                      scoreboardView === "individual"
                        ? "bg-ink text-white"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span>Individual Scores</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={scoreboardView === "graph"}
                    onClick={() => setScoreboardView("graph")}
                    id="scoreboard-view-graph-btn"
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                      scoreboardView === "graph"
                        ? "bg-ink text-white"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    <span>Group Bar Graph</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowSpotlightDrawer((prev) => !prev)}
                  className={`btn-secondary py-1.5 px-3 text-xs ${
                    showSpotlightDrawer
                      ? "bg-ink text-white border-ink hover:bg-ink/90 hover:text-white"
                      : ""
                  }`}
                  id="toggle-spotlight-drawer-btn"
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>Last-In, First-On-Mic</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="btn-secondary py-1.5 px-2.5 text-xs"
                  id="export-csv-btn"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>.csv</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="btn-secondary py-1.5 px-2.5 text-xs"
                  id="export-json-btn"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>.json</span>
                </button>
              </div>
            </div>

            {/* Compact 1-Row Collective Breakdown Strip */}
            <div className="shrink-0">
              <CompactCabinetSummaryStrip distribution={distribution} />
            </div>

            {/* Main Landscape Stage: Scoreboard Content (+ Side-by-Side Spotlight when toggled) */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:min-h-0">
              {/* Primary Content Area (Individual Grid OR Primary/Secondary Bar Graph) */}
              <div
                className={`${
                  showSpotlightDrawer ? "lg:col-span-8" : "lg:col-span-12"
                } flex flex-col lg:min-h-0`}
              >
                {distribution.profiles.length === 0 ? (
                  <div className="surface-card p-8 text-center text-sm text-ink-muted my-auto">
                    No participants in the session yet. Use{" "}
                    <strong>Seed Demo Cabinet</strong> in the dock below to
                    preview the scoreboard.
                  </div>
                ) : scoreboardView === "graph" ? (
                  <GroupVoicesBarGraph distribution={distribution} />
                ) : (
                  <div
                    className={`grid gap-2.5 content-start ${
                      showSpotlightDrawer
                        ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4"
                        : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5"
                    } lg:overflow-y-auto pr-0.5`}
                  >
                    {distribution.profiles.map((profile) => (
                      <CompactCabinetMemberCard
                        key={profile.participant.id}
                        profile={profile}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Side-by-Side "Last-In, First-On-Mic" Spotlight Panel (fits in same viewport) */}
              {showSpotlightDrawer ? (
                <section
                  className="lg:col-span-4 surface-card p-4 border-ink/20 flex flex-col gap-3 lg:min-h-0 animate-fade-up"
                  aria-label="Last-In, First-On-Mic Speaker Spotlight"
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-line shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ink text-white">
                        <Mic className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-heading text-sm font-bold text-ink truncate">
                          Last-In, First-On-Mic
                        </h2>
                        <p className="text-[11px] text-ink-muted truncate">
                          Reverse arrival order
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={spotlightOrder.length === 0}
                        onClick={() =>
                          setSpotlightIndex((prev) =>
                            spotlightOrder.length > 0
                              ? (prev + 1) % spotlightOrder.length
                              : 0
                          )
                        }
                        className="btn-primary py-1.5 px-3 text-xs"
                        id="next-speaker-btn"
                      >
                        <span>Next</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowSpotlightDrawer(false)}
                        className="btn-secondary py-1.5 px-2"
                        aria-label="Close spotlight drawer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {currentSpeaker ? (
                    <>
                      <div className="rounded-xl bg-canvas border border-line p-3.5 shrink-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-brand-ochre mb-1">
                          On Mic #{spotlightIndex + 1} of{" "}
                          {spotlightOrder.length}
                        </p>
                        <h3 className="font-heading text-xl font-extrabold text-ink leading-tight">
                          Secretary {currentSpeaker.participant.nickname}
                        </h3>
                        <p className="text-xs text-ink-muted mt-0.5">
                          {currentSpeaker.participant.organization}
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          <VoiceBadge
                            voiceId={currentSpeaker.primaryVoice}
                            size="sm"
                            prefix="Primary:"
                          />
                          <VoiceBadge
                            voiceId={currentSpeaker.secondaryVoice}
                            size="sm"
                            prefix="2nd:"
                          />
                        </div>
                        <p className="mt-2 text-xs text-ink-muted leading-snug">
                          {currentSpeaker.insight}
                        </p>
                      </div>

                      <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5 min-h-0">
                        {spotlightOrder.map((item, idx) => {
                          const isActive = idx === spotlightIndex;
                          return (
                            <button
                              key={item.participant.id}
                              type="button"
                              onClick={() => setSpotlightIndex(idx)}
                              className={`w-full flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-all ${
                                isActive
                                  ? "bg-ink text-white border-ink"
                                  : "bg-surface text-ink border-line hover:border-ink/40"
                              }`}
                            >
                              <span className="font-heading text-xs font-bold truncate">
                                {idx + 1}. {item.participant.nickname}
                              </span>
                              <span
                                className={`text-[10px] font-semibold shrink-0 ${
                                  isActive ? "text-white/80" : "text-ink-muted"
                                }`}
                              >
                                {VOICE_META[item.primaryVoice].shortLabel} +{" "}
                                {VOICE_META[item.secondaryVoice].shortLabel}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-ink-muted">
                      No participants have joined yet.
                    </p>
                  )}
                </section>
              ) : null}
            </div>
          </div>
        ) : null}
      </main>

      {/* ================================================================== */}
      {/* FACILITATOR CONTROL DOCK (Collapsible Bottom Bar)                  */}
      {/* ================================================================== */}
      <aside
        className="fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-line shadow-dock"
        aria-label="Facilitator Control Dock"
      >
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
          {/* Collapse toggle tab */}
          <div className="flex items-center justify-between py-2">
            <div className="flex items-center gap-3 text-xs">
              <span className="font-bold uppercase tracking-wider text-ink-muted">
                Facilitator Dock
              </span>
              {activeMove ? (
                <button
                  type="button"
                  onClick={() => setShowRosterDrawer((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-canvas border border-line px-2.5 py-0.5 font-semibold text-ink hover:border-ink/40 transition-colors"
                  id="toggle-status-pills-btn"
                >
                  <span className="tabular-nums">
                    Locked In: {lockInStats.lockedCount} / {lockInStats.total}
                  </span>
                  {showRosterDrawer ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronUp className="h-3.5 w-3.5" />
                  )}
                </button>
              ) : null}
              {seedNotice ? (
                <span className="text-xs font-semibold text-brand-teal animate-fade-up">
                  {seedNotice}
                </span>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => setDockCollapsed((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-ink transition-colors"
              id="collapse-dock-btn"
            >
              {dockCollapsed ? (
                <>
                  <span>Expand Controls</span>
                  <ChevronUp className="h-4 w-4" />
                </>
              ) : (
                <>
                  <span>Hide for Screen-Share</span>
                  <ChevronDown className="h-4 w-4" />
                </>
              )}
            </button>
          </div>

          {/* Expandable Participant Lock-In Status Pills */}
          {!dockCollapsed && showRosterDrawer && activeMove ? (
            <div className="pb-3 pt-1 border-t border-line/70 flex flex-wrap gap-2 max-h-28 overflow-y-auto">
              {state.participants.length === 0 ? (
                <span className="text-xs text-ink-muted">
                  No participants joined yet.
                </span>
              ) : (
                state.participants.map((p) => {
                  const locked = Boolean(p.rankings[activeMove.number]);
                  return (
                    <span
                      key={p.id}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                        locked
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-canvas text-ink-muted border-line"
                      }`}
                    >
                      <span>{locked ? "✓ Locked" : "Thinking..."}</span>
                      <span className="text-ink font-bold">{p.nickname}</span>
                      <button
                        type="button"
                        onClick={() => void freeSlot(p.id)}
                        title={`Free slot for ${p.nickname}`}
                        className="ml-0.5 text-ink-muted/70 hover:text-red-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  );
                })
              )}
            </div>
          ) : null}

          {/* Main Dock Controls */}
          {!dockCollapsed ? (
            <div className="pb-3.5 pt-1 flex flex-wrap items-center justify-between gap-3">
              {/* Left: Prev / Next / Override */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isFirstPhase}
                  onClick={() => void goPrevPhase()}
                  className="btn-secondary py-2 px-3.5 text-xs sm:text-sm"
                  id="dock-prev-btn"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Prev</span>
                </button>

                <button
                  type="button"
                  disabled={isLastPhase}
                  onClick={() => void goNextPhase()}
                  className="btn-primary py-2 px-4 text-xs sm:text-sm"
                  id="dock-next-btn"
                >
                  <span>{nextLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                {activeMove &&
                lockInStats.total > 0 &&
                !lockInStats.allLocked ? (
                  <button
                    type="button"
                    onClick={() => void goNextPhase()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors"
                    title="Advance immediately even if a participant dropped off"
                    id="dock-override-btn"
                  >
                    <FastForward className="h-3.5 w-3.5" />
                    <span>Override &amp; Advance</span>
                  </button>
                ) : null}
              </div>

              {/* Center: Step Dots */}
              <div className="hidden md:flex items-center gap-1.5">
                {PHASE_ORDER.map((ph, idx) => {
                  const active = ph === state.phase;
                  const label =
                    ph === "lobby"
                      ? "Lobby"
                      : ph === "scoreboard"
                        ? "Reveal"
                        : `M${idx}`;
                  return (
                    <button
                      key={ph}
                      type="button"
                      onClick={() => void setPhase(ph)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                        active
                          ? "bg-ink text-white"
                          : "bg-canvas text-ink-muted hover:text-ink border border-line"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Right: Seed Demo + Reset */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleSeedDemo()}
                  disabled={
                    state.participants.length >= MAX_CONCURRENT_PARTICIPANTS
                  }
                  className="btn-secondary py-2 px-3 text-xs"
                  id="dock-seed-demo-btn"
                >
                  <Sparkles className="h-3.5 w-3.5 text-brand-blue" />
                  <span>Seed Demo Cabinet</span>
                </button>

                {confirmingReset ? (
                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 border border-red-200 px-2.5 py-1.5">
                    <span className="text-xs font-semibold text-red-800">
                      Clear all?
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleConfirmReset()}
                      className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-red-700"
                      id="dock-confirm-reset-btn"
                    >
                      Yes, Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingReset(false)}
                      className="rounded-lg bg-white border border-red-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmingReset(true)}
                    className="btn-secondary py-2 px-3 text-xs text-red-700 border-red-200 hover:bg-red-50 hover:border-red-300"
                    id="dock-reset-btn"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset Session</span>
                  </button>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
