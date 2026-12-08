export const MAX_CONCURRENT_PARTICIPANTS = 20;
export const HEARTBEAT_INTERVAL_MS = 15_000;
export const DEFAULT_HOST_PIN =
  process.env.NEXT_PUBLIC_HOST_PIN?.trim() || "REI2026";

export type AttendanceMode = "In-Room" | "Online";
export type OptionId = "A" | "B" | "C";
export type VoiceId = "H1" | "H2" | "H3";
export type MoveNumber = 1 | 2 | 3 | 4 | 5;

export type SessionPhase =
  | "lobby"
  | "move-1"
  | "move-2"
  | "move-3"
  | "move-4"
  | "move-5"
  | "scoreboard";

export const PHASE_ORDER: SessionPhase[] = [
  "lobby",
  "move-1",
  "move-2",
  "move-3",
  "move-4",
  "move-5",
  "scoreboard",
];

export const ORGANIZATIONS = [
  "Forum for the Future",
  "The CentRE",
  "ICSC",
  "FES Philippines",
  "Oxfam Pilipinas",
  "BHRRC",
  "Ocean Energy Pathway (OEP)",
  "Secretariat / Guest",
] as const;

export type Organization = (typeof ORGANIZATIONS)[number];

export interface MoveOption {
  id: OptionId;
  text: string;
}

export interface QuizMove {
  number: MoveNumber;
  phase: SessionPhase;
  eyebrow: string;
  title: string;
  prompt: string;
  options: [MoveOption, MoveOption, MoveOption];
}

export const LOBBY_COPY = {
  headline: "Congratulations, Secretary!",
  subhead:
    "Malacañang just called. Against your better judgment, you said yes—you are now the Secretary of the Department of Energy. Survive your term in five moves.",
} as const;

export const QUIZ_MOVES: QuizMove[] = [
  {
    number: 1,
    phase: "move-1",
    eyebrow: "Move 1 of 5 · Day One",
    title: "Day One: The Ambush Press Conference",
    prompt:
      "You haven't even found the coffee machine at the Energy Center in BGC yet, and beat reporters are already shoving mics in your face asking for your #1 priority. What's your opening soundbite?",
    options: [
      {
        id: "A",
        text: "“We're clearing the traffic jam—purging stalled contracts, fast-tracking grid-ready solar-plus-storage, and getting DOE, ERC, and NGCP to finally read from the same spreadsheet.”",
      },
      {
        id: "B",
        text: "“My job is simple: keep the lights on, keep bills predictable, and get us through summer with zero Yellow or Red Alerts.”",
      },
      {
        id: "C",
        text: "“We're ending the era of imported fossil dependence and top-down power—by the time I leave, communities and LGUs will be co-owning a clean, regenerative grid.”",
      },
    ],
  },
  {
    number: 2,
    phase: "move-2",
    eyebrow: "Move 2 of 5 · Month Two",
    title: "Month Two: The 2:00 AM Crisis Call",
    prompt:
      "Your phone blows up. Global tensions just spiked fuel prices, two aging coal plants tripped, and Luzon is staring down rotating brownouts by 2:00 PM. What's your first directive?",
    options: [
      {
        id: "A",
        text: "Activate the emergency playbook—lock down reserve margins, tap the Interruptible Load Program, and deploy fuel buffers so the grid holds and households don't get hit with immediate bill shock.",
      },
      {
        id: "B",
        text: "Go on morning TV and use the crisis as political cover to announce a permanent break from automatic fuel pass-throughs—declaring local, community-owned renewables a matter of national security.",
      },
      {
        id: "C",
        text: "Haul NGCP, distribution utilities, and major commercial loads into a 7:00 AM war room to dispatch every megawatt of flexible storage and fast-track hybrid microgrids in the hardest-hit off-grid islands.",
      },
    ],
  },
  {
    number: 3,
    phase: "move-3",
    eyebrow: "Move 3 of 5 · Month Six",
    title: "Month Six: The Senate Hearing",
    prompt:
      "You're in the hot seat on live TV. A Senator holds up a viral map: a utility-scale RE project has a DOE contract and a “Green Lane” fast-track stamp, but it overlaps with ancestral domains and municipal fishing waters—and the local mayor is furious. How do you handle the grilling?",
    options: [
      {
        id: "A",
        text: "Flip the script on the committee—admit the old “lowest-bid, top-down” auction model is broken, and pitch a new rule requiring host communities and IPs to hold equity stakes in projects built on their land.",
      },
      {
        id: "B",
        text: "Own the gap publicly—pause the Notice to Proceed and announce a joint DOE–DENR–NCIP–LGU digital mapping check so no future auction awards a site before social and ecological clearances are verified.",
      },
      {
        id: "C",
        text: "Stand firm on the legal process—remind the committee the developer followed existing statutory rules, and warn that pulling permits mid-stream will spook investors and blow our national supply targets.",
      },
    ],
  },
  {
    number: 4,
    phase: "move-4",
    eyebrow: "Move 4 of 5 · Year One",
    title: "Year One: The 15-Minute Malacañang Pitch",
    prompt:
      "You get a rare 15-minute slot with the President and the economic managers. They're willing to spend political capital on one flagship energy push this year. What do you put on the table?",
    options: [
      {
        id: "A",
        text: "A “Use-It-or-Lose-It” Market Reform—pruning speculative contract hoarding, running regular battery-storage auctions, and removing red tape so electric cooperatives can embrace rooftop solar and prosumers.",
      },
      {
        id: "B",
        text: "A full rewrite of EPIRA—replacing the 25-year-old “least-cost, centralized baseload” paradigm with a “most-benefit,” circular, and democratically governed archipelagic energy system.",
      },
      {
        id: "C",
        text: "A Grid & Reserve Modernization Package—hardening transmission backbones, enforcing strict power plant maintenance schedules, and beefing up our national energy resiliency fund.",
      },
    ],
  },
  {
    number: 5,
    phase: "move-5",
    eyebrow: "Move 5 of 5 · Year Three",
    title: "Year Three: The Desk-Drawer Memo",
    prompt:
      "Your term is up, and you're leaving a handwritten note in the top drawer for the next DOE Secretary. What are you proudest of leaving behind?",
    options: [
      {
        id: "A",
        text: "“I'm handing you a calm, reliable grid, lower price volatility, and a department whose rules investors and consumers can actually trust.”",
      },
      {
        id: "B",
        text: "“I built the bridges—the interagency data tools, the bankable storage pilots, and the clean auction pipelines that make the 2030 transition unstoppable.”",
      },
      {
        id: "C",
        text: "“I broke the old mental model—nobody in this building talks about 'megawatts at any cost' anymore; energy is now treated as a shared, regenerative public good.”",
      },
    ],
  },
];

/**
 * Tuple representing [1st choice, 2nd choice, 3rd choice]
 */
export type MoveRanking = [OptionId, OptionId, OptionId];

export type ParticipantRankings = Partial<Record<MoveNumber, MoveRanking>>;

export interface ParticipantRecord {
  id: string;
  nickname: string;
  organization: Organization;
  attendanceMode: AttendanceMode;
  joinedAt: string; // ISO timestamp
  lastSeenAt: string; // ISO timestamp
  rankings: ParticipantRankings;
}

export interface QuizSessionState {
  phase: SessionPhase;
  updatedAt: string;
  sessionVersion: number;
  participants: ParticipantRecord[];
}

export function getMoveForPhase(phase: SessionPhase): QuizMove | null {
  return QUIZ_MOVES.find((m) => m.phase === phase) ?? null;
}

export function getPhaseIndex(phase: SessionPhase): number {
  return PHASE_ORDER.indexOf(phase);
}
