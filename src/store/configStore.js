import { create } from 'zustand'
import {
  OPTION_CATEGORIES,
  buildDefaultSelections,
  createEmptySelections,
  findOptionInCategory,
  getSelectionConflicts,
  mergeBuildSelections,
} from '../utils/optionCompatibility.js'

/**
 * Configuration state for the active vehicle. Compatibility, selection
 * validation, and default/build merging are delegated to
 * optionCompatibility.js so the store does not maintain a competing rule set.
 */
const DEFAULT_ACCENT_COLOR = '#E9E7E2'

function getPaintAccent(car, selections) {
  const paint = findOptionInCategory(car, 'paint', selections.paint ?? '')
  return paint?.hex ?? DEFAULT_ACCENT_COLOR
}

export const useConfigStore = create((set) => ({
  selectedCarId: null,
  selectedCar: null,
  selectedOptions: createEmptySelections(),
  accentColor: DEFAULT_ACCENT_COLOR,

  initForCar: (car, optionalBuild) => {
    if (!car?.id || !car.options) {
      set({
        selectedCarId: null,
        selectedCar: null,
        selectedOptions: createEmptySelections(),
        accentColor: DEFAULT_ACCENT_COLOR,
      })
      return
    }

    const defaults = buildDefaultSelections(car)
    const selectedOptions = optionalBuild ? mergeBuildSelections(car, optionalBuild) : defaults

    set({
      selectedCarId: car.id,
      selectedCar: car,
      selectedOptions,
      accentColor: getPaintAccent(car, selectedOptions),
    })
  },

  clearCar: () =>
    set({
      selectedCarId: null,
      selectedCar: null,
      selectedOptions: createEmptySelections(),
      accentColor: DEFAULT_ACCENT_COLOR,
    }),

  selectOption: (category, optionId) =>
    set((state) => {
      const car = state.selectedCar
      if (!car || !OPTION_CATEGORIES.includes(category)) return {}

      const option = findOptionInCategory(car, category, optionId)
      if (!option || state.selectedOptions[category] === optionId) return {}

      const selectedOptions = { ...state.selectedOptions, [category]: optionId }
      if (getSelectionConflicts(car, selectedOptions).length) return {}
      return {
        selectedOptions,
        accentColor: category === 'paint' ? option.hex ?? state.accentColor : state.accentColor,
      }
    }),
}))
