<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import FlashcardDeck from '../components/FlashcardDeck.vue'

const route = useRoute()
const router = useRouter()

const selectedLevel = ref(Number(route.query.level) || 0)
const selectedGroup = ref(Number(route.query.group) || 0)
const words = ref([])
const stats = ref([])
const loading = ref(true)
const error = ref(false)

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

async function markGroupComplete() {
  if (!selectedLevel.value || !selectedGroup.value) return
  try {
    await fetch('/api/groups/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ level: selectedLevel.value, group: selectedGroup.value }),
    })
  } catch {
    // ignore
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
          <RouterLink
            to="/random-flashcards"
            class="rounded-full bg-indigo-50 px-4 py-1.5 font-semibold text-indigo-600 transition-all duration-200 hover:bg-indigo-100"
          >Random Flashcard</RouterLink>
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

      <p v-else-if="!words.length" class="mt-10 text-center text-gray-500">No cards available.</p>

      <FlashcardDeck v-else :words="words" @last-revealed="markGroupComplete" />
    </main>
  </div>
</template>
