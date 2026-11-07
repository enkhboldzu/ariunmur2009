let cachedVoice = null

function pickChineseVoice() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null
  const voices = window.speechSynthesis.getVoices()
  return voices.find((v) => v.lang?.toLowerCase().replace('_', '-').startsWith('zh')) || null
}

export function speak(text) {
  if (!text || typeof window === 'undefined' || !window.speechSynthesis) return

  const synth = window.speechSynthesis
  if (!cachedVoice) cachedVoice = pickChineseVoice()

  if (!cachedVoice) {
    synth.addEventListener(
      'voiceschanged',
      () => { cachedVoice = pickChineseVoice() },
      { once: true }
    )
  }

  synth.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  if (cachedVoice) {
    utterance.voice = cachedVoice
    utterance.lang = cachedVoice.lang
  } else {
    utterance.lang = 'zh-CN'
  }
  utterance.rate = 0.85
  synth.speak(utterance)
}
