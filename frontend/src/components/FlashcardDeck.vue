<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { speak } from '../lib/speech'

const props = defineProps({
  words: { type: Array, required: true },
})
const emit = defineEmits(['last-revealed'])

const index = ref(0)
const revealed = ref(false)

const current = computed(() => props.words[index.value] || null)

watch(() => props.words, () => {
  index.value = 0
  revealed.value = false
})

function flip() {
  revealed.value = !revealed.value
  if (revealed.value && index.value === props.words.length - 1) {
    emit('last-revealed')
  }
}

function next() {
  if (index.value < props.words.length - 1) {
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

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div v-if="current">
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
            :aria-label="`Sound: ${current.simplified}`"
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
</template>
