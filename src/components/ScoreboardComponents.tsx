"use client";

import React from "react";
import {
  ALL_VOICES,
  buildGroupSynthesis,
  CabinetDistribution,
  MAX_TOTAL_POINTS,
  ParticipantScoreProfile,
  VOICE_META,
  VoiceId,
} from "@/lib/scoring";
import { Building2, Sparkles } from "lucide-react";

export function VoiceBadge({
  voiceId,
  size = "md",
  prefix,
}: {
  voiceId: VoiceId;
  size?: "sm" | "md" | "lg";
  prefix?: string;
}) {
  const meta = VOICE_META[voiceId];
  const sizeClass =
    size === "lg"
      ? "px-4 py-2 text-base font-bold rounded-xl"
      : size === "sm"
        ? "px-2.5 py-0.5 text-xs font-semibold rounded-lg"
        : "px-3 py-1 text-xs font-bold rounded-lg";

  return (
    <span
      className={`inline-flex items-center gap-1.5 tracking-tight ${sizeClass}`}
      style={{
        backgroundColor: meta.softBg,
        color: meta.color,
        border: `1px solid ${meta.borderColor}`,
      }}
    >
      <span
        className="h-2 w-2 rounded-full shrink-0"
        style={{ backgroundColor: meta.color }}
      />
      {prefix ? <span className="opacity-75 font-medium">{prefix}</span> : null}
      <span>{meta.fullLabel}</span>
    </span>
  );
}

export function VoiceScoreBars({
  scores,
  compact = false,
}: {
  scores: Record<VoiceId, number>;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "space-y-1.5" : "space-y-3"}>
      {ALL_VOICES.map((voiceId) => {
        const meta = VOICE_META[voiceId];
        const pts = scores[voiceId];
        const pct = Math.round((pts / MAX_TOTAL_POINTS) * 100);
        return (
          <div key={voiceId} className="w-full">
            <div className="flex items-center justify-between text-xs mb-1">
              <span
                className="font-semibold"
                style={{ color: meta.color }}
              >
                {compact ? meta.shortLabel : meta.fullLabel}
              </span>
              <span className="font-mono font-semibold text-ink tabular-nums">
                {pts} <span className="text-ink-muted font-normal">/ {MAX_TOTAL_POINTS}</span>
              </span>
            </div>
            <div
              className={`w-full rounded-full bg-canvas overflow-hidden border border-line/70 ${
                compact ? "h-2" : "h-3"
              }`}
            >
              <div
                className="h-full rounded-full origin-left animate-bar-grow transition-all duration-500"
                style={{
                  width: `${Math.max(pct, pts > 0 ? 6 : 0)}%`,
                  backgroundColor: meta.color,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function CabinetDistributionBar({
  distribution,
}: {
  distribution: CabinetDistribution;
}) {
  const denom = Math.max(distribution.total, 1);

  return (
    <div className="surface-card p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Collective Cabinet Breakdown
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
            Primary Voices Across the Room
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm font-bold text-ink tabular-nums">
          {ALL_VOICES.map((v, idx) => (
            <React.Fragment key={v}>
              <span style={{ color: VOICE_META[v].color }}>
                {v}: {distribution.counts[v]}
              </span>
              {idx < ALL_VOICES.length - 1 ? (
                <span className="text-line">·</span>
              ) : null}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Horizontal animated summary bars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {ALL_VOICES.map((voiceId) => {
          const meta = VOICE_META[voiceId];
          const count = distribution.counts[voiceId];
          const pct = distribution.total > 0 ? Math.round((count / denom) * 100) : 0;

          return (
            <div
              key={voiceId}
              className="rounded-xl p-4 border"
              style={{
                backgroundColor: meta.softBg,
                borderColor: meta.borderColor,
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className="font-heading text-base font-bold"
                  style={{ color: meta.color }}
                >
                  {meta.fullLabel}
                </span>
                <span
                  className="font-heading text-2xl font-extrabold tabular-nums"
                  style={{ color: meta.color }}
                >
                  {count}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white/80 overflow-hidden mb-2">
                <div
                  className="h-full rounded-full origin-left animate-bar-grow"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: meta.color,
                  }}
                />
              </div>
              <p className="text-xs text-ink-muted leading-relaxed">
                {pct}% of completed Cabinet · {meta.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CabinetMemberCard({
  profile,
  highlightSelf = false,
}: {
  profile: ParticipantScoreProfile;
  highlightSelf?: boolean;
}) {
  const { participant, primaryVoice, secondaryVoice, scores, completedMoves } =
    profile;
  const primaryMeta = VOICE_META[primaryVoice];

  return (
    <article
      className={`surface-card p-4 flex flex-col justify-between gap-3 transition-all ${
        highlightSelf ? "ring-2 ring-ink ring-offset-2 ring-offset-canvas" : ""
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-heading text-lg font-bold text-ink truncate">
              {participant.nickname}
              {highlightSelf ? (
                <span className="ml-1.5 text-xs font-sans font-semibold text-brand-blue">
                  (You)
                </span>
              ) : null}
            </h3>
            <p className="flex items-center gap-1.5 text-xs text-ink-muted truncate mt-0.5">
              <Building2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{participant.organization}</span>
            </p>
          </div>
        </div>

        {completedMoves > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 mt-3">
            <VoiceBadge voiceId={primaryVoice} size="sm" />
            <span className="text-[11px] font-medium text-ink-muted">
              + {VOICE_META[secondaryVoice].shortLabel}{" "}
              {VOICE_META[secondaryVoice].title}
            </span>
          </div>
        ) : (
          <p className="mt-3 text-xs italic text-ink-muted">
            Joined late — no moves locked in yet
          </p>
        )}
      </div>

      {completedMoves > 0 ? (
        <div
          className="pt-2.5 border-t border-line/80"
          style={{ borderTopColor: primaryMeta.borderColor }}
        >
          <VoiceScoreBars scores={scores} compact />
        </div>
      ) : null}
    </article>
  );
}

export function PersonalHeroScoreCard({
  profile,
}: {
  profile: ParticipantScoreProfile;
}) {
  const primaryMeta = VOICE_META[profile.primaryVoice];

  return (
    <section
      className="surface-card overflow-hidden animate-fade-up"
      aria-label="Your Cabinet Voice Profile"
    >
      <div
        className="px-5 py-4 sm:px-6 sm:py-5 border-b"
        style={{
          backgroundColor: primaryMeta.softBg,
          borderBottomColor: primaryMeta.borderColor,
        }}
      >
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">
          <Sparkles className="h-4 w-4" style={{ color: primaryMeta.color }} />
          <span>Your Cabinet Voice Profile</span>
        </div>
        <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-ink">
          Secretary {profile.participant.nickname}
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <VoiceBadge voiceId={profile.primaryVoice} size="lg" prefix="Primary:" />
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        {/* Personalized 1-sentence insight */}
        <p className="text-sm sm:text-base text-ink leading-relaxed font-medium">
          {profile.insight}
        </p>

        {/* Secondary + Least-used summary pills */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl bg-canvas border border-line p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Secondary Voice
            </p>
            <VoiceBadge voiceId={profile.secondaryVoice} size="sm" />
          </div>
          <div className="rounded-xl bg-canvas border border-line p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Least-Used Voice
            </p>
            <VoiceBadge voiceId={profile.leastUsedVoice} size="sm" />
          </div>
        </div>

        {/* Score bars */}
        <div className="pt-1">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-ink-muted">
              Your Three Horizons Breakdown
            </h3>
            <span className="text-xs text-ink-muted">
              {profile.completedMoves} of 5 moves completed
            </span>
          </div>
          <VoiceScoreBars scores={profile.scores} />
          {profile.tieBrokenByMove3 ? (
            <p className="mt-3 text-xs text-ink-muted bg-canvas border border-line rounded-lg px-3 py-2">
              <strong>Tie-breaker applied:</strong> Two voices finished level on
              points—your ranking in <em>Move 3: The Senate Hearing</em> broke
              the tie.
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/**
 * Ultra-compact single-row summary strip so the full landscape projector screen
 * fits everything at once without vertical scrolling.
 */
export function CompactCabinetSummaryStrip({
  distribution,
}: {
  distribution: CabinetDistribution;
}) {
  const denom = Math.max(distribution.total, 1);

  return (
    <div className="grid grid-cols-3 gap-2.5">
      {ALL_VOICES.map((voiceId) => {
        const meta = VOICE_META[voiceId];
        const primaryCount = distribution.counts[voiceId];
        const secondaryCount = distribution.secondaryCounts[voiceId];
        const pct =
          distribution.total > 0 ? Math.round((primaryCount / denom) * 100) : 0;

        return (
          <div
            key={voiceId}
            className="rounded-xl px-3.5 py-2.5 border flex flex-col justify-between gap-1.5"
            style={{
              backgroundColor: meta.softBg,
              borderColor: meta.borderColor,
            }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <span
                className="font-heading text-sm font-extrabold truncate"
                style={{ color: meta.color }}
              >
                {meta.fullLabel}
              </span>
              <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
                <span
                  className="font-heading text-xl font-extrabold leading-none"
                  style={{ color: meta.color }}
                >
                  {primaryCount}
                </span>
                <span className="text-[11px] font-semibold text-ink-muted">
                  ({pct}%) · 2nd: {secondaryCount}
                </span>
              </div>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/80 overflow-hidden">
              <div
                className="h-full rounded-full origin-left animate-bar-grow"
                style={{
                  width: `${pct}%`,
                  backgroundColor: meta.color,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Dense landscape card designed so up to 20 participants fit on a single 16:9 screen.
 */
export function CompactCabinetMemberCard({
  profile,
}: {
  profile: ParticipantScoreProfile;
}) {
  const { participant, primaryVoice, secondaryVoice, scores, completedMoves } =
    profile;
  const primaryMeta = VOICE_META[primaryVoice];
  const secondaryMeta = VOICE_META[secondaryVoice];

  return (
    <article
      className="bg-surface border border-line rounded-xl px-3 py-2.5 shadow-sm flex flex-col justify-between gap-1.5 min-w-0"
      style={{
        borderTopWidth: "3px",
        borderTopColor: completedMoves > 0 ? primaryMeta.color : "#E2E8F0",
      }}
    >
      <div className="flex items-start justify-between gap-1.5 min-w-0">
        <div className="min-w-0">
          <h3 className="font-heading text-sm font-bold text-ink truncate leading-tight">
            {participant.nickname}
          </h3>
          <p className="text-[10px] text-ink-muted truncate leading-tight mt-0.5">
            {participant.organization}
          </p>
        </div>
        {completedMoves > 0 ? (
          <div className="flex items-center gap-1 shrink-0">
            <span
              className="px-1.5 py-0.5 rounded text-[10px] font-extrabold leading-none"
              style={{
                backgroundColor: primaryMeta.softBg,
                color: primaryMeta.color,
                border: `1px solid ${primaryMeta.borderColor}`,
              }}
              title={`Primary: ${primaryMeta.fullLabel}`}
            >
              {primaryMeta.shortLabel}
            </span>
            <span
              className="px-1 py-0.5 rounded text-[10px] font-bold leading-none text-ink-muted bg-canvas border border-line"
              title={`Secondary: ${secondaryMeta.fullLabel}`}
            >
              +{secondaryMeta.shortLabel}
            </span>
          </div>
        ) : null}
      </div>

      {completedMoves > 0 ? (
        <div className="space-y-1 pt-1 border-t border-line/60">
          {ALL_VOICES.map((voiceId) => {
            const meta = VOICE_META[voiceId];
            const pts = scores[voiceId];
            const pct = Math.round((pts / MAX_TOTAL_POINTS) * 100);
            return (
              <div key={voiceId} className="flex items-center gap-1.5">
                <span
                  className="text-[10px] font-bold w-4 shrink-0"
                  style={{ color: meta.color }}
                >
                  {meta.shortLabel}
                </span>
                <div className="flex-1 h-1.5 rounded-full bg-canvas overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(pct, pts > 0 ? 8 : 0)}%`,
                      backgroundColor: meta.color,
                    }}
                  />
                </div>
                <span className="font-mono text-[10px] font-bold text-ink tabular-nums w-3.5 text-right shrink-0">
                  {pts}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-[10px] italic text-ink-muted pt-1">No moves yet</p>
      )}
    </article>
  );
}

/**
 * Projector-ready Grouped Bar Graph comparing Primary vs. Secondary Voices
 * across the entire Cabinet on a single landscape viewport.
 */
export function GroupVoicesBarGraph({
  distribution,
}: {
  distribution: CabinetDistribution;
}) {
  const maxVal = Math.max(
    1,
    ...ALL_VOICES.flatMap((v) => [
      distribution.counts[v],
      distribution.secondaryCounts[v],
    ])
  );
  const denom = Math.max(distribution.total, 1);
  const synthesis = buildGroupSynthesis(distribution);

  return (
    <div className="surface-card p-4 sm:p-5 flex flex-col justify-between gap-3 h-full">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            Group Voice Distribution · {distribution.total} Completed
            {distribution.total === 1 ? " Secretary" : " Secretaries"}
          </p>
          <h2 className="font-heading text-lg sm:text-xl font-extrabold text-ink">
            Primary vs. Secondary Voices Across the Cabinet
          </h2>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs font-semibold text-ink">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-ink" />
            <span>Primary Voice</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-ink/25 border border-ink/50" />
            <span>Secondary Voice</span>
          </span>
        </div>
      </div>

      {/* Short Synthesis of How the Group Voted */}
      <div className="rounded-xl bg-canvas border border-line px-3.5 py-2.5 flex items-start gap-2.5">
        <Sparkles className="h-4 w-4 text-brand-teal shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-ink leading-relaxed">
          <span className="font-bold text-ink">Room Synthesis: </span>
          {synthesis}
        </p>
      </div>

      {/* Grouped Vertical Bar Chart */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-6 items-end pt-2 pb-1 px-1 sm:px-6 flex-1 min-h-[190px]">
        {ALL_VOICES.map((voiceId) => {
          const meta = VOICE_META[voiceId];
          const primaryCount = distribution.counts[voiceId];
          const secondaryCount = distribution.secondaryCounts[voiceId];
          const primaryH = Math.round((primaryCount / maxVal) * 100);
          const secondaryH = Math.round((secondaryCount / maxVal) * 100);
          const primaryPct =
            distribution.total > 0
              ? Math.round((primaryCount / denom) * 100)
              : 0;
          const secondaryPct =
            distribution.total > 0
              ? Math.round((secondaryCount / denom) * 100)
              : 0;

          return (
            <div key={voiceId} className="flex flex-col items-center h-full min-w-0">
              {/* Bar Pair Area */}
              <div className="w-full max-w-[200px] flex-1 min-h-[160px] sm:min-h-[180px] flex items-end justify-center gap-1.5 sm:gap-5 border-b-2 border-line pb-1">
                {/* Primary Bar */}
                <div className="flex flex-col items-center justify-end h-full w-10 sm:w-16">
                  <span
                    className="font-heading text-base sm:text-xl font-extrabold tabular-nums leading-none mb-1"
                    style={{ color: meta.color }}
                  >
                    {primaryCount}
                  </span>
                  <span className="text-[10px] font-semibold text-ink-muted mb-1.5 tabular-nums">
                    {primaryPct}%
                  </span>
                  <div
                    className="w-full rounded-t-lg sm:rounded-t-xl transition-all duration-500"
                    style={{
                      height: `${Math.max(primaryH, primaryCount > 0 ? 8 : 2)}%`,
                      backgroundColor: meta.color,
                    }}
                  />
                </div>

                {/* Secondary Bar */}
                <div className="flex flex-col items-center justify-end h-full w-10 sm:w-16">
                  <span
                    className="font-heading text-base sm:text-xl font-bold tabular-nums leading-none mb-1 opacity-80"
                    style={{ color: meta.color }}
                  >
                    {secondaryCount}
                  </span>
                  <span className="text-[10px] font-semibold text-ink-muted mb-1.5 tabular-nums">
                    {secondaryPct}%
                  </span>
                  <div
                    className="w-full rounded-t-lg sm:rounded-t-xl transition-all duration-500 border-2 border-b-0"
                    style={{
                      height: `${Math.max(secondaryH, secondaryCount > 0 ? 8 : 2)}%`,
                      backgroundColor: meta.softBg,
                      borderColor: meta.color,
                    }}
                  />
                </div>
              </div>

              {/* X-Axis Labels */}
              <div className="mt-2.5 text-center">
                <p
                  className="font-heading text-base font-extrabold"
                  style={{ color: meta.color }}
                >
                  {meta.fullLabel}
                </p>
                <p className="text-[11px] text-ink-muted mt-0.5 line-clamp-2 max-w-[220px]">
                  {meta.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Top Voice Pairings Strip */}
      {distribution.pairingCounts.length > 0 ? (
        <div className="pt-3 border-t border-line flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted mr-1">
            Top Primary + Secondary Pairings:
          </span>
          {distribution.pairingCounts.slice(0, 6).map((pair) => {
            const pMeta = VOICE_META[pair.primary];
            const sMeta = VOICE_META[pair.secondary];
            return (
              <span
                key={`${pair.primary}-${pair.secondary}`}
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold border"
                style={{
                  backgroundColor: pMeta.softBg,
                  borderColor: pMeta.borderColor,
                  color: pMeta.color,
                }}
              >
                <span>
                  {pMeta.shortLabel} + {sMeta.shortLabel}
                </span>
                <span className="rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] font-mono text-ink">
                  {pair.count}
                </span>
              </span>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

