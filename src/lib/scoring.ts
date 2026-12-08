import type {
  MoveNumber,
  MoveRanking,
  OptionId,
  ParticipantRecord,
  VoiceId,
} from "./quiz-data";

export type { VoiceId };

export interface VoiceMetadata {
  id: VoiceId;
  shortLabel: string;
  title: string;
  fullLabel: string;
  color: string;
  softBg: string;
  borderColor: string;
  description: string;
}

export const VOICE_META: Record<VoiceId, VoiceMetadata> = {
  H1: {
    id: "H1",
    shortLabel: "H1",
    title: "Stability",
    fullLabel: "H1 — Stability",
    color: "#A67A41",
    softBg: "#FAF3E8",
    borderColor: "#E4D0B2",
    description:
      "Protects grid reliability, predictable bills, legal continuity, and operational discipline today.",
  },
  H2: {
    id: "H2",
    shortLabel: "H2",
    title: "Transition",
    fullLabel: "H2 — Transition",
    color: "#004FFF",
    softBg: "#EDF3FF",
    borderColor: "#BFD4FF",
    description:
      "Builds practical bridges—interagency coordination, flexible storage, and market reforms that unlock 2030.",
  },
  H3: {
    id: "H3",
    shortLabel: "H3",
    title: "Transformation",
    fullLabel: "H3 — Transformation",
    color: "#006D77",
    softBg: "#E9F5F6",
    borderColor: "#B3D9DC",
    description:
      "Reimagines the energy system around community co-ownership, justice, and regenerative public value.",
  },
};

export const ALL_VOICES: VoiceId[] = ["H1", "H2", "H3"];

/**
 * Hidden Option-to-Voice mapping per move.
 * Never exposed in UI prior to Screen 6 (Scoreboard Reveal).
 */
export const MOVE_OPTION_TO_VOICE: Record<MoveNumber, Record<OptionId, VoiceId>> = {
  1: { A: "H2", B: "H1", C: "H3" },
  2: { A: "H1", B: "H3", C: "H2" },
  3: { A: "H3", B: "H2", C: "H1" }, // Tie-breaker move
  4: { A: "H2", B: "H3", C: "H1" },
  5: { A: "H1", B: "H2", C: "H3" },
};

const RANK_WEIGHTS: [number, number, number] = [2, 1, 0];
export const MAX_TOTAL_POINTS = 15;

export interface ParticipantScoreProfile {
  participant: ParticipantRecord;
  scores: Record<VoiceId, number>;
  totalPoints: number;
  completedMoves: number;
  primaryVoice: VoiceId;
  secondaryVoice: VoiceId;
  leastUsedVoice: VoiceId;
  tieBrokenByMove3: boolean;
  insight: string;
}

const PAIR_INSIGHTS: Partial<Record<`${VoiceId}-${VoiceId}`, string>> = {
  "H1-H2":
    "You lead as a Steady Grid Guardian with a reformer's toolkit—protecting today's reliability while pragmatically clearing bottlenecks for clean energy.",
  "H1-H3":
    "You pair operational discipline with a bold long-term compass—insisting the lights stay on today even as you challenge who the system should ultimately serve.",
  "H2-H1":
    "You govern as a Pragmatic Bridge-Builder—unclogging interagency rules and storage markets while keeping investor confidence and grid stability intact.",
  "H2-H3":
    "You operate as a Catalytic System Reformer—using market rules, mapping tools, and flexible infrastructure as stepping stones toward community-owned transformation.",
  "H3-H1":
    "You are a Grounded Visionary—pushing to rewrite the mental model of Philippine energy while respecting the operational realities of keeping households powered.",
  "H3-H2":
    "You lead as a Transformative Architect—anchoring every decision in regenerative public good and backing that vision with concrete institutional bridges.",
};

function getMove3VoicePoints(ranking?: MoveRanking): Record<VoiceId, number> {
  const result: Record<VoiceId, number> = { H1: 0, H2: 0, H3: 0 };
  if (!ranking) return result;
  ranking.forEach((optId, idx) => {
    const voice = MOVE_OPTION_TO_VOICE[3][optId];
    result[voice] = RANK_WEIGHTS[idx];
  });
  return result;
}

export function scoreParticipant(
  participant: ParticipantRecord
): ParticipantScoreProfile {
  const scores: Record<VoiceId, number> = { H1: 0, H2: 0, H3: 0 };
  let completedMoves = 0;

  ([1, 2, 3, 4, 5] as MoveNumber[]).forEach((moveNum) => {
    const ranking = participant.rankings[moveNum];
    if (!ranking || ranking.length !== 3) return;
    completedMoves += 1;
    ranking.forEach((optId, idx) => {
      const voice = MOVE_OPTION_TO_VOICE[moveNum][optId];
      scores[voice] += RANK_WEIGHTS[idx];
    });
  });

  const move3Scores = getMove3VoicePoints(participant.rankings[3]);
  let tieBrokenByMove3 = false;

  const sortedVoices = [...ALL_VOICES].sort((a, b) => {
    if (scores[b] !== scores[a]) {
      return scores[b] - scores[a];
    }
    if (move3Scores[b] !== move3Scores[a]) {
      tieBrokenByMove3 = true;
      return move3Scores[b] - move3Scores[a];
    }
    return ALL_VOICES.indexOf(a) - ALL_VOICES.indexOf(b);
  });

  const [primaryVoice, secondaryVoice, leastUsedVoice] = sortedVoices as [
    VoiceId,
    VoiceId,
    VoiceId,
  ];

  const totalPoints = scores.H1 + scores.H2 + scores.H3;
  const insight =
    PAIR_INSIGHTS[`${primaryVoice}-${secondaryVoice}`] ??
    VOICE_META[primaryVoice].description;

  return {
    participant,
    scores,
    totalPoints,
    completedMoves,
    primaryVoice,
    secondaryVoice,
    leastUsedVoice,
    tieBrokenByMove3,
    insight,
  };
}

export interface CabinetDistribution {
  counts: Record<VoiceId, number>;
  secondaryCounts: Record<VoiceId, number>;
  pairingCounts: Array<{ primary: VoiceId; secondary: VoiceId; count: number }>;
  total: number;
  profiles: ParticipantScoreProfile[];
}

export function computeCabinetDistribution(
  participants: ParticipantRecord[]
): CabinetDistribution {
  const profiles = participants.map(scoreParticipant);
  const counts: Record<VoiceId, number> = { H1: 0, H2: 0, H3: 0 };
  const secondaryCounts: Record<VoiceId, number> = { H1: 0, H2: 0, H3: 0 };
  const pairMap = new Map<string, { primary: VoiceId; secondary: VoiceId; count: number }>();

  for (const p of profiles) {
    if (p.completedMoves > 0) {
      counts[p.primaryVoice] += 1;
      secondaryCounts[p.secondaryVoice] += 1;
      const key = `${p.primaryVoice}-${p.secondaryVoice}`;
      const existing = pairMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        pairMap.set(key, {
          primary: p.primaryVoice,
          secondary: p.secondaryVoice,
          count: 1,
        });
      }
    }
  }

  const pairingCounts = Array.from(pairMap.values()).sort(
    (a, b) => b.count - a.count
  );

  return {
    counts,
    secondaryCounts,
    pairingCounts,
    total: profiles.filter((p) => p.completedMoves > 0).length,
    profiles,
  };
}

/**
 * Generates a concise, facilitator-ready synthesis of how the group voted
 * across Primary and Secondary Three Horizons voices.
 */
export function buildGroupSynthesis(distribution: CabinetDistribution): string {
  const { counts, secondaryCounts, total } = distribution;
  if (total === 0) {
    return "Waiting for Cabinet members to lock in their moves before synthesizing the room.";
  }

  const byPrimary = [...ALL_VOICES].sort((a, b) => counts[b] - counts[a]);
  const topPrimaryCount = counts[byPrimary[0]];
  const primaryLeaders = byPrimary.filter((v) => counts[v] === topPrimaryCount);

  const bySecondary = [...ALL_VOICES].sort(
    (a, b) => secondaryCounts[b] - secondaryCounts[a]
  );
  const topSecondaryCount = secondaryCounts[bySecondary[0]];
  const secondaryLeaders = bySecondary.filter(
    (v) => secondaryCounts[v] === topSecondaryCount
  );

  const lowestPrimaryCount = counts[byPrimary[byPrimary.length - 1]];
  const quietestVoices = byPrimary.filter((v) => counts[v] === lowestPrimaryCount);

  const pct = (n: number) => Math.round((n / total) * 100);

  let leadSentence: string;
  if (primaryLeaders.length === 3) {
    leadSentence = `The Cabinet is evenly balanced across all three voices (${counts.H1} each in H1, H2, and H3), giving the room natural creative tension.`;
  } else if (primaryLeaders.length === 2) {
    const [v1, v2] = primaryLeaders;
    leadSentence = `The room is split at the top between ${VOICE_META[v1].fullLabel} and ${VOICE_META[v2].fullLabel} (${topPrimaryCount} each, ${pct(topPrimaryCount)}% apiece).`;
  } else {
    const leader = primaryLeaders[0];
    const leadPct = pct(topPrimaryCount);
    const descriptor =
      leadPct >= 60 ? "strongly leans toward" : "leads with";
    leadSentence = `The Cabinet ${descriptor} ${VOICE_META[leader].fullLabel} as its primary instinct (${topPrimaryCount} of ${total}, ${leadPct}%).`;
  }

  let secondSentence = "";
  if (secondaryLeaders.length === 1 && topSecondaryCount > 0) {
    const sec = secondaryLeaders[0];
    secondSentence = ` ${VOICE_META[sec].fullLabel} shows up most frequently as the supporting secondary voice (${topSecondaryCount} of ${total}, ${pct(topSecondaryCount)}%).`;
  } else if (secondaryLeaders.length === 2 && topSecondaryCount > 0) {
    const [s1, s2] = secondaryLeaders;
    secondSentence = ` ${VOICE_META[s1].shortLabel} ${VOICE_META[s1].title} and ${VOICE_META[s2].shortLabel} ${VOICE_META[s2].title} tie as the strongest supporting secondary voices (${topSecondaryCount} each).`;
  }

  let blindSpotSentence = "";
  if (primaryLeaders.length < 3 && quietestVoices.length === 1) {
    const quiet = quietestVoices[0];
    if (lowestPrimaryCount === 0) {
      blindSpotSentence = ` Notably, no one led with ${VOICE_META[quiet].fullLabel}—worth keeping an eye on as a potential blind spot.`;
    } else {
      blindSpotSentence = ` ${VOICE_META[quiet].fullLabel} is the quietest primary voice in the room (${lowestPrimaryCount} of ${total}).`;
    }
  }

  return `${leadSentence}${secondSentence}${blindSpotSentence}`;
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildScoreboardCsv(profiles: ParticipantScoreProfile[]): string {
  const headers = [
    "Nickname",
    "Organization",
    "Joined At",
    "Completed Moves",
    "Primary Voice",
    "Secondary Voice",
    "Least-Used Voice",
    "H1 Stability (pts)",
    "H2 Transition (pts)",
    "H3 Transformation (pts)",
    "Tie Broken By Move 3",
    "Move 1 Rank (1st>2nd>3rd)",
    "Move 2 Rank (1st>2nd>3rd)",
    "Move 3 Rank (1st>2nd>3rd)",
    "Move 4 Rank (1st>2nd>3rd)",
    "Move 5 Rank (1st>2nd>3rd)",
  ];

  const rows = profiles.map((p) => [
    p.participant.nickname,
    p.participant.organization,
    p.participant.joinedAt,
    p.completedMoves,
    VOICE_META[p.primaryVoice].fullLabel,
    VOICE_META[p.secondaryVoice].fullLabel,
    VOICE_META[p.leastUsedVoice].fullLabel,
    p.scores.H1,
    p.scores.H2,
    p.scores.H3,
    p.tieBrokenByMove3 ? "Yes" : "No",
    p.participant.rankings[1]?.join(" > ") ?? "",
    p.participant.rankings[2]?.join(" > ") ?? "",
    p.participant.rankings[3]?.join(" > ") ?? "",
    p.participant.rankings[4]?.join(" > ") ?? "",
    p.participant.rankings[5]?.join(" > ") ?? "",
  ]);

  return [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ].join("\n");
}

export function buildScoreboardJson(profiles: ParticipantScoreProfile[]): string {
  const distribution = computeCabinetDistribution(
    profiles.map((p) => p.participant)
  );
  const payload = {
    exportedAt: new Date().toISOString(),
    app: "Congratulations, Secretary! — REI Philippines Steering Committee",
    summary: {
      totalParticipants: profiles.length,
      completedRespondents: distribution.total,
      primaryVoiceBreakdown: {
        "H1 — Stability": distribution.counts.H1,
        "H2 — Transition": distribution.counts.H2,
        "H3 — Transformation": distribution.counts.H3,
      },
    },
    participants: profiles.map((p) => ({
      id: p.participant.id,
      nickname: p.participant.nickname,
      organization: p.participant.organization,
      joinedAt: p.participant.joinedAt,
      completedMoves: p.completedMoves,
      scores: p.scores,
      primaryVoice: VOICE_META[p.primaryVoice].fullLabel,
      secondaryVoice: VOICE_META[p.secondaryVoice].fullLabel,
      leastUsedVoice: VOICE_META[p.leastUsedVoice].fullLabel,
      tieBrokenByMove3: p.tieBrokenByMove3,
      insight: p.insight,
      rankings: p.participant.rankings,
    })),
  };
  return JSON.stringify(payload, null, 2);
}
