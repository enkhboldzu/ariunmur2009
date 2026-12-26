<template>
  <div class="min-h-screen bg-gradient-to-b from-indigo-100 via-sky-50 to-purple-100 pb-16">
    <header class="sticky top-0 z-10 border-b border-indigo-100 bg-white/90 backdrop-blur">
      <div class="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
        <RouterLink to="/" class="text-lg font-bold text-indigo-600">HSK Үгсийн сан</RouterLink>
        <nav class="flex gap-2 text-sm">
          <RouterLink
            to="/"
            class="rounded-full px-4 py-1.5 font-semibold transition-all duration-200"
            :class="!isVocab
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/40'
              : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'"
          >Нүүр</RouterLink>
          <RouterLink
            to="/vocab"
            class="rounded-full px-4 py-1.5 font-semibold transition-all duration-200"
            :class="isVocab
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/40'
              : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'"
          >Үгсийн сан</RouterLink>
          <RouterLink
            to="/flashcards"
            class="rounded-full bg-indigo-50 px-4 py-1.5 font-semibold text-indigo-600 transition-all duration-200 hover:bg-indigo-100"
          >Flashcard</RouterLink>
          <RouterLink
            to="/random-flashcards"
            class="rounded-full bg-indigo-50 px-4 py-1.5 font-semibold text-indigo-600 transition-all duration-200 hover:bg-indigo-100"
          >Random Flashcard</RouterLink>
        </nav>
      </div>
    </header>

    <main class="mx-auto max-w-2xl px-4 pt-4">
      <div class="flex gap-2">
        <div class="flex flex-1 items-center gap-2 rounded-xl border border-gray-300 bg-white px-3 py-2">
          <svg class="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            v-model="search"
            type="text"
            placeholder="Хайх: 汉字, pinyin, монгол..."
            class="w-full bg-transparent text-sm outline-none"
          />
        </div>
      </div>

      <div class="mt-3 flex flex-wrap gap-2">
        <button
          v-for="lvl in levels"
          :key="lvl"
          :class="[
            'rounded-full px-3 py-1 text-sm font-medium transition',
            selectedLevel === lvl
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50',
          ]"
          @click="selectLevel(lvl)"
        >{{ levelLabel(lvl) }}</button>
        <button
          type="button"
          :class="[
            'rounded-full px-3 py-1 text-sm font-medium transition',
            favoriteOnly
              ? 'bg-amber-400 text-white'
              : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50',
          ]"
          @click="favoriteOnly = !favoriteOnly"
        >
          <svg
            class="mr-1 inline-block h-3.5 w-3.5"
            :fill="favoriteOnly ? 'currentColor' : 'none'"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363-1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-.38-1.81.588-1.81l1.518-4.674z" />
          </svg>
          Онцлог
        </button>
      </div>

      <div v-if="selectedLevel && groupCount" class="mt-3 flex flex-wrap items-center gap-1.5">
        <span class="mr-1 text-xs font-semibold text-gray-500">Бүлэг (30 үг):</span>
        <button
          type="button"
          :class="[
            'rounded-lg px-2.5 py-1 text-xs font-semibold transition',
            selectedGroup === 0
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-indigo-600 ring-1 ring-indigo-100 hover:bg-indigo-50',
          ]"
          @click="selectGroup(0)"
        >Бүгд</button>
        <button
          v-for="g in groupCount"
          :key="g"
          type="button"
          :class="[
            'rounded-lg px-2.5 py-1 text-xs font-semibold transition',
            selectedGroup === g
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-indigo-600 ring-1 ring-indigo-100 hover:bg-indigo-50',
          ]"
          @click="selectGroup(g)"
        >{{ g }}</button>
        <RouterLink
          :to="flashcardsLink"
          class="ml-auto rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >Flashcard →</RouterLink>
      </div>

      <p v-if="error" class="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
        Серверээс өгөгдөл ачаалах боломжгүй байна. Дараа дахин оролдоно уу.
      </p>

      <p v-if="stats.length" class="mt-2 text-xs text-gray-500">
        HSK 1: {{ stats[0]?.count ?? 0 }} · HSK 2: {{ stats[1]?.count ?? 0 }} · HSK 3: {{ stats[2]?.count ?? 0 }}
        · HSK 4: {{ stats[3]?.count ?? 0 }} · HSK 5: {{ stats[4]?.count ?? 0 }}
      </p>
      <p v-else-if="statsError" class="mt-2 text-xs text-amber-600">
        Үгийн тоо ачаалагдсангүй.
      </p>

      <div v-if="loading" class="mt-8 space-y-3">
        <div v-for="i in 8" :key="i" class="h-20 animate-pulse rounded-2xl bg-gray-200" />
      </div>

      <p v-else-if="visibleWords.length === 0" class="mt-10 text-center text-gray-500">
        {{ favoriteOnly ? 'Онцолсон үг алга' : 'Юу ч олдсонгүй' }}
      </p>

      <div v-else class="mt-4 space-y-3">
        <div
          v-for="(w, idx) in visibleWords"
          :key="w.id"
          :ref="idx === visibleWords.length - 1 ? (el) => { lastWordEl = el } : null"
          class="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"
        >
          <span class="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-600">
            HSK {{ w.hsk_level }}
          </span>
          <div class="flex-1">
            <div class="flex items-baseline gap-3">
              <button
                type="button"
                class="text-2xl font-semibold leading-none text-gray-900 transition hover:text-indigo-600"
                :aria-label="`Сонсох: ${w.simplified}`"
                @click="speak(w.simplified)"
              ><HighlightText :text="w.simplified" :query="search" /></button>
              <button
                type="button"
                class="text-gray-400 transition hover:text-indigo-600"
                :aria-label="`Дуу: ${w.simplified}`"
                @click="speak(w.simplified)"
              >
                <svg class="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06a9 9 0 0 0 0-17.54z" />
                </svg>
              </button>
              <span class="text-sm text-gray-500"><HighlightText :text="w.pinyin" :query="search" /></span>
              <span class="ml-auto text-sm text-gray-400">#{{ w.rank }}</span>
              <button
                type="button"
                class="transition hover:text-amber-400"
                :class="isFavorite(w) ? 'text-amber-400' : 'text-gray-300'"
                :aria-label="`Онцлох: ${w.simplified}`"
                @click="toggleFavorite(w)"
              >
                <svg
                  class="h-5 w-5"
                  :fill="isFavorite(w) ? 'currentColor' : 'none'"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.196-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118L2.98 10.101c-.783-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                </svg>
              </button>
            </div>
            <div class="mt-1 text-sm text-gray-800"><HighlightText :text="w.meaning_mn" :query="search" /></div>
            <div v-if="w.meaning_en" class="text-xs text-gray-400"><HighlightText :text="w.meaning_en" :query="search" /></div>
            <div v-if="w.pos" class="mt-2 flex flex-wrap items-center gap-1.5">
              <span class="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-600">{{ w.pos }}</span>
              <span v-if="w.pos_mn" class="rounded-md bg-purple-50 px-1.5 py-0.5 text-[11px] font-medium text-purple-600">{{ w.pos_mn }}</span>
            </div>
            <div v-if="w.collocations?.length" class="mt-2">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Хамтрах үгс</p>
              <div class="mt-1 flex flex-wrap gap-1.5">
                <span
                  v-for="c in w.collocations"
                  :key="c"
                  class="rounded-full bg-sky-50 px-2 py-0.5 text-xs text-sky-700 ring-1 ring-sky-100"
                >{{ c }}</span>
              </div>
            </div>
            <div v-if="w.sentences?.length" class="mt-2">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Жишээ өгүүлбэр</p>
              <ul class="mt-1 space-y-1">
                <li v-for="(s, i) in w.sentences" :key="i" class="text-sm text-gray-700">· {{ s }}</li>
              </ul>
            </div>
            <div v-if="w.extensions?.length" class="mt-2">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Өргөтгөл үгс</p>
              <div class="mt-1 flex flex-wrap gap-1.5">
                <span
                  v-for="x in w.extensions"
                  :key="x"
                  class="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700 ring-1 ring-amber-100"
                >{{ x }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <p class="mt-6 text-center text-xs text-gray-400">Нийтийн {{ visibleWords.length }} үг харагдаж байна</p>
    </main>
  </div>
</template>

<script setup>
import { ref, watch, computed, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import HighlightText from '../components/HighlightText.vue'
import { speak } from '../lib/speech'

const route = useRoute()
const router = useRouter()

const GROUP_SIZE = 30
const isVocab = computed(() => route.path === '/vocab')
const search = ref('')
const selectedLevel = ref(Number(route.query.level) || 0)
const selectedGroup = ref(Number(route.query.group) || 0)
const words = ref([])
const stats = ref([])
const loading = ref(true)
const error = ref(false)
const statsError = ref(false)
const favoriteOnly = ref(false)
const lastWordEl = ref(null)
let observer = null
const markedGroups = new Set()

async function markGroupComplete(level, group) {
  if (!level || !group) return
  const key = `${level}-${group}`
  if (markedGroups.has(key)) return
  markedGroups.add(key)
  try {
    await fetch('/api/groups/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ level, group }),
    })
  } catch {
    markedGroups.delete(key)
  }
}

watch(lastWordEl, (el) => {
  if (observer) observer.disconnect()
  if (!el || !selectedGroup.value) return
  observer = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      markGroupComplete(selectedLevel.value, selectedGroup.value)
      observer?.disconnect()
    }
  }, { threshold: 0.5 })
  observer.observe(el)
})

onUnmounted(() => observer?.disconnect())

function isFavorite(word) {
  return !!word.is_favorite
}

async function toggleFavorite(word) {
  const next = !word.is_favorite
  word.is_favorite = next
  try {
    const res = await fetch(`/api/words/${word.id}/favorite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ favorite: next }),
    })
    if (!res.ok) throw new Error()
  } catch {
    word.is_favorite = !next
  }
}

const visibleWords = computed(() => {
  if (!favoriteOnly.value) return words.value
  return words.value.filter((w) => w.is_favorite)
})

const levels = [0, 1, 2, 3, 4, 5]

function levelLabel(lvl) {
  if (lvl === 0) return 'Бүгд'
  return `HSK ${lvl}`
}

const groupCount = computed(() => {
  const s = stats.value.find((x) => x.hsk_level === selectedLevel.value)
  return s?.groups ?? Math.ceil((s?.count ?? 0) / GROUP_SIZE)
})

const flashcardsLink = computed(() => {
  const query = selectedLevel.value ? { level: String(selectedLevel.value) } : {}
  if (selectedGroup.value) query.group = String(selectedGroup.value)
  return { path: '/flashcards', query }
})

function selectLevel(lvl) {
  selectedLevel.value = lvl
  selectedGroup.value = 0
  router.replace({ path: '/vocab', query: lvl ? { level: String(lvl) } : {} })
}

function selectGroup(g) {
  selectedGroup.value = g
  const query = selectedLevel.value ? { level: String(selectedLevel.value) } : {}
  if (g) query.group = String(g)
  router.replace({ path: '/vocab', query })
}

let timer
async function loadWords() {
  loading.value = true
  lastWordEl.value = null
  clearTimeout(timer)
  timer = setTimeout(async () => {
    const params = new URLSearchParams()
    if (selectedLevel.value) params.set('level', selectedLevel.value)
    if (selectedGroup.value) params.set('group', selectedGroup.value)
    if (search.value.trim()) params.set('q', search.value.trim())
    if (favoriteOnly.value) params.set('favorite', 'true')
    try {
      const res = await fetch(`/api/words?${params}`)
      const data = await res.json()
      error.value = !res.ok
      words.value = Array.isArray(data.words) ? data.words : []
    } catch {
      error.value = true
      words.value = []
    } finally {
      loading.value = false
    }
  }, 200)
}

watch(() => route.query.level, (v) => {
  selectedLevel.value = Number(v) || 0
})
watch(() => route.query.group, (v) => {
  selectedGroup.value = Number(v) || 0
})

watch([search, selectedLevel, selectedGroup, favoriteOnly], loadWords)

fetch('/api/words/stats')
  .then((r) => {
    if (!r.ok) throw new Error()
    return r.json()
  })
  .then((d) => { stats.value = Array.isArray(d.stats) ? d.stats : [] })
  .catch(() => {
    statsError.value = true
    stats.value = []
  })

loadWords()
</script>
