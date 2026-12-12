/** @typedef {import('../data/carTypes.js').CarOptionsByCategory} CarOptionsByCategory */

import { OPTION_CATEGORIES } from './optionCompatibility.js'
import { normalizeBuildSelections } from './configuredBuild.js'

/**
 * @param {Partial<Record<keyof CarOptionsByCategory, string | null>>} selectedOptions
 */
export function encodeBuildPayload(selectedOptions) {
  const json = JSON.stringify(selectedOptions)
  return btoa(unescape(encodeURIComponent(json)))
}

/**
 * @param {string} param
 * @returns {Partial<Record<keyof CarOptionsByCategory, string | null>> | null}
 */
export function decodeBuildPayload(param) {
  try {
    if (typeof param !== 'string' || param.length > 8192) return null
    const json = decodeURIComponent(escape(atob(param)))
    const parsed = JSON.parse(json)
    if (Array.isArray(parsed) || Object.values(parsed ?? {}).some(value => value !== null && typeof value !== 'string')) return null
    if (typeof parsed !== 'object' || parsed === null) return null
    if (Object.keys(parsed).some(key => !OPTION_CATEGORIES.includes(key))) return null
    return normalizeBuildSelections(parsed)
  } catch {
    return null
  }
}

/**
 * @param {string} carId
 * @param {Partial<Record<keyof CarOptionsByCategory, string | null>>} selectedOptions
 */
export function buildShareUrl(carId, selectedOptions) {
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  return `${origin}/car/${encodeURIComponent(carId)}?build=${encodeURIComponent(encodeBuildPayload(selectedOptions))}`
}
