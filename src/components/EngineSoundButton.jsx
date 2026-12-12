import { useEffect, useState } from 'react'
import { disposeEngineSound, getEngineSoundPlaying, playEngineSound, stopEngineSound } from '../utils/engineSound'

/** @typedef {import('../data/carTypes.js').EngineSoundCategory} EngineSoundCategory */

const LABELS = {
  'v8-muscle': 'V8 muscle',
  'i4-sport': 'Flat-six / sport',
  'v6-luxury': 'V6 luxury',
  'ev-hum': 'EV hum',
  'diesel-truck': 'Diesel truck',
}

/** @param {{ category: EngineSoundCategory }} props */
export default function EngineSoundButton({ category }) {
  const [failed, setFailed] = useState(false)
  const [playing, setPlaying] = useState(getEngineSoundPlaying())

  useEffect(() => {
    return () => {
      stopEngineSound()
      disposeEngineSound()
    }
  }, [])

  const toggle = async () => {
    if (playing) {
      await stopEngineSound()
      setPlaying(false)
      return
    }
    try { await playEngineSound(category) } catch { setFailed(true) }
    setPlaying(getEngineSoundPlaying())
  }

  return (
    <button
      type="button"
      onClick={toggle} disabled={failed}
      className={`accent-ring rounded border px-4 py-2 text-sm font-medium transition-colors ${
        playing
          ? 'border-[var(--color-accent)] accent-text'
          : 'border-steel/40 hover:border-[var(--color-accent)]'
      }`}
    >
      {failed ? 'Audio unavailable' : playing ? 'Stop engine' : 'Synthesized engine sound'} · {LABELS[category] ?? category}
    </button>
  )
}
