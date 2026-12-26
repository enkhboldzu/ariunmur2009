require('dotenv').config()
const express = require('express')
const cors = require('cors')
const path = require('path')
const { Pool } = require('pg')

const app = express()

const pool = new Pool({
  host: process.env.PG_HOST || 'localhost',
  port: Number(process.env.PG_PORT || 5432),
  database: process.env.PG_DATABASE || 'ariunmurdb',
  user: process.env.PG_USER || 'node_user',
  password: process.env.PG_PASSWORD,
})

const allowedOrigins = [
  ...(process.env.CORS_ORIGIN || '').split(',').map(o => o.trim()).filter(Boolean),
]
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : true }))
app.use(express.json())
app.use(express.static(path.join(__dirname, 'dist')))

// ── Visit counter ─────────────────────────────────────────────────────────────

async function ensureVisitTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS site_stats (
      id INTEGER PRIMARY KEY,
      visit_count INTEGER NOT NULL DEFAULT 0
    )
  `)
  const base = Number(process.env.INITIAL_VISIT_COUNT || 0)
  await pool.query(
    `INSERT INTO site_stats (id, visit_count) VALUES (1, $1) ON CONFLICT (id) DO NOTHING`,
    [Number.isFinite(base) ? base : 0]
  )
  await pool.query(`
    CREATE TABLE IF NOT EXISTS completed_groups (
      hsk_level INTEGER NOT NULL,
      grp INTEGER NOT NULL,
      completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (hsk_level, grp)
    )
  `)
}

// ── API routes ────────────────────────────────────────────────────────────────

app.get('/api/health', (req, res) => {
  res.json({ ok: true })
})

app.get('/api/visits', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`SELECT visit_count FROM site_stats WHERE id = 1`)
    res.json({ count: rows[0]?.visit_count ?? 0 })
  } catch (err) {
    next(err)
  }
})

app.post('/api/visits', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `UPDATE site_stats SET visit_count = visit_count + 1 WHERE id = 1 RETURNING visit_count`
    )
    res.json({ count: rows[0]?.visit_count ?? 0 })
  } catch (err) {
    next(err)
  }
})

app.get('/api/groups/completed', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT hsk_level, grp AS "group" FROM completed_groups ORDER BY hsk_level, grp`
    )
    res.json({ groups: rows })
  } catch (err) {
    next(err)
  }
})

app.post('/api/groups/complete', async (req, res, next) => {
  try {
    const level = Number(req.body?.level)
    const group = Number(req.body?.group)
    if (!Number.isInteger(level) || !Number.isInteger(group) || level < 1 || group < 1) {
      return res.status(400).json({ error: 'level and group must be positive integers' })
    }
    await pool.query(
      `INSERT INTO completed_groups (hsk_level, grp) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [level, group]
    )
    res.json({ ok: true })
  } catch (err) {
    next(err)
  }
})

const GROUP_SIZE = 30
const PINYIN_SORT_KEY =
  `TRANSLATE(LOWER(w.pinyin), 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü', 'aaaaeeeeiiiioooouuuuuuuuuu')`

app.get('/api/words', async (req, res, next) => {
  try {
    const { level, q, favorite, group } = req.query
    const conditions = []
    const params = []

    if (level) {
      params.push(Number(level))
      conditions.push(`hsk_level = $${params.length}`)
    }
    if (group) {
      params.push(Number(group))
      conditions.push(`"group" = $${params.length}`)
    }
    if (q) {
      params.push(`%${q}%`)
      conditions.push(`(simplified ILIKE $${params.length} OR pinyin ILIKE $${params.length} OR meaning_mn ILIKE $${params.length} OR meaning_en ILIKE $${params.length})`)
    }
    if (favorite === 'true') {
      conditions.push(`is_favorite = true`)
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
    const { rows } = await pool.query(
      `WITH ranked AS (
         SELECT w.id, w.hsk_level, w.simplified, w.pinyin, w.meaning_mn, w.meaning_en,
                w.pos, w.pos_mn, w.collocations, w.sentences, w.extensions,
                COALESCE(uw.is_favorite, false) AS is_favorite,
                COALESCE(uw.status, 'new') AS status,
                COALESCE(uw.review_count, 0) AS review_count,
                ROW_NUMBER() OVER (PARTITION BY w.hsk_level ORDER BY ${PINYIN_SORT_KEY}, w.pinyin, w.id)::int AS position
         FROM words w
         LEFT JOIN user_words uw ON uw.word_id = w.id
       ), grouped AS (
         SELECT *, CEIL(position::numeric / ${GROUP_SIZE})::int AS "group",
                ((position - 1) % ${GROUP_SIZE} + 1)::int AS rank
         FROM ranked
       )
       SELECT * FROM grouped
       ${where}
       ORDER BY hsk_level, position`,
      params
    )
    res.json({ count: rows.length, words: rows })
  } catch (err) {
    next(err)
  }
})

app.get('/api/words/stats', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT hsk_level, COUNT(*)::int AS count, CEIL(COUNT(*)::numeric / ${GROUP_SIZE})::int AS groups
       FROM words GROUP BY hsk_level ORDER BY hsk_level`
    )
    res.json({ stats: rows })
  } catch (err) {
    next(err)
  }
})

app.get('/api/words/random', async (req, res, next) => {
  try {
    const level = Number(req.query.level)
    const limit = Math.min(Math.max(Number(req.query.limit) || 30, 1), 30)
    const exclude = String(req.query.exclude || '')
      .split(',')
      .map((x) => Number(x))
      .filter((x) => Number.isInteger(x) && x > 0)
    if (!Number.isInteger(level) || level < 1 || level > 5) {
      return res.status(400).json({ error: 'level must be 1-5' })
    }
    const { rows } = await pool.query(
      `SELECT w.id, w.hsk_level, w.simplified, w.pinyin, w.meaning_mn, w.meaning_en,
              w.pos, w.pos_mn, w.collocations, w.sentences, w.extensions
       FROM words w
       WHERE w.hsk_level = $1 AND NOT (w.id = ANY($2::int[]))
       ORDER BY random()
       LIMIT $3`,
      [level, exclude, limit]
    )
    res.json({ count: rows.length, words: rows })
  } catch (err) {
    next(err)
  }
})

app.get('/api/words/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, hsk_level, simplified, pinyin, meaning_mn, meaning_en, pos, pos_mn, collocations, sentences, extensions FROM words WHERE id = $1',
      [Number(req.params.id)]
    )
    if (!rows.length) return res.status(404).json({ error: 'Word not found' })
    res.json({ word: rows[0] })
  } catch (err) {
    next(err)
  }
})

app.post('/api/words/:id/favorite', async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    const favorite = Boolean(req.body?.favorite)

    const exists = await pool.query('SELECT 1 FROM words WHERE id = $1', [id])
    if (!exists.rowCount) return res.status(404).json({ error: 'Word not found' })

    const { rows } = await pool.query(
      `INSERT INTO user_words (word_id, is_favorite)
       VALUES ($1, $2)
       ON CONFLICT (word_id) DO UPDATE SET is_favorite = EXCLUDED.is_favorite
       RETURNING word_id, is_favorite`,
      [id, favorite]
    )
    res.json(rows[0])
  } catch (err) {
    next(err)
  }
})

// ── Spaced repetition ─────────────────────────────────────────────────────────

const REVIEW_RULES = {
  again: { factor: 0, min: 0 },
  hard: { factor: 1.2, min: 1 },
  good: { factor: 2.5, min: 1 },
  easy: { factor: 4, min: 3 },
}
const MASTERED_INTERVAL_DAYS = 21
const AGAIN_DELAY_MS = 60 * 1000

app.get('/api/review/queue', async (req, res, next) => {
  try {
    const level = Number(req.query.level) || 0
    const group = Number(req.query.group) || 0
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100)
    const conditions = [`(next_review IS NULL OR next_review <= now())`]
    const params = []

    if (level) {
      params.push(level)
      conditions.push(`hsk_level = $${params.length}`)
    }
    if (group) {
      params.push(group)
      conditions.push(`"group" = $${params.length}`)
    }
    params.push(limit)

    const { rows } = await pool.query(
      `WITH ranked AS (
         SELECT w.id, w.hsk_level, w.simplified, w.pinyin, w.meaning_mn, w.meaning_en,
                w.pos, w.pos_mn, w.collocations, w.sentences, w.extensions,
                COALESCE(uw.status, 'new') AS status,
                COALESCE(uw.review_count, 0) AS review_count,
                COALESCE(uw.interval_days, 0) AS interval_days,
                uw.last_reviewed, uw.next_review,
                CEIL(ROW_NUMBER() OVER (PARTITION BY w.hsk_level ORDER BY ${PINYIN_SORT_KEY}, w.pinyin, w.id)::numeric / ${GROUP_SIZE})::int AS "group"
         FROM words w
         LEFT JOIN user_words uw ON uw.word_id = w.id
       )
       SELECT * FROM ranked
       WHERE ${conditions.join(' AND ')}
       ORDER BY COALESCE(next_review, TIMESTAMPTZ 'epoch'), hsk_level, id
       LIMIT $${params.length}`,
      params
    )
    res.json({ count: rows.length, cards: rows })
  } catch (err) {
    next(err)
  }
})

app.post('/api/review/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    const quality = req.body?.quality
    const rule = REVIEW_RULES[quality]
    if (!rule) {
      return res.status(400).json({ error: 'quality must be again, hard, good or easy' })
    }

    const exists = await pool.query('SELECT 1 FROM words WHERE id = $1', [id])
    if (!exists.rowCount) return res.status(404).json({ error: 'Word not found' })

    const prev = await pool.query(
      'SELECT interval_days FROM user_words WHERE word_id = $1',
      [id]
    )
    const prevInterval = Number(prev.rows[0]?.interval_days || 0)

    let intervalDays
    if (quality === 'again') {
      intervalDays = 0
    } else {
      intervalDays = Math.max(
        rule.min,
        prevInterval > 0 ? prevInterval * rule.factor : rule.min
      )
    }

    const status = intervalDays >= MASTERED_INTERVAL_DAYS ? 'mastered' : 'learning'
    const nextReview =
      quality === 'again'
        ? new Date(Date.now() + AGAIN_DELAY_MS)
        : new Date(Date.now() + intervalDays * 24 * 60 * 60 * 1000)

    const { rows } = await pool.query(
      `INSERT INTO user_words (word_id, status, review_count, last_reviewed, next_review, interval_days)
       VALUES ($1, $2, 1, now(), $3, $4)
       ON CONFLICT (word_id) DO UPDATE SET
         status = EXCLUDED.status,
         review_count = user_words.review_count + 1,
         last_reviewed = now(),
         next_review = EXCLUDED.next_review,
         interval_days = EXCLUDED.interval_days
       RETURNING word_id, status, review_count, last_reviewed, next_review, interval_days`,
      [id, status, nextReview, intervalDays]
    )
    res.json({ word: rows[0] })
  } catch (err) {
    next(err)
  }
})

app.get('/api/progress', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT w.hsk_level,
              COUNT(*)::int AS total,
              CEIL(COUNT(*)::numeric / ${GROUP_SIZE})::int AS groups,
              COUNT(*) FILTER (WHERE uw.review_count > 0)::int AS studied,
              COUNT(*) FILTER (WHERE uw.status = 'learning')::int AS learning,
              COUNT(*) FILTER (WHERE uw.status = 'mastered')::int AS mastered,
              COUNT(*) FILTER (WHERE uw.is_favorite)::int AS favorites
       FROM words w
       LEFT JOIN user_words uw ON uw.word_id = w.id
       GROUP BY w.hsk_level
       ORDER BY w.hsk_level`
    )
    const due = await pool.query(
      `SELECT COUNT(*)::int AS count
       FROM words w
       LEFT JOIN user_words uw ON uw.word_id = w.id
       WHERE uw.next_review IS NULL OR uw.next_review <= now()`
    )
    const favorites = rows.reduce((acc, r) => acc + r.favorites, 0)
    res.json({ levels: rows, due: due.rows[0]?.count ?? 0, favorites })
  } catch (err) {
    next(err)
  }
})

// ── SPA catch-all (must be last) ──────────────────────────────────────────────

app.get(/^(?!\/api).*$/, (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'))
})

app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' })
})

const PORT = process.env.PORT || 3000

ensureVisitTable()
  .catch((err) => console.error('Failed to init visit counter:', err.message))
  .finally(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on http://0.0.0.0:${PORT}`)
    })
  })
