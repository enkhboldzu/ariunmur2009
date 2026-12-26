-- Ariunmur HSK vocabulary schema

CREATE TABLE IF NOT EXISTS words (
  id          SERIAL PRIMARY KEY,
  hsk_level   INTEGER NOT NULL CHECK (hsk_level BETWEEN 1 AND 6),
  simplified  TEXT NOT NULL,
  pinyin      TEXT NOT NULL,
  meaning_mn  TEXT NOT NULL,
  meaning_en  TEXT,
  pos         TEXT,
  pos_mn      TEXT,
  collocations TEXT[],
  sentences   TEXT[],
  extensions  TEXT[],
  UNIQUE (simplified, pinyin)
);

CREATE INDEX IF NOT EXISTS idx_words_hsk_level ON words (hsk_level);

-- Idempotent migration: add enrichment columns to an existing words table
ALTER TABLE words ADD COLUMN IF NOT EXISTS pos TEXT;
ALTER TABLE words ADD COLUMN IF NOT EXISTS pos_mn TEXT;
ALTER TABLE words ADD COLUMN IF NOT EXISTS collocations TEXT[];
ALTER TABLE words ADD COLUMN IF NOT EXISTS sentences TEXT[];
ALTER TABLE words ADD COLUMN IF NOT EXISTS extensions TEXT[];

CREATE TABLE IF NOT EXISTS user_words (
  id            SERIAL PRIMARY KEY,
  word_id       INTEGER NOT NULL REFERENCES words(id) ON DELETE CASCADE,
  status        TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'learning', 'mastered')),
  review_count  INTEGER NOT NULL DEFAULT 0,
  last_reviewed TIMESTAMPTZ,
  UNIQUE (word_id)
);

-- Idempotent migration: spaced-repetition progress + persistent favorites
ALTER TABLE user_words ADD COLUMN IF NOT EXISTS next_review TIMESTAMPTZ;
ALTER TABLE user_words ADD COLUMN IF NOT EXISTS interval_days REAL NOT NULL DEFAULT 0;
ALTER TABLE user_words ADD COLUMN IF NOT EXISTS is_favorite BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_user_words_next_review ON user_words (next_review);
CREATE INDEX IF NOT EXISTS idx_user_words_is_favorite ON user_words (is_favorite);

-- Simple site-wide visit counter
CREATE TABLE IF NOT EXISTS site_stats (
  id INTEGER PRIMARY KEY,
  visit_count INTEGER NOT NULL DEFAULT 0
);

INSERT INTO site_stats (id, visit_count) VALUES (1, 0) ON CONFLICT (id) DO NOTHING;

-- Groups completed by browsing their words or finishing their flashcards
CREATE TABLE IF NOT EXISTS completed_groups (
  hsk_level INTEGER NOT NULL,
  grp INTEGER NOT NULL,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (hsk_level, grp)
);
