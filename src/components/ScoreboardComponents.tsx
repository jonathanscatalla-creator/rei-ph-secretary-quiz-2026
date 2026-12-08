"use client";

import React from "react";
import {
  ALL_VOICES,
  CabinetDistribution,
  MAX_TOTAL_POINTS,
  ParticipantScoreProfile,
  VOICE_META,
  VoiceId,
} from "@/lib/scoring";
import { Building2, MapPin, Monitor, Sparkles } from "lucide-react";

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
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 border ${
              participant.attendanceMode === "In-Room"
                ? "bg-canvas text-ink border-line"
                : "bg-brand-blue/5 text-brand-blue border-brand-blue/20"
            }`}
          >
            {participant.attendanceMode === "In-Room" ? (
              <MapPin className="h-3 w-3" />
            ) : (
              <Monitor className="h-3 w-3" />
            )}
            {participant.attendanceMode}
          </span>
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
