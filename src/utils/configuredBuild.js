import { OPTION_CATEGORIES } from './optionCompatibility.js'

/** @typedef {import('../data/carTypes.js').CarOptionsByCategory} CarOptionsByCategory */

/**
 * Keeps only the option-category values that can be considered for
 * restoration. Vehicle-specific existence and compatibility validation stays
 * in initForCar(), where the catalog vehicle is available.
 *
 * @param {unknown} selections
 * @returns {Partial<Record<keyof CarOptionsByCategory, string>>}
 */
export function normalizeBuildSelections(selections) {
  if (!selections || typeof selections !== 'object' || Array.isArray(selections)) return {}

  const normalized = {}
  for (const category of OPTION_CATEGORIES) {
    const optionId = selections[category]
    if (optionId === null || (typeof optionId === 'string' && optionId.length > 0)) {
      normalized[category] = optionId
    }
  }
  return normalized
}

/**
 * @typedef {{ buildId: string | null, carId: string, selectedOptions: Partial<Record<keyof CarOptionsByCategory, string>> }} ConfiguredBuild
 */

/**
 * @param {unknown} value
 * @returns {ConfiguredBuild | null}
 */
export function normalizeConfiguredBuild(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null

  const carId = value.carId
  if (typeof carId !== 'string' || carId.length === 0) return null

  return {
    buildId: value.id ?? value.buildId ?? null,
    carId,
    selectedOptions: normalizeBuildSelections(value.selectedOptions),
  }
}

/**
 * @param {string} carId
 * @param {unknown} selectedOptions
 * @returns {ConfiguredBuild | null}
 */
export function normalizeSharedBuild(carId, selectedOptions) {
  return normalizeConfiguredBuild({ carId, selectedOptions })
}
