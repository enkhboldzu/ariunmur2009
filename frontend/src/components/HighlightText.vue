<script setup>
import { computed } from 'vue'

const props = defineProps({
  text: { type: String, default: '' },
  query: { type: String, default: '' },
})

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]))
}

const html = computed(() => {
  const text = props.text ?? ''
  const query = props.query?.trim()
  if (!query) return escapeHtml(text)

  const pattern = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig')
  return text
    .split(pattern)
    .map((part, i) =>
      i % 2
        ? `<mark class="rounded bg-amber-200 px-0.5 text-inherit">${escapeHtml(part)}</mark>`
        : escapeHtml(part)
    )
    .join('')
})
</script>

<template>
  <span v-html="html" />
</template>
