<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { speak } from '../lib/speech'

const route = useRoute()
const router = useRouter()

const selectedLevel = ref(Number(route.query.level) || 0)
const selectedGroup = ref(Number(route.query.group) || 0)
const words = ref([])
const stats = ref([])
const loading = ref(true)
const error = ref(false)
const index = ref(0)
const revealed = ref(false)

const current = computed(() => words.value[index.value] || null)
const groupCount = computed(() => {
  const s = stats.value.find((x) => x.hsk_level === selectedLevel.value)
  return s?.groups ?? 0
})

function selectLevel(lvl) {
  selectedLevel.value = lvl
  selectedGroup.value = 0
  router.replace({ path: '/flashcards', query: lvl ? { level: String(lvl) } : {} })
  loadWords()
}

function selectGroup(g) {
  selectedGroup.value = g
  const query = selectedLevel.value ? { level: String(selectedLevel.value) } : {}
  if (g) query.group = String(g)
  router.replace({ path: '/flashcards', query })
  loadWords()
}

async function loadWords() {
  loading.value = true
  error.value = false
  index.value = 0
  revealed.value = false
  const params = new URLSearchParams()
  if (selectedLevel.value) params.set('level', selectedLevel.value)
  if (selectedGroup.value) params.set('group', selectedGroup.value)
  try {
    const res = await fetch(`/api/words?${params}`)
    if (!res.ok) throw new Error()
    const data = await res.json()
    words.value = Array.isArray(data.words) ? data.words : []
  } catch {
    error.value = true
    words.value = []
  } finally {
    loading.value = false
  }
}

function flip() {
  revealed.value = !revealed.value
}

function next() {
  if (index.value < words.value.length - 1) {
    index.value++
    revealed.value = false
  }
}

function prev() {
  if (index.value > 0) {
    index.value--
    revealed.value = false
  }
}

function onKeydown(e) {
  if (e.code === 'Space' || e.code === 'Enter') {
    e.preventDefault()
    flip()
  } else if (e.code === 'ArrowRight') {
    next()
  } else if (e.code === 'ArrowLeft') {
    prev()
  }
}

watch(() => route.query.level, (v) => {
  const next = Number(v) || 0
  if (next !== selectedLevel.value) {
    selectedLevel.value = next
    loadWords()
  }
})
watch(() => route.query.group, (v) => {
  const next = Number(v) || 0
  if (next !== selectedGroup.value) {
    selectedGroup.value = next
    loadWords()
  }
})

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))

fetch('/api/words/stats')
  .then((r) => (r.ok ? r.json() : Promise.reject()))
  .then((d) => { stats.value = Array.isArray(d.stats) ? d.stats : [] })
  .catch(() => { stats.value = [] })

loadWords()
</script>

<template>
  <div class="min-h-screen bg-gradient-to-b from-indigo-100 via-sky-50 to-purple-100 pb-16">
    <header class="sticky top-0 z-10 border-b border-indigo-100 bg-white/90 backdrop-blur">
      <div class="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
        <RouterLink to="/" class="text-lg font-bold text-indigo-600">HSK Үгсийн сан</RouterLink>
        <nav class="flex gap-2 text-sm">
          <RouterLink
            to="/"
            class="rounded-full px-4 py-1.5 font-semibold transition-all duration-200"
            :class="route.path === '/' ? 'bg-indigo-600 text-white' : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'"
          >Home</RouterLink>
          <RouterLink
            to="/vocab"
            class="rounded-full px-4 py-1.5 font-semibold transition-all duration-200"
            :class="route.path === '/vocab' ? 'bg-indigo-600 text-white' : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'"
          >Vocabulary</RouterLink>
          <RouterLink
            to="/flashcards"
            class="rounded-full px-4 py-1.5 font-semibold transition-all duration-200"
            :class="route.path === '/flashcards' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/40' : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'"
          >Flashcard</RouterLink>
        </nav>
      </div>
    </header>

    <main class="mx-auto max-w-2xl px-4 pt-4">
      <div class="flex flex-wrap gap-2">
        <button
          v-for="lvl in [0, 1, 2, 3, 4, 5]"
          :key="lvl"
          type="button"
          :class="[
            'rounded-full px-3 py-1 text-sm font-medium transition',
            selectedLevel === lvl
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50',
          ]"
          @click="selectLevel(lvl)"
        >{{ lvl === 0 ? 'All' : `HSK ${lvl}` }}</button>
      </div>

      <div v-if="selectedLevel && groupCount" class="mt-3 flex flex-wrap items-center gap-1.5">
        <span class="mr-1 text-xs font-semibold text-gray-500">Group:</span>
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
      </div>

      <p v-if="error" class="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
        Could not load flashcards. Please try again.
      </p>

      <div v-if="loading" class="mt-8 h-80 animate-pulse rounded-3xl bg-gray-200" />

      <p v-else-if="!current" class="mt-10 text-center text-gray-500">No cards available.</p>

      <div v-else class="mt-6">
        <div class="mb-3 flex items-center justify-between text-xs text-gray-500">
          <span>{{ index + 1 }} / {{ words.length }}</span>
          <span>
            HSK {{ current.hsk_level }}
            <template v-if="current.group"> · Group {{ current.group }}</template>
            · #{{ current.rank }}
          </span>
        </div>
        <div class="h-1.5 w-full overflow-hidden rounded-full bg-white/70">
          <div
            class="h-full rounded-full bg-indigo-500 transition-all duration-300"
            :style="{ width: ((index + 1) / words.length * 100) + '%' }"
          />
        </div>

        <button
          type="button"
          class="mt-5 flex min-h-[20rem] w-full flex-col items-center justify-center rounded-3xl border border-indigo-100 bg-white p-8 text-center shadow-xl shadow-indigo-200/50 transition hover:shadow-2xl"
          @click="flip"
        >
          <div class="text-7xl font-semibold text-gray-900">{{ current.simplified }}</div>

          <template v-if="revealed">
            <div class="mt-4 flex items-center gap-2">
              <span class="text-xl text-gray-500">{{ current.pinyin }}</span>
              <span
                role="button"
                class="text-gray-400 transition hover:text-indigo-600"
                :aria-label="`Дуу: ${current.simplified}`"
                @click.stop="speak(current.simplified)"
              >
                <svg class="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06a9 9 0 0 0 0-17.54z" />
                </svg>
              </span>
            </div>
            <div class="mt-3 text-2xl font-medium text-gray-800">{{ current.meaning_mn }}</div>
            <div v-if="current.meaning_en" class="mt-1 text-sm text-gray-400">{{ current.meaning_en }}</div>
            <div v-if="current.pos" class="mt-3 flex justify-center gap-1.5">
              <span class="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-600">{{ current.pos }}</span>
              <span v-if="current.pos_mn" class="rounded-md bg-purple-50 px-1.5 py-0.5 text-[11px] font-medium text-purple-600">{{ current.pos_mn }}</span>
            </div>
            <div v-if="current.collocations?.length" class="mt-4 flex flex-wrap justify-center gap-1.5">
              <span
                v-for="c in current.collocations"
                :key="c"
                class="rounded-full bg-sky-50 px-2 py-0.5 text-xs text-sky-700 ring-1 ring-sky-100"
              >{{ c }}</span>
            </div>
            <div v-if="current.sentences?.length" class="mt-4 w-full text-left">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Example sentences</p>
              <ul class="mt-1 space-y-1">
                <li v-for="(s, i) in current.sentences" :key="i" class="text-sm text-gray-700">· {{ s }}</li>
              </ul>
            </div>
          </template>

          <p v-else class="mt-8 text-sm text-gray-400">Tap to flip</p>
        </button>

        <div class="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            :disabled="index === 0"
            class="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-600 ring-1 ring-indigo-100 transition hover:bg-indigo-50 disabled:opacity-40"
            @click="prev"
          >← Previous</button>
          <button
            type="button"
            :disabled="index >= words.length - 1"
            class="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/40 transition hover:bg-indigo-700 disabled:opacity-40"
            @click="next"
          >Next →</button>
        </div>
      </div>
    </main>
  </div>
</template>
