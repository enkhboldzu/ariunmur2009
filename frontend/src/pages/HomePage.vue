<script setup>
import { ref, computed } from 'vue'

const levels = [
  { level: 1, desc: 'HSK 1 — Basic conversations', difficulty: 'Анхан', badge: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100' },
  { level: 2, desc: 'HSK 2 — Everyday conversations', difficulty: 'Анхан', badge: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100' },
  { level: 3, desc: 'HSK 3 — Daily life & travel', difficulty: 'Дунд', badge: 'bg-amber-50 text-amber-600 ring-1 ring-amber-100' },
  { level: 4, desc: 'HSK 4 — Work, study & news', difficulty: 'Дунд', badge: 'bg-amber-50 text-amber-600 ring-1 ring-amber-100' },
  { level: 5, desc: 'HSK 5 — Advanced topics', difficulty: 'Ахисан', badge: 'bg-rose-50 text-rose-600 ring-1 ring-rose-100' },
]

const progress = ref([])
const due = ref(0)
const loading = ref(true)
const error = ref(false)
const visitCount = ref(null)
const completedGroups = ref([])

const total = computed(() => progress.value.reduce((acc, x) => acc + x.total, 0))
const totalStudied = computed(() => progress.value.reduce((acc, x) => acc + x.studied, 0))

const GROUP_SIZE = 30
const progressFor = (level) => progress.value.find((x) => x.hsk_level === level)
const countFor = (level) => progressFor(level)?.total ?? 0
const groupsFor = (level) => progressFor(level)?.groups ?? Math.ceil(countFor(level) / GROUP_SIZE)
const studiedFor = (level) => progressFor(level)?.studied ?? 0
const isGroupDone = (level, group) =>
  completedGroups.value.some((g) => g.hsk_level === level && g.group === group)
const percentFor = (level) => {
  const count = countFor(level)
  return count ? Math.round((studiedFor(level) / count) * 100) : 0
}

async function loadProgress() {
  loading.value = true
  error.value = false
  try {
    const res = await fetch('/api/progress')
    if (!res.ok) throw new Error()
    const data = await res.json()
    progress.value = Array.isArray(data.levels) ? data.levels : []
    due.value = data.due ?? 0
  } catch {
    error.value = true
    progress.value = []
  } finally {
    loading.value = false
  }
}

async function trackVisit() {
  try {
    const res = await fetch('/api/visits', { method: 'POST' })
    if (!res.ok) throw new Error()
    const data = await res.json()
    visitCount.value = data.count ?? null
  } catch {
    try {
      const res = await fetch('/api/visits')
      if (!res.ok) return
      const data = await res.json()
      visitCount.value = data.count ?? null
    } catch {
      // ignore
    }
  }
}

async function loadCompletedGroups() {
  try {
    const res = await fetch('/api/groups/completed')
    if (!res.ok) return
    const data = await res.json()
    completedGroups.value = Array.isArray(data.groups) ? data.groups : []
  } catch {
    // ignore
  }
}

loadProgress()
trackVisit()
loadCompletedGroups()
</script>

<template>
  <div
    class="relative min-h-screen bg-cover bg-center bg-[url('https://images.pexels.com/photos/36480901/pexels-photo-36480901.jpeg?auto=compress&cs=tinysrgb&w=1920')] p-6"
  >
    <div class="absolute inset-0 bg-white/40" />
    <div class="relative mx-auto max-w-2xl">
      <div class="mb-3 rounded-2xl bg-white/95 px-4 py-3 text-center shadow-lg shadow-indigo-200/50 ring-1 ring-indigo-100">
        <p class="text-sm font-semibold text-gray-700">
          Нийт зочилсон хүмүүс:
          <span class="ml-1 text-xl font-bold tabular-nums text-indigo-700">{{ visitCount === null ? '…' : visitCount.toLocaleString() }}</span>
        </p>
      </div>

      <header class="flex flex-wrap items-center justify-between gap-3 py-3">
        <RouterLink to="/" class="text-lg font-bold text-indigo-700 drop-shadow-sm">HSK Үгсийн сан</RouterLink>
        <nav class="flex gap-2 text-sm">
          <RouterLink
            to="/"
            class="rounded-full bg-indigo-600 px-4 py-1.5 font-semibold text-white shadow-lg shadow-indigo-600/40 transition-all duration-200"
          >Нүүр</RouterLink>
          <RouterLink
            to="/vocab"
            class="rounded-full bg-white/90 px-4 py-1.5 font-semibold text-indigo-600 transition-all duration-200 hover:bg-white"
          >Үгсийн сан</RouterLink>
          <RouterLink
            to="/flashcards"
            class="rounded-full bg-white/90 px-4 py-1.5 font-semibold text-indigo-600 transition-all duration-200 hover:bg-white"
          >Flashcard</RouterLink>
          <RouterLink
            to="/random-flashcards"
            class="rounded-full bg-white/90 px-4 py-1.5 font-semibold text-indigo-600 transition-all duration-200 hover:bg-white"
          >Random Flashcard</RouterLink>
        </nav>
      </header>

      <div class="flex flex-col gap-8 rounded-3xl border border-indigo-100 bg-white/90 p-8 shadow-2xl shadow-indigo-200/60 backdrop-blur-xl sm:p-12">
        <div class="text-center">
          <p class="text-sm text-gray-500">
            <template v-if="loading">Ачаалж байна...</template>
            <template v-else>{{ totalStudied }} / {{ total }} үг сурагдсан</template>
          </p>
          <div class="mx-auto mt-2 h-2 w-full max-w-sm overflow-hidden rounded-full bg-indigo-50">
            <div
              class="h-full rounded-full bg-indigo-500 transition-all duration-500"
              :class="{ 'animate-pulse': loading }"
              :style="{ width: (total ? Math.round((totalStudied / total) * 100) : 0) + '%' }"
            />
          </div>
        </div>

        <p v-if="error" class="rounded-xl bg-red-50 p-3 text-center text-sm text-red-600">
          Явцын мэдээллийг ачаалах боломжгүй байна. Дараа дахин оролдоно уу.
        </p>

        <div class="flex flex-col divide-y divide-gray-100">
          <div
            v-for="item in levels"
            :key="item.level"
            class="-mx-3 flex flex-col items-center gap-4 rounded-xl px-3 py-3 transition-colors duration-200 hover:bg-indigo-50/80 sm:flex-row"
          >
            <RouterLink
              :to="`/vocab?level=${item.level}`"
              class="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-blue-400/80 text-base font-semibold text-white shadow-lg shadow-blue-400/30 transition-all duration-200 hover:bg-blue-500"
            >HSK {{ item.level }}</RouterLink>

            <div class="flex w-full flex-col items-center gap-1.5 sm:items-start">
              <div class="flex flex-wrap items-center justify-center gap-2">
                <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="item.badge">
                  {{ item.difficulty }}
                </span>
                <span class="text-xs font-semibold text-indigo-600">
                  <template v-if="loading">…</template>
                  <template v-else>{{ countFor(item.level) }} үг</template>
                </span>
              </div>
              <span class="text-sm text-gray-600">{{ item.desc }}</span>
              <div class="flex w-full max-w-xs items-center gap-2">
                <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                  <div
                    class="h-full rounded-full bg-indigo-500 transition-all duration-500"
                    :style="{ width: percentFor(item.level) + '%' }"
                  />
                </div>
                <span class="text-[11px] tabular-nums text-gray-500">
                  <template v-if="loading">…</template>
                  <template v-else>{{ studiedFor(item.level) }}/{{ countFor(item.level) }}</template>
                </span>
              </div>
              <div v-if="!loading && groupsFor(item.level)" class="flex flex-wrap items-center gap-1 pt-1">
                <span class="mr-1 text-[11px] font-medium text-gray-400">Бүлэг:</span>
                <RouterLink
                  v-for="g in groupsFor(item.level)"
                  :key="g"
                  :to="`/vocab?level=${item.level}&group=${g}`"
                  :class="[
                    'flex h-6 w-6 items-center justify-center rounded-lg text-[11px] font-semibold transition',
                    isGroupDone(item.level, g)
                      ? 'bg-sky-200 text-sky-800 ring-1 ring-sky-300 hover:bg-sky-300'
                      : 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 hover:bg-indigo-600 hover:text-white',
                  ]"
                >{{ g }}</RouterLink>
              </div>
            </div>

          </div>
        </div>

        <div class="flex flex-col items-center gap-3 border-t border-gray-200 pt-8 sm:flex-row sm:justify-center">
          <RouterLink
            to="/vocab"
            class="rounded-xl bg-blue-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/40 transition-all duration-200 hover:bg-blue-600 hover:shadow-xl hover:shadow-blue-600/40 active:scale-95"
          >Бүх үгсийн санг нээх ({{ total }} үг) →</RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>
