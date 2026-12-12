/** @typedef {import('../data/carTypes.js').EngineSoundCategory} EngineSoundCategory */

let audioContext = null
let generation = 0

/** @type {OscillatorNode[]} */
let activeOscillators = []

/** @type {GainNode | null} */
let activeGain = null

let isPlaying = false

function getAudioContext() {
  if (typeof window === 'undefined') return null
  if (!audioContext) {
    audioContext = new AudioContext()
  }
  return audioContext
}

function stopOscillators() {
  for (const osc of activeOscillators) {
    try {
      osc.stop()
    } catch {
      /* already stopped */
    }
    osc.disconnect()
  }
  activeOscillators = []
  if (activeGain) {
    activeGain.disconnect()
    activeGain = null
  }
}

/**
 * @param {EngineSoundCategory} category
 */
function startProcedural(category) {
  const ctx = getAudioContext()
  if (!ctx) return

  const gain = ctx.createGain()
  gain.gain.value = 0
  gain.connect(ctx.destination)
  activeGain = gain

  const now = ctx.currentTime
  gain.gain.linearRampToValueAtTime(0.22, now + 0.35)

  if (category === 'ev-hum') {
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = 920
    const osc2 = ctx.createOscillator()
    osc2.type = 'triangle'
    osc2.frequency.value = 1840
    osc.connect(gain)
    osc2.connect(gain)
    osc.start()
    osc2.start()
    activeOscillators = [osc, osc2]
    return
  }

  if (category === 'diesel-truck') {
    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.value = 42
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 3.5
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 18
    lfo.connect(lfoGain)
    lfoGain.connect(osc.frequency)
    osc.connect(gain)
    osc.start()
    lfo.start()
    activeOscillators = [osc, lfo]
    return
  }

  const profiles = {
    'v8-muscle': { base: 62, detune: 31, type: 'sawtooth' },
    'i4-sport': { base: 118, detune: 59, type: 'square' },
    'v6-luxury': { base: 88, detune: 44, type: 'triangle' },
  }

  const profile = profiles[category] ?? profiles['v8-muscle']
  const osc = ctx.createOscillator()
  osc.type = /** @type {OscillatorType} */ (profile.type)
  osc.frequency.value = profile.base
  const osc2 = ctx.createOscillator()
  osc2.type = 'sine'
  osc2.frequency.value = profile.base + profile.detune
  osc.connect(gain)
  osc2.connect(gain)
  osc.start()
  osc2.start()
  activeOscillators = [osc, osc2]
}

/**
 * @param {EngineSoundCategory} category
 */
export async function playEngineSound(category) {
  stopEngineSound()
  const token = generation
  const ctx = getAudioContext()
  if (!ctx) throw new Error('Audio unavailable')
  await ctx.resume()
  if (token !== generation) return
  startProcedural(category)
  isPlaying = true
}

export function stopEngineSound() {
  generation += 1
  stopOscillators()
  isPlaying = false
}

export function getEngineSoundPlaying() { return isPlaying }

export function disposeEngineSound() {
  stopEngineSound()
  if (audioContext) audioContext.close().catch(() => {})
  audioContext = null
}
