-- ============================================================================
-- "CONGRATULATIONS, SECRETARY!" — Supabase Realtime Schema
-- Run this once in your Supabase Project's SQL Editor.
-- ============================================================================

-- 1. Single-row live session state
CREATE TABLE IF NOT EXISTS public.quiz_session (
  id TEXT PRIMARY KEY DEFAULT 'live',
  phase TEXT NOT NULL DEFAULT 'lobby'
    CHECK (phase IN ('lobby', 'move-1', 'move-2', 'move-3', 'move-4', 'move-5', 'scoreboard')),
  session_version INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.quiz_session (id, phase, session_version)
VALUES ('live', 'lobby', 1)
ON CONFLICT (id) DO NOTHING;

-- 2. Live participants (strict 20-seat cap enforced via RPC)
CREATE TABLE IF NOT EXISTS public.quiz_participants (
  id TEXT PRIMARY KEY,
  nickname TEXT NOT NULL,
  organization TEXT NOT NULL,
  attendance_mode TEXT NOT NULL CHECK (attendance_mode IN ('In-Room', 'Online')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  rankings JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_quiz_participants_joined_at
  ON public.quiz_participants (joined_at DESC);

-- 3. Enable Row Level Security (RLS) on exposed public tables
ALTER TABLE public.quiz_session ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_participants ENABLE ROW LEVEL SECURITY;

-- Policies for live public quiz (no login required for Menti-style join)
DROP POLICY IF EXISTS "Allow public read of quiz_session" ON public.quiz_session;
CREATE POLICY "Allow public read of quiz_session"
  ON public.quiz_session FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow public update of quiz_session" ON public.quiz_session;
CREATE POLICY "Allow public update of quiz_session"
  ON public.quiz_session FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (id = 'live');

DROP POLICY IF EXISTS "Allow public read of quiz_participants" ON public.quiz_participants;
CREATE POLICY "Allow public read of quiz_participants"
  ON public.quiz_participants FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow public insert of quiz_participants" ON public.quiz_participants;
CREATE POLICY "Allow public insert of quiz_participants"
  ON public.quiz_participants FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update of quiz_participants" ON public.quiz_participants;
CREATE POLICY "Allow public update of quiz_participants"
  ON public.quiz_participants FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public delete of quiz_participants" ON public.quiz_participants;
CREATE POLICY "Allow public delete of quiz_participants"
  ON public.quiz_participants FOR DELETE
  TO anon, authenticated
  USING (true);

-- 4. Atomic 20-seat cap join function (prevents race conditions on the 20th/21st seat)
CREATE OR REPLACE FUNCTION public.join_quiz_session(
  p_id TEXT,
  p_nickname TEXT,
  p_organization TEXT,
  p_attendance_mode TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_existing public.quiz_participants%ROWTYPE;
  v_count INTEGER;
  v_inserted public.quiz_participants%ROWTYPE;
BEGIN
  -- Serialize concurrent seat checks within this transaction
  PERFORM pg_advisory_xact_lock(20260409);

  -- Returning participant check: reconnect without consuming a new seat
  SELECT * INTO v_existing
  FROM public.quiz_participants
  WHERE id = p_id;

  IF FOUND THEN
    UPDATE public.quiz_participants
    SET last_seen_at = NOW()
    WHERE id = p_id
    RETURNING * INTO v_existing;

    RETURN jsonb_build_object(
      'status', 'reconnected',
      'participant', to_jsonb(v_existing)
    );
  END IF;

  -- Check strict 20-seat cap
  SELECT COUNT(*) INTO v_count FROM public.quiz_participants;
  IF v_count >= 20 THEN
    RETURN jsonb_build_object(
      'status', 'full',
      'active_count', v_count
    );
  END IF;

  INSERT INTO public.quiz_participants (
    id, nickname, organization, attendance_mode, joined_at, last_seen_at, rankings
  )
  VALUES (
    p_id, p_nickname, p_organization, p_attendance_mode, NOW(), NOW(), '{}'::jsonb
  )
  RETURNING * INTO v_inserted;

  RETURN jsonb_build_object(
    'status', 'joined',
    'participant', to_jsonb(v_inserted)
  );
END;
$$;

-- 5. Enable Supabase Realtime publications for both tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.quiz_session;
ALTER PUBLICATION supabase_realtime ADD TABLE public.quiz_participants;
