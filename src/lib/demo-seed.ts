import {
  AttendanceMode,
  MAX_CONCURRENT_PARTICIPANTS,
  MoveNumber,
  MoveRanking,
  OptionId,
  Organization,
  ParticipantRankings,
  ParticipantRecord,
  SessionPhase,
} from "./quiz-data";

interface DemoArchetype {
  nickname: string;
  organization: Organization;
  attendanceMode: AttendanceMode;
  rankings: Record<MoveNumber, MoveRanking>;
}

const DEMO_ROSTER: DemoArchetype[] = [
  {
    nickname: "Sec. Maya",
    organization: "Forum for the Future",
    attendanceMode: "In-Room",
    rankings: {
      1: ["C", "A", "B"],
      2: ["B", "C", "A"],
      3: ["A", "B", "C"],
      4: ["B", "A", "C"],
      5: ["C", "B", "A"],
    },
  },
  {
    nickname: "Sec. Marco",
    organization: "ICSC",
    attendanceMode: "Online",
    rankings: {
      1: ["A", "C", "B"],
      2: ["C", "B", "A"],
      3: ["B", "A", "C"],
      4: ["A", "B", "C"],
      5: ["B", "C", "A"],
    },
  },
  {
    nickname: "Sec. Elena",
    organization: "The CentRE",
    attendanceMode: "In-Room",
    rankings: {
      1: ["B", "A", "C"],
      2: ["A", "C", "B"],
      3: ["C", "B", "A"],
      4: ["C", "A", "B"],
      5: ["A", "B", "C"],
    },
  },
  {
    nickname: "Sec. Paolo",
    organization: "FES Philippines",
    attendanceMode: "Online",
    rankings: {
      1: ["C", "B", "A"],
      2: ["C", "A", "B"],
      3: ["A", "C", "B"], // Breaks H3/H2 tie
      4: ["A", "B", "C"],
      5: ["C", "A", "B"],
    },
  },
  {
    nickname: "Sec. Tala",
    organization: "Oxfam Pilipinas",
    attendanceMode: "In-Room",
    rankings: {
      1: ["C", "A", "B"],
      2: ["B", "A", "C"],
      3: ["A", "B", "C"],
      4: ["B", "C", "A"],
      5: ["C", "B", "A"],
    },
  },
  {
    nickname: "Sec. Rafael",
    organization: "BHRRC",
    attendanceMode: "Online",
    rankings: {
      1: ["A", "B", "C"],
      2: ["C", "A", "B"],
      3: ["B", "A", "C"],
      4: ["A", "C", "B"],
      5: ["B", "A", "C"],
    },
  },
  {
    nickname: "Sec. Amihan",
    organization: "Ocean Energy Pathway (OEP)",
    attendanceMode: "In-Room",
    rankings: {
      1: ["A", "C", "B"],
      2: ["C", "B", "A"],
      3: ["B", "A", "C"],
      4: ["A", "B", "C"],
      5: ["B", "C", "A"],
    },
  },
  {
    nickname: "Sec. Gabriel",
    organization: "Secretariat / Guest",
    attendanceMode: "Online",
    rankings: {
      1: ["B", "A", "C"],
      2: ["A", "C", "B"],
      3: ["B", "C", "A"],
      4: ["C", "A", "B"],
      5: ["A", "B", "C"],
    },
  },
  {
    nickname: "Sec. Clarissa",
    organization: "ICSC",
    attendanceMode: "In-Room",
    rankings: {
      1: ["A", "C", "B"],
      2: ["B", "C", "A"],
      3: ["A", "B", "C"],
      4: ["A", "B", "C"],
      5: ["C", "B", "A"],
    },
  },
  {
    nickname: "Sec. Anton",
    organization: "Forum for the Future",
    attendanceMode: "Online",
    rankings: {
      1: ["C", "A", "B"],
      2: ["C", "B", "A"],
      3: ["B", "A", "C"],
      4: ["B", "A", "C"],
      5: ["B", "C", "A"],
    },
  },
  {
    nickname: "Sec. Marisol",
    organization: "Oxfam Pilipinas",
    attendanceMode: "In-Room",
    rankings: {
      1: ["C", "B", "A"],
      2: ["B", "A", "C"],
      3: ["A", "C", "B"],
      4: ["B", "C", "A"],
      5: ["C", "A", "B"],
    },
  },
  {
    nickname: "Sec. Diego",
    organization: "The CentRE",
    attendanceMode: "Online",
    rankings: {
      1: ["B", "A", "C"],
      2: ["A", "B", "C"],
      3: ["C", "B", "A"],
      4: ["C", "A", "B"],
      5: ["A", "C", "B"],
    },
  },
];

function rankingsUpToPhase(
  full: Record<MoveNumber, MoveRanking>,
  phase: SessionPhase
): ParticipantRankings {
  if (phase === "lobby") return {};
  if (phase === "scoreboard") return { ...full };
  const activeMove = Number(phase.replace("move-", "")) as MoveNumber;
  const subset: ParticipantRankings = {};
  for (let m = 1; m <= activeMove; m++) {
    subset[m as MoveNumber] = full[m as MoveNumber];
  }
  return subset;
}

export function generateDemoParticipants(
  existing: ParticipantRecord[],
  phase: SessionPhase
): ParticipantRecord[] {
  const slotsAvailable = Math.max(
    0,
    MAX_CONCURRENT_PARTICIPANTS - existing.length
  );
  if (slotsAvailable === 0) return [];

  const existingNames = new Set(
    existing.map((p) => p.nickname.toLowerCase().trim())
  );
  const candidates = DEMO_ROSTER.filter(
    (d) => !existingNames.has(d.nickname.toLowerCase().trim())
  );

  // Add up to 8 at a time (or whatever fits up to 20)
  const batchSize = Math.min(slotsAvailable, candidates.length > 0 ? Math.min(candidates.length, 8) : slotsAvailable);
  const now = Date.now();
  const created: ParticipantRecord[] = [];

  for (let i = 0; i < batchSize; i++) {
    const template = candidates[i] ?? DEMO_ROSTER[(existing.length + i) % DEMO_ROSTER.length];
    const suffix = candidates[i] ? "" : ` ${existing.length + i + 1}`;
    // Stagger joinedAt timestamps so "Last-In, First-On-Mic" has realistic arrival ordering
    const joinedAt = new Date(now - (batchSize - i) * 18_000).toISOString();
    const id = `demo-${now}-${i}-${Math.random().toString(36).slice(2, 7)}`;

    // Rotate options slightly if reusing templates
    const rankings = rankingsUpToPhase(template.rankings, phase);

    created.push({
      id,
      nickname: `${template.nickname}${suffix}`,
      organization: template.organization,
      attendanceMode: template.attendanceMode,
      joinedAt,
      lastSeenAt: new Date(now).toISOString(),
      rankings,
    });
  }

  return created;
}

/**
 * When advancing moves in demo mode, auto-fill rankings for demo participants
 * so a solo facilitator can experience the full lock-in progress & scoreboard.
 */
export function fillMissingDemoRankingsForMove(
  participants: ParticipantRecord[],
  moveNumber: MoveNumber
): ParticipantRecord[] {
  const presets: MoveRanking[] = [
    ["A", "B", "C"],
    ["B", "A", "C"],
    ["C", "A", "B"],
    ["A", "C", "B"],
    ["B", "C", "A"],
    ["C", "B", "A"],
  ];

  return participants.map((p, idx) => {
    if (!p.id.startsWith("demo-")) return p;
    if (p.rankings[moveNumber]) return p;
    const rosterMatch = DEMO_ROSTER.find(
      (r) => r.nickname === p.nickname.replace(/\s+\d+$/, "")
    );
    const nextRank: MoveRanking =
      rosterMatch?.rankings[moveNumber] ??
      (presets[(idx + moveNumber) % presets.length] as [OptionId, OptionId, OptionId]);
    return {
      ...p,
      lastSeenAt: new Date().toISOString(),
      rankings: {
        ...p.rankings,
        [moveNumber]: nextRank,
      },
    };
  });
}
