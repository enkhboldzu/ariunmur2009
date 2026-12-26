<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { speak } from '../lib/speech'

const route = useRoute()
const router = useRouter()

const levels = [0, 1, 2, 3, 4, 5]
const selectedLevel = ref(Number(route.query.level) || 0)
const selectedGroup = ref(Number(route.query.group) || 0)
const loading = ref(true)
const error = ref(false)
const saving = ref(false)
const queue = ref([])
const stats = ref([])
const index = ref(0)
const revealed = ref(false)
const reviewedCount = ref(0)
const finished = ref(false)

const currentCard = computed(() => queue.value[index.value] || null)
const groupCount = computed(() => {
  const s = stats.value.find((x) => x.hsk_level === selectedLevel.value)
  return s?.groups ?? 0
})
const progressPercent = computed(() =>
  queue.value.length ? Math.round((index.value / queue.value.length) * 100) : 0
)

function levelLabel(lvl) {
  return lvl === 0 ? 'Бүгд' : `HSK ${lvl}`
}

function selectLevel(lvl) {
  if (selectedLevel.value === lvl && !selectedGroup.value) return
  selectedLevel.value = lvl
  selectedGroup.value = 0
  router.replace({ path: '/study', query: lvl ? { level: String(lvl) } : {} })
  loadQueue()
}

function selectGroup(g) {
  if (selectedGroup.value === g) return
  selectedGroup.value = g
  const query = selectedLevel.value ? { level: String(selectedLevel.value) } : {}
  if (g) query.group = String(g)
  router.replace({ path: '/study', query })
  loadQueue()
}

async function loadQueue() {
  loading.value = true
  error.value = false
  finished.value = false
  reviewedCount.value = 0
  index.value = 0
  revealed.value = false

  const requestedLevel = selectedLevel.value
  const requestedGroup = selectedGroup.value
  try {
    const params = new URLSearchParams({ limit: '30' })
    if (requestedLevel) params.set('level', requestedLevel)
    if (requestedGroup) params.set('group', requestedGroup)
    const res = await fetch(`/api/review/queue?${params}`)
    const data = await res.json()
    if (!res.ok) throw new Error()
    if (requestedLevel !== selectedLevel.value || requestedGroup !== selectedGroup.value) return
    queue.value = Array.isArray(data.cards) ? data.cards : []
  } catch {
    error.value = true
    queue.value = []
  } finally {
    loading.value = false
  }
}

async function rate(quality) {
  const card = currentCard.value
  if (!card || saving.value) return

  saving.value = true
  try {
    const res = await fetch(`/api/review/${card.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quality }),
    })
    if (!res.ok) throw new Error()

    reviewedCount.value++
    index.value++
    revealed.value = false
    if (index.value >= queue.value.length) finished.value = true
  } catch {
    error.value = true
  } finally {
    saving.value = false
  }
}

watch(() => route.query.level, (v) => {
  const next = Number(v) || 0
  if (next !== selectedLevel.value) {
    selectedLevel.value = next
    loadQueue()
  }
})
watch(() => route.query.group, (v) => {
  const next = Number(v) || 0
  if (next !== selectedGroup.value) {
    selectedGroup.value = next
    loadQueue()
  }
})

fetch('/api/words/stats')
  .then((r) => (r.ok ? r.json() : Promise.reject()))
  .then((d) => { stats.value = Array.isArray(d.stats) ? d.stats : [] })
  .catch(() => { stats.value = [] })

loadQueue()
</script>

<template>
  <div class="min-h-screen bg-gradient-to-b from-indigo-100 via-sky-50 to-purple-100 pb-16">
    <header class="sticky top-0 z-10 border-b border-indigo-100 bg-white/90 backdrop-blur">
      <div class="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
        <RouterLink to="/" class="text-lg font-bold text-indigo-600">HSK Үгсийн сан</RouterLink>
        <nav class="flex gap-2 text-sm">
          <RouterLink
            to="/"
            class="rounded-full bg-indigo-50 px-4 py-1.5 font-semibold text-indigo-600 transition-all duration-200 hover:bg-indigo-100"
          >Нүүр</RouterLink>
          <RouterLink
            to="/vocab"
            class="rounded-full bg-indigo-50 px-4 py-1.5 font-semibold text-indigo-600 transition-all duration-200 hover:bg-indigo-100"
          >Үгсийн сан</RouterLink>
          <RouterLink
            to="/study"
            class="rounded-full bg-indigo-600 px-4 py-1.5 font-semibold text-white shadow-lg shadow-indigo-500/40 transition-all duration-200"
          >Суралцах</RouterLink>
        </nav>
      </div>
    </header>

    <main class="mx-auto max-w-2xl px-4 pt-4">
      <div class="flex flex-wrap gap-2">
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
      </div>

      <div v-if="selectedLevel && groupCount" class="mt-3 flex flex-wrap items-center gap-1.5">
        <span class="mr-1 text-xs font-semibold text-gray-500">Бүлэг:</span>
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
      </div>

      <p v-if="error" class="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
        Серверээс өгөгдөл ачаалах боломжгүй байна. Дараа дахин оролдоно уу.
      </p>

      <div v-if="loading" class="mt-8 space-y-3">
        <div class="h-2 w-full animate-pulse rounded-full bg-gray-200" />
        <div class="h-64 animate-pulse rounded-3xl bg-gray-200" />
      </div>

      <div
        v-else-if="finished"
        class="mt-10 rounded-3xl border border-indigo-100 bg-white p-10 text-center shadow-xl shadow-indigo-200/50"
      >
        <p class="text-2xl font-bold text-indigo-700">Хичээл дууслаа</p>
        <p class="mt-2 text-sm text-gray-600">{{ reviewedCount }} карт давтлаа.</p>
        <button
          type="button"
          class="mt-6 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/40 transition hover:bg-indigo-700 active:scale-95"
          @click="loadQueue"
        >Дахин ачаалах</button>
      </div>

      <p v-else-if="!currentCard" class="mt-10 text-center text-gray-500">
        Одоогоор давтах карт байхгүй. Дараа дахин ирээрэй.
      </p>

      <div v-else class="mt-6">
        <div class="mb-3 flex items-center justify-between text-xs text-gray-500">
          <span>{{ index + 1 }} / {{ queue.length }}</span>
          <span>HSK {{ currentCard.hsk_level }}</span>
        </div>
        <div class="h-1.5 w-full overflow-hidden rounded-full bg-white/70">
          <div
            class="h-full rounded-full bg-indigo-500 transition-all duration-300"
            :style="{ width: progressPercent + '%' }"
          />
        </div>

        <div class="mt-5 rounded-3xl border border-indigo-100 bg-white p-8 text-center shadow-xl shadow-indigo-200/50">
          <div class="text-6xl font-semibold text-gray-900">{{ currentCard.simplified }}</div>
          <button
            type="button"
            class="mt-3 text-gray-400 transition hover:text-indigo-600"
            :aria-label="`Дуу: ${currentCard.simplified}`"
            @click="speak(currentCard.simplified)"
          >
            <svg class="mx-auto h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06a9 9 0 0 0 0-17.54z" />
            </svg>
          </button>

          <template v-if="revealed">
            <div class="mt-3 text-lg text-gray-500">{{ currentCard.pinyin }}</div>
            <div class="mt-4 text-xl font-medium text-gray-800">{{ currentCard.meaning_mn }}</div>
            <div v-if="currentCard.meaning_en" class="mt-1 text-sm text-gray-400">{{ currentCard.meaning_en }}</div>
            <div v-if="currentCard.pos" class="mt-3 flex justify-center gap-1.5">
              <span class="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-600">{{ currentCard.pos }}</span>
              <span v-if="currentCard.pos_mn" class="rounded-md bg-purple-50 px-1.5 py-0.5 text-[11px] font-medium text-purple-600">{{ currentCard.pos_mn }}</span>
            </div>
            <div v-if="currentCard.sentences?.length" class="mt-4 text-left">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Жишээ өгүүлбэр</p>
              <ul class="mt-1 space-y-1">
                <li v-for="(s, i) in currentCard.sentences" :key="i" class="text-sm text-gray-700">· {{ s }}</li>
              </ul>
            </div>
          </template>

          <button
            v-else
            type="button"
            class="mt-8 rounded-xl bg-indigo-600 px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/40 transition hover:bg-indigo-700 active:scale-95"
            @click="revealed = true"
          >Хариултыг харах</button>
        </div>

        <div v-if="revealed" class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            type="button"
            :disabled="saving"
            class="rounded-xl bg-rose-100 px-4 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-200 disabled:opacity-50"
            @click="rate('again')"
          >Дахин</button>
          <button
            type="button"
            :disabled="saving"
            class="rounded-xl bg-amber-100 px-4 py-3 text-sm font-semibold text-amber-700 transition hover:bg-amber-200 disabled:opacity-50"
            @click="rate('hard')"
          >Хэцүү</button>
          <button
            type="button"
            :disabled="saving"
            class="rounded-xl bg-sky-100 px-4 py-3 text-sm font-semibold text-sky-700 transition hover:bg-sky-200 disabled:opacity-50"
            @click="rate('good')"
          >Сайн</button>
          <button
            type="button"
            :disabled="saving"
            class="rounded-xl bg-emerald-100 px-4 py-3 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-200 disabled:opacity-50"
            @click="rate('easy')"
          >Амархан</button>
        </div>
        <p v-if="saving" class="mt-3 text-center text-xs text-gray-400">Хадгалж байна...</p>
      </div>
    </main>
  </div>
</template>
