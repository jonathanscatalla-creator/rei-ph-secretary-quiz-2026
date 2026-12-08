"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AttendanceMode,
  HEARTBEAT_INTERVAL_MS,
  MAX_CONCURRENT_PARTICIPANTS,
  MoveNumber,
  MoveRanking,
  Organization,
  ParticipantRankings,
  ParticipantRecord,
  PHASE_ORDER,
  QuizSessionState,
  SessionPhase,
} from "./quiz-data";
import {
  fillMissingDemoRankingsForMove,
  generateDemoParticipants,
} from "./demo-seed";
import { getSupabaseClient, isSupabaseConfigured } from "./supabase";

const STORAGE_KEY = "rei_secretary_session_v1";
const CHANNEL_NAME = "rei-secretary-quiz-sync-v1";
export const LOCAL_PARTICIPANT_ID_KEY = "rei_secretary_participant_id_v1";
export const LOCAL_RANKINGS_BACKUP_KEY = "rei_secretary_rankings_backup_v1";

export type SyncBackend = "supabase" | "local-demo";

export interface JoinResult {
  status: "joined" | "reconnected" | "full" | "error";
  participant?: ParticipantRecord;
  message?: string;
}

function createInitialState(): QuizSessionState {
  return {
    phase: "lobby",
    updatedAt: new Date().toISOString(),
    sessionVersion: 1,
    participants: [],
  };
}

function readLocalState(): QuizSessionState {
  if (typeof window === "undefined") return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as QuizSessionState;
    if (!parsed || !Array.isArray(parsed.participants)) {
      return createInitialState();
    }
    return parsed;
  } catch {
    return createInitialState();
  }
}

function writeLocalState(next: QuizSessionState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  try {
    const bc = new BroadcastChannel(CHANNEL_NAME);
    bc.postMessage({ type: "STATE_UPDATE", payload: next });
    bc.close();
  } catch {
    // Fallback to storage event in older environments
  }
}

interface SupabaseParticipantRow {
  id: string;
  nickname: string;
  organization: string;
  attendance_mode: string;
  joined_at: string;
  last_seen_at: string;
  rankings: ParticipantRankings | null;
}

function mapSupabaseParticipant(row: SupabaseParticipantRow): ParticipantRecord {
  return {
    id: row.id,
    nickname: row.nickname,
    organization: row.organization as Organization,
    attendanceMode: (row.attendance_mode === "Online"
      ? "Online"
      : "In-Room") as AttendanceMode,
    joinedAt: row.joined_at,
    lastSeenAt: row.last_seen_at,
    rankings: row.rankings ?? {},
  };
}

export function generateParticipantId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `sec-${crypto.randomUUID()}`;
  }
  return `sec-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getSavedParticipantId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(LOCAL_PARTICIPANT_ID_KEY);
}

export function saveParticipantId(id: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_PARTICIPANT_ID_KEY, id);
}

export function clearSavedParticipantId(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(LOCAL_PARTICIPANT_ID_KEY);
  window.localStorage.removeItem(LOCAL_RANKINGS_BACKUP_KEY);
}

export function saveRankingsBackup(
  participantId: string,
  rankings: ParticipantRankings
): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    LOCAL_RANKINGS_BACKUP_KEY,
    JSON.stringify({ participantId, rankings })
  );
}

export function getRankingsBackup(participantId: string): ParticipantRankings {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_RANKINGS_BACKUP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as {
      participantId: string;
      rankings: ParticipantRankings;
    };
    if (parsed.participantId === participantId && parsed.rankings) {
      return parsed.rankings;
    }
    return {};
  } catch {
    return {};
  }
}

export function useQuizSession() {
  const backend: SyncBackend = isSupabaseConfigured()
    ? "supabase"
    : "local-demo";

  const [state, setState] = useState<QuizSessionState>(createInitialState);
  const [isLoaded, setIsLoaded] = useState(false);
  const stateRef = useRef<QuizSessionState>(state);
  stateRef.current = state;

  const fetchSupabaseState = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const [sessionRes, participantsRes] = await Promise.all([
      supabase.from("quiz_session").select("*").eq("id", "live").maybeSingle(),
      supabase
        .from("quiz_participants")
        .select("*")
        .order("joined_at", { ascending: true }),
    ]);

    const phase =
      (sessionRes.data?.phase as SessionPhase | undefined) ?? "lobby";
    const updatedAt =
      (sessionRes.data?.updated_at as string | undefined) ??
      new Date().toISOString();
    const sessionVersion =
      (sessionRes.data?.session_version as number | undefined) ?? 1;
    const participants = (
      (participantsRes.data as SupabaseParticipantRow[] | null) ?? []
    ).map(mapSupabaseParticipant);

    setState({
      phase,
      updatedAt,
      sessionVersion,
      participants,
    });
    setIsLoaded(true);
  }, []);

  // Initialize & subscribe to real-time updates
  useEffect(() => {
    if (backend === "supabase") {
      const supabase = getSupabaseClient();
      if (!supabase) return;

      void fetchSupabaseState();

      const channel = supabase
        .channel("rei-secretary-live")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "quiz_session" },
          () => {
            void fetchSupabaseState();
          }
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "quiz_participants" },
          () => {
            void fetchSupabaseState();
          }
        )
        .subscribe();

      return () => {
        void supabase.removeChannel(channel);
      };
    }

    // Local Demo / BroadcastChannel mode
    const initial = readLocalState();
    setState(initial);
    setIsLoaded(true);

    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel(CHANNEL_NAME);
      bc.onmessage = (event: MessageEvent) => {
        if (event.data?.type === "STATE_UPDATE" && event.data.payload) {
          setState(event.data.payload as QuizSessionState);
        }
      };
    } catch {
      bc = null;
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setState(readLocalState());
      }
    };
    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener("storage", onStorage);
      bc?.close();
    };
  }, [backend, fetchSupabaseState]);

  const refreshState = useCallback(async () => {
    if (backend === "supabase") {
      await fetchSupabaseState();
    } else {
      setState(readLocalState());
    }
  }, [backend, fetchSupabaseState]);

  const updateLocal = useCallback(
    (updater: (prev: QuizSessionState) => QuizSessionState): QuizSessionState => {
      const current = readLocalState();
      const next = updater(current);
      writeLocalState(next);
      setState(next);
      return next;
    },
    []
  );

  // Join session with strict atomic 20-seat cap + returning participant reconnect
  const joinSession = useCallback(
    async (input: {
      id?: string;
      nickname: string;
      organization: Organization;
      attendanceMode: AttendanceMode;
    }): Promise<JoinResult> => {
      const participantId = input.id || generateParticipantId();
      const trimmedNickname = input.nickname.trim();
      if (!trimmedNickname) {
        return { status: "error", message: "Please enter your nickname." };
      }

      if (backend === "supabase") {
        const supabase = getSupabaseClient();
        if (!supabase) {
          return { status: "error", message: "Sync service unavailable." };
        }

        const { data, error } = await supabase.rpc("join_quiz_session", {
          p_id: participantId,
          p_nickname: trimmedNickname,
          p_organization: input.organization,
          p_attendance_mode: input.attendanceMode,
        });

        if (error) {
          return { status: "error", message: error.message };
        }

        const result = data as {
          status: "joined" | "reconnected" | "full";
          participant?: SupabaseParticipantRow;
        };

        if (result.status === "full") {
          await fetchSupabaseState();
          return { status: "full" };
        }

        const mapped = result.participant
          ? mapSupabaseParticipant(result.participant)
          : undefined;
        if (mapped) {
          saveParticipantId(mapped.id);
        }
        await fetchSupabaseState();
        return { status: result.status, participant: mapped };
      }

      // Local Demo atomic check
      const current = readLocalState();
      const existing = current.participants.find((p) => p.id === participantId);
      const now = new Date().toISOString();

      if (existing) {
        const updated: ParticipantRecord = {
          ...existing,
          lastSeenAt: now,
        };
        updateLocal((prev) => ({
          ...prev,
          updatedAt: now,
          participants: prev.participants.map((p) =>
            p.id === participantId ? updated : p
          ),
        }));
        saveParticipantId(updated.id);
        return { status: "reconnected", participant: updated };
      }

      if (current.participants.length >= MAX_CONCURRENT_PARTICIPANTS) {
        setState(current);
        return { status: "full" };
      }

      const backupRankings = getRankingsBackup(participantId);
      const created: ParticipantRecord = {
        id: participantId,
        nickname: trimmedNickname,
        organization: input.organization,
        attendanceMode: input.attendanceMode,
        joinedAt: now,
        lastSeenAt: now,
        rankings: backupRankings,
      };

      updateLocal((prev) => ({
        ...prev,
        updatedAt: now,
        participants: [...prev.participants, created],
      }));
      saveParticipantId(created.id);
      return { status: "joined", participant: created };
    },
    [backend, fetchSupabaseState, updateLocal]
  );

  // Submit / lock in ranking for a move
  const submitMoveRanking = useCallback(
    async (
      participantId: string,
      moveNumber: MoveNumber,
      ranking: MoveRanking
    ): Promise<void> => {
      const now = new Date().toISOString();

      if (backend === "supabase") {
        const supabase = getSupabaseClient();
        if (!supabase) return;
        const current = stateRef.current.participants.find(
          (p) => p.id === participantId
        );
        const nextRankings: ParticipantRankings = {
          ...(current?.rankings ?? {}),
          [moveNumber]: ranking,
        };
        saveRankingsBackup(participantId, nextRankings);

        await supabase
          .from("quiz_participants")
          .update({ rankings: nextRankings, last_seen_at: now })
          .eq("id", participantId);
        await fetchSupabaseState();
        return;
      }

      updateLocal((prev) => {
        const participants = prev.participants.map((p) => {
          if (p.id !== participantId) return p;
          const nextRankings: ParticipantRankings = {
            ...p.rankings,
            [moveNumber]: ranking,
          };
          saveRankingsBackup(participantId, nextRankings);
          return {
            ...p,
            lastSeenAt: now,
            rankings: nextRankings,
          };
        });
        return { ...prev, updatedAt: now, participants };
      });
    },
    [backend, fetchSupabaseState, updateLocal]
  );

  // 15-second heartbeat for active presence
  const sendHeartbeat = useCallback(
    async (participantId: string): Promise<void> => {
      const now = new Date().toISOString();
      if (backend === "supabase") {
        const supabase = getSupabaseClient();
        if (!supabase) return;
        await supabase
          .from("quiz_participants")
          .update({ last_seen_at: now })
          .eq("id", participantId);
        return;
      }

      const current = readLocalState();
      if (!current.participants.some((p) => p.id === participantId)) return;
      updateLocal((prev) => ({
        ...prev,
        participants: prev.participants.map((p) =>
          p.id === participantId ? { ...p, lastSeenAt: now } : p
        ),
      }));
    },
    [backend, updateLocal]
  );

  // Host: Set active phase (syncs all participants simultaneously)
  const setPhase = useCallback(
    async (nextPhase: SessionPhase): Promise<void> => {
      const now = new Date().toISOString();

      if (backend === "supabase") {
        const supabase = getSupabaseClient();
        if (!supabase) return;

        // If demo participants exist and we are moving to a move/scoreboard, auto-populate demo rankings
        const demoParticipants = stateRef.current.participants.filter((p) =>
          p.id.startsWith("demo-")
        );
        if (demoParticipants.length > 0 && nextPhase !== "lobby") {
          const targetMove =
            nextPhase === "scoreboard"
              ? 5
              : (Number(nextPhase.replace("move-", "")) as MoveNumber);
          let updatedList = stateRef.current.participants;
          for (let m = 1; m <= targetMove; m++) {
            updatedList = fillMissingDemoRankingsForMove(
              updatedList,
              m as MoveNumber
            );
          }
          const changedDemos = updatedList.filter((p) =>
            p.id.startsWith("demo-")
          );
          await Promise.all(
            changedDemos.map((p) =>
              supabase
                .from("quiz_participants")
                .update({ rankings: p.rankings, last_seen_at: now })
                .eq("id", p.id)
            )
          );
        }

        await supabase
          .from("quiz_session")
          .update({ phase: nextPhase, updated_at: now })
          .eq("id", "live");
        await fetchSupabaseState();
        return;
      }

      updateLocal((prev) => {
        let participants = prev.participants;
        if (nextPhase !== "lobby") {
          const targetMove =
            nextPhase === "scoreboard"
              ? 5
              : (Number(nextPhase.replace("move-", "")) as MoveNumber);
          for (let m = 1; m <= targetMove; m++) {
            participants = fillMissingDemoRankingsForMove(
              participants,
              m as MoveNumber
            );
          }
        }
        return {
          ...prev,
          phase: nextPhase,
          updatedAt: now,
          participants,
        };
      });
    },
    [backend, fetchSupabaseState, updateLocal]
  );

  const goNextPhase = useCallback(async () => {
    const idx = PHASE_ORDER.indexOf(stateRef.current.phase);
    if (idx < PHASE_ORDER.length - 1) {
      await setPhase(PHASE_ORDER[idx + 1]);
    }
  }, [setPhase]);

  const goPrevPhase = useCallback(async () => {
    const idx = PHASE_ORDER.indexOf(stateRef.current.phase);
    if (idx > 0) {
      await setPhase(PHASE_ORDER[idx - 1]);
    }
  }, [setPhase]);

  // Host: Free a participant slot immediately
  const freeSlot = useCallback(
    async (participantId: string): Promise<void> => {
      const now = new Date().toISOString();
      if (backend === "supabase") {
        const supabase = getSupabaseClient();
        if (!supabase) return;
        await supabase
          .from("quiz_participants")
          .delete()
          .eq("id", participantId);
        await fetchSupabaseState();
        return;
      }

      updateLocal((prev) => ({
        ...prev,
        updatedAt: now,
        participants: prev.participants.filter((p) => p.id !== participantId),
      }));
    },
    [backend, fetchSupabaseState, updateLocal]
  );

  // Host: Seed Demo Cabinet (adds sample participants up to 20-seat cap)
  const seedDemoCabinet = useCallback(async (): Promise<number> => {
    const current = stateRef.current;
    const additions = generateDemoParticipants(
      current.participants,
      current.phase
    );
    if (additions.length === 0) return 0;

    if (backend === "supabase") {
      const supabase = getSupabaseClient();
      if (!supabase) return 0;
      await supabase.from("quiz_participants").insert(
        additions.map((p) => ({
          id: p.id,
          nickname: p.nickname,
          organization: p.organization,
          attendance_mode: p.attendanceMode,
          joined_at: p.joinedAt,
          last_seen_at: p.lastSeenAt,
          rankings: p.rankings,
        }))
      );
      await fetchSupabaseState();
      return additions.length;
    }

    const now = new Date().toISOString();
    updateLocal((prev) => ({
      ...prev,
      updatedAt: now,
      participants: [...prev.participants, ...additions].slice(
        0,
        MAX_CONCURRENT_PARTICIPANTS
      ),
    }));
    return additions.length;
  }, [backend, fetchSupabaseState, updateLocal]);

  // Host: Reset entire session back to Lobby and clear all participants/responses
  const resetSession = useCallback(async (): Promise<void> => {
    const now = new Date().toISOString();
    if (backend === "supabase") {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      await supabase.from("quiz_participants").delete().neq("id", "");
      await supabase
        .from("quiz_session")
        .update({
          phase: "lobby",
          session_version: stateRef.current.sessionVersion + 1,
          updated_at: now,
        })
        .eq("id", "live");
      await fetchSupabaseState();
      return;
    }

    updateLocal((prev) => ({
      phase: "lobby",
      updatedAt: now,
      sessionVersion: prev.sessionVersion + 1,
      participants: [],
    }));
  }, [backend, fetchSupabaseState, updateLocal]);

  return {
    state,
    isLoaded,
    backend,
    refreshState,
    joinSession,
    submitMoveRanking,
    sendHeartbeat,
    setPhase,
    goNextPhase,
    goPrevPhase,
    freeSlot,
    seedDemoCabinet,
    resetSession,
    heartbeatIntervalMs: HEARTBEAT_INTERVAL_MS,
  };
}
