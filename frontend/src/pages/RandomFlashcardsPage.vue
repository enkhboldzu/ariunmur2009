<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import FlashcardDeck from '../components/FlashcardDeck.vue'

const route = useRoute()
const router = useRouter()

const selectedLevel = ref(Number(route.query.level) || 0)
const words = ref([])
const loading = ref(false)
const error = ref(false)

async function loadRandom() {
  if (!selectedLevel.value) {
    words.value = []
    return
  }
  loading.value = true
  error.value = false
  const params = new URLSearchParams({ level: selectedLevel.value, limit: '30' })
  const exclude = words.value.map((w) => w.id).join(',')
  if (exclude) params.set('exclude', exclude)
  try {
    const res = await fetch(`/api/words/random?${params}`)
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

function selectLevel(lvl) {
  selectedLevel.value = lvl
  words.value = []
  router.replace({ path: '/random-flashcards', query: lvl ? { level: String(lvl) } : {} })
  loadRandom()
}

watch(() => route.query.level, (v) => {
  const next = Number(v) || 0
  if (next !== selectedLevel.value) {
    selectedLevel.value = next
    words.value = []
    loadRandom()
  }
})

if (selectedLevel.value) loadRandom()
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
          >Home</RouterLink>
          <RouterLink
            to="/vocab"
            class="rounded-full px-4 py-1.5 font-semibold transition-all duration-200"
          >Vocabulary</RouterLink>
          <RouterLink
            to="/flashcards"
            class="rounded-full px-4 py-1.5 font-semibold transition-all duration-200"
          >Flashcard</RouterLink>
          <RouterLink
            to="/random-flashcards"
            class="rounded-full bg-indigo-600 px-4 py-1.5 font-semibold text-white shadow-lg shadow-indigo-500/40 transition-all duration-200"
          >Random Flashcard</RouterLink>
        </nav>
      </div>
    </header>

    <main class="mx-auto max-w-2xl px-4 pt-4">
      <p class="text-center text-sm font-semibold text-gray-600">Choose an HSK level for 30 random words</p>
      <div class="mt-3 flex flex-wrap justify-center gap-2">
        <button
          v-for="lvl in [1, 2, 3, 4, 5]"
          :key="lvl"
          type="button"
          :class="[
            'rounded-full px-5 py-2 text-sm font-semibold transition',
            selectedLevel === lvl
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/40'
              : 'bg-white text-indigo-600 ring-1 ring-indigo-100 hover:bg-indigo-50',
          ]"
          @click="selectLevel(lvl)"
        >HSK {{ lvl }}</button>
      </div>

      <button
        v-if="selectedLevel && words.length && !loading"
        type="button"
        class="mx-auto mt-4 block rounded-xl bg-white px-5 py-2 text-xs font-semibold text-indigo-600 ring-1 ring-indigo-100 transition hover:bg-indigo-50"
        @click="loadRandom"
      >New random 30 →</button>

      <p v-if="error" class="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
        Could not load random words. Please try again.
      </p>

      <div v-if="loading" class="mt-8 h-80 animate-pulse rounded-3xl bg-gray-200" />

      <p v-else-if="selectedLevel && !words.length" class="mt-10 text-center text-gray-500">
        No cards available.
      </p>

      <FlashcardDeck v-else-if="words.length" :words="words" />
    </main>
  </div>
</template>
