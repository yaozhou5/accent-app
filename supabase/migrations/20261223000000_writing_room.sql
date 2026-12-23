-- The writing room (/room): one shared prompt a day, everyone posts a line anonymously,
-- and others tap a word to suggest a better one. No accounts: a writer is a random key
-- kept in their browser, stored here only as a SHA-256 hash. Only the server
-- (service role, lib/room.ts) reads or writes: RLS is on with no policies.
-- To hide a post, set hidden = true in the Supabase table editor.
CREATE TABLE room_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  environment text NOT NULL DEFAULT 'production',
  day date NOT NULL,
  author_hash text NOT NULL,
  name text NOT NULL,
  body text NOT NULL,
  hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (environment, day, author_hash)
);
CREATE INDEX idx_room_posts_day ON room_posts(environment, day, created_at);

CREATE TABLE room_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES room_posts(id) ON DELETE CASCADE,
  author_hash text NOT NULL,
  name text NOT NULL,
  word_index integer NOT NULL,
  word text NOT NULL,
  suggestion text NOT NULL,
  used boolean NOT NULL DEFAULT false,
  hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (post_id, author_hash, word_index)
);
CREATE INDEX idx_room_suggestions_post ON room_suggestions(post_id);

ALTER TABLE room_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_suggestions ENABLE ROW LEVEL SECURITY;
