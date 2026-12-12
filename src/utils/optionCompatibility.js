/** @typedef {import('../data/carTypes.js').Car} Car */
/** @typedef {import('../data/carTypes.js').CarOption} CarOption */
/** @typedef {import('../data/carTypes.js').CarOptionsByCategory} CarOptionsByCategory */

import {
  getPartFitmentProfile,
  normalizeIdList,
  validateRequiredInterfaces,
} from './partFitment.js'

/** @type {(keyof CarOptionsByCategory)[]} */
export const OPTION_CATEGORIES = [
  'paint',
  'engine',
  'transmission',
  'wheels',
  'interior',
]

/**
 * Compatibility is deliberately limited to hard technical constraints.
 *
 * These rules must NOT be used for:
 *
 * - price
 * - comfort
 * - aesthetics
 * - fuel economy
 * - performance preference
 * - rarity
 * - manufacturer recommendations
 */
export const COMPATIBILITY_REASON_CODES =
  Object.freeze({
    VEHICLE_NOT_ALLOWED:
      'vehicle-not-allowed',

    VEHICLE_EXCLUDED:
      'vehicle-excluded',

    MISSING_REQUIRED_OPTION:
      'missing-required-option',

    MISSING_REQUIRED_CATEGORY:
      'missing-required-category',

    MISSING_INTERFACE:
      'missing-interface',

    DRIVETRAIN_NOT_ALLOWED:
      'drivetrain-not-allowed',

    CONFLICT:
      'conflict',

    UNKNOWN_OPTION:
      'unknown-option',
  })

/**
 * @returns {Record<keyof CarOptionsByCategory, null>}
 */
export function createEmptySelections() {
  return Object.fromEntries(
    OPTION_CATEGORIES.map(
      (category) => [category, null],
    ),
  )
}

/**
 * @param {Car} car
 * @param {keyof CarOptionsByCategory} category
 * @param {string} optionId
 * @returns {CarOption | undefined}
 */
export function findOptionInCategory(
  car,
  category,
  optionId,
) {
  return car?.options?.[category]?.find(
    (option) =>
      option.id === optionId,
  )
}

/**
 * @param {Car} car
 * @param {string} optionId
 * @returns {CarOption | undefined}
 */
export function findOptionById(
  car,
  optionId,
) {
  if (!car || !optionId) {
    return undefined
  }

  for (const category of OPTION_CATEGORIES) {
    const match =
      findOptionInCategory(
        car,
        category,
        optionId,
      )

    if (match) {
      return match
    }
  }

  return undefined
}

/**
 * @param {Car} car
 * @param {string} optionId
 * @returns {keyof CarOptionsByCategory | undefined}
 */
export function findCategoryForOptionId(
  car,
  optionId,
) {
  if (!car || !optionId) {
    return undefined
  }

  for (const category of OPTION_CATEGORIES) {
    if (
      findOptionInCategory(
        car,
        category,
        optionId,
      )
    ) {
      return category
    }
  }

  return undefined
}

/**
 * Return the selected options that participate in the
 * compatibility evaluation.
 *
 * When replacing a category, its current selection is excluded.
 * This allows the candidate to replace it cleanly.
 *
 * @param {Car} car
 * @param {Record<string, string | null>} selections
 * @param {keyof CarOptionsByCategory} [excludedCategory]
 * @returns {CarOption[]}
 */
function getSelectedOptions(
  car,
  selections,
  excludedCategory,
) {
  return OPTION_CATEGORIES
    .filter(
      (category) =>
        category !== excludedCategory,
    )
    .map((category) => {
      const optionId =
        selections?.[category]

      if (!optionId) {
        return undefined
      }

      return findOptionInCategory(
        car,
        category,
        optionId,
      )
    })
    .filter(Boolean)
}

/**
 * Determine whether the candidate conflicts with
 * an already installed option.
 *
 * Both directions are supported:
 *
 * candidate -> installed
 * installed -> candidate
 *
 * @param {CarOption} candidate
 * @param {CarOption[]} selectedOptions
 * @returns {CarOption | null}
 */
function getRuleConflict(
  candidate,
  selectedOptions,
) {
  const candidateProfile =
    getPartFitmentProfile(
      candidate,
    )

  const candidateConflicts =
    new Set([
      ...normalizeIdList(
        candidate?.incompatibleWith,
      ),
      ...candidateProfile.conflicts,
    ])

  for (const selected of selectedOptions) {
    const selectedProfile =
      getPartFitmentProfile(
        selected,
      )

    const selectedConflicts =
      new Set([
        ...normalizeIdList(
          selected?.incompatibleWith,
        ),
        ...selectedProfile.conflicts,
      ])

    if (
      candidateConflicts.has(
        selected.id,
      ) ||
      selectedConflicts.has(
        candidate.id,
      )
    ) {
      return selected
    }
  }

  return null
}

/**
 * Return the first hard technical rule that prevents
 * a candidate from being installed.
 *
 * @param {Car} car
 * @param {Record<string, string | null>} selections
 * @param {CarOption} candidate
 * @param {keyof CarOptionsByCategory} [replacingCategory]
 *
 * @returns {{
 *   blocked: boolean,
 *   reasonCode?: string,
 *   reason?: string,
 *   conflictingOptionId?: string,
 *   conflictingOptionName?: string,
 *   conflictingCategory?: keyof CarOptionsByCategory,
 *   requiredOptionId?: string,
 *   requiredCategory?: keyof CarOptionsByCategory,
 *   requiredInterfaceId?: string,
 *   missingInterfaceIds?: string[],
 *   rule?: string,
 * }}
 */
export function getOptionAvailability(
  car,
  selections,
  candidate,
  replacingCategory,
) {
  if (!car || !candidate) {
    return {
      blocked: true,
      reasonCode:
        COMPATIBILITY_REASON_CODES.UNKNOWN_OPTION,
      reason:
        'No valid vehicle or part was supplied.',
    }
  }

  const profile =
    getPartFitmentProfile(
      candidate,
    )

  const selectedOptions =
    getSelectedOptions(
      car,
      selections,
      replacingCategory,
    )

  /*
   * ---------------------------------------------------------------
   * VEHICLE ALLOW LIST
   * ---------------------------------------------------------------
   */

  if (
    profile.compatibleVehicleIds
      .length > 0 &&
    !profile.compatibleVehicleIds.includes(
      car.id,
    )
  ) {
    return {
      blocked: true,
      reasonCode:
        COMPATIBILITY_REASON_CODES.VEHICLE_NOT_ALLOWED,
      reason:
        'This part is not physically compatible with this vehicle.',
      rule:
        'compatibleVehicleIds',
    }
  }

  /*
   * ---------------------------------------------------------------
   * VEHICLE EXCLUSION LIST
   * ---------------------------------------------------------------
   */

  if (
    profile.incompatibleVehicleIds.includes(
      car.id,
    )
  ) {
    return {
      blocked: true,
      reasonCode:
        COMPATIBILITY_REASON_CODES.VEHICLE_EXCLUDED,
      reason:
        'This part is physically incompatible with this vehicle.',
      rule:
        'incompatibleVehicleIds',
    }
  }

  /*
   * ---------------------------------------------------------------
   * DRIVETRAIN REQUIREMENT
   * ---------------------------------------------------------------
   */

  if (
    profile.requiredDrivetrains.length >
      0 &&
    !profile.requiredDrivetrains.includes(
      car.specs?.drivetrain,
    )
  ) {
    return {
      blocked: true,
      reasonCode:
        COMPATIBILITY_REASON_CODES.DRIVETRAIN_NOT_ALLOWED,
      reason:
        `This part requires a ${profile.requiredDrivetrains.join(' or ')} drivetrain.`,
      rule:
        'requiredDrivetrains',
    }
  }

  /*
   * ---------------------------------------------------------------
   * REQUIRED OPTIONS
   * ---------------------------------------------------------------
   */

  const selectedIds =
    new Set(
      selectedOptions.map(
        (option) => option.id,
      ),
    )

  for (
    const requiredOptionId of
      profile.requiresOptionIds
  ) {
    if (
      !selectedIds.has(
        requiredOptionId,
      )
    ) {
      const requiredOption =
        findOptionById(
          car,
          requiredOptionId,
        )

      return {
        blocked: true,
        reasonCode:
          COMPATIBILITY_REASON_CODES.MISSING_REQUIRED_OPTION,
        reason: requiredOption
          ? `Requires ${requiredOption.name}.`
          : 'A required compatible part is not installed.',
        requiredOptionId,
        rule:
          'requiresOptionIds',
      }
    }
  }

  /*
   * ---------------------------------------------------------------
   * REQUIRED CATEGORIES
   * ---------------------------------------------------------------
   */

  for (
    const requiredCategory of
      profile.requiresCategories
  ) {
    if (
      !OPTION_CATEGORIES.includes(
        requiredCategory,
      )
    ) {
      continue
    }

    const categorySelected =
      selections?.[
        requiredCategory
      ]

    /*
     * If the candidate itself is replacing the
     * required category, that category is satisfied
     * by the candidate.
     */
    if (
      !categorySelected &&
      requiredCategory !==
        replacingCategory
    ) {
      return {
        blocked: true,
        reasonCode:
          COMPATIBILITY_REASON_CODES.MISSING_REQUIRED_CATEGORY,
        reason:
          `Requires a selected ${requiredCategory} part.`,
        requiredCategory,
        rule:
          'requiresCategories',
      }
    }
  }

  /*
   * ---------------------------------------------------------------
   * PHYSICAL INTERFACES
   * ---------------------------------------------------------------
   *
   * IMPORTANT:
   *
   * We deliberately do NOT add candidate.interfaceIds
   * before checking candidate.requiredInterfaceIds.
   *
   * A part cannot satisfy its own mounting requirement.
   *
   * Interfaces come from:
   *
   *   vehicle
   *   +
   *   already installed parts
   *
   * The candidate's interfaces become available only
   * after the candidate is successfully installed.
   */

  const interfaceValidation =
    validateRequiredInterfaces(
      car,
      selectedOptions,
      candidate,
    )

  if (
    !interfaceValidation.valid
  ) {
    return {
      blocked: true,
      reasonCode:
        COMPATIBILITY_REASON_CODES.MISSING_INTERFACE,
      reason:
        'A required physical mounting/interface is not available.',
      requiredInterfaceId:
        interfaceValidation
          .missingInterfaceIds[0],
      missingInterfaceIds:
        interfaceValidation.missingInterfaceIds,
      rule:
        'requiredInterfaceIds',
    }
  }

  /*
   * ---------------------------------------------------------------
   * PART CONFLICTS
   * ---------------------------------------------------------------
   */

  const conflictingOption =
    getRuleConflict(
      candidate,
      selectedOptions,
    )

  if (conflictingOption) {
    const conflictingCategory =
      findCategoryForOptionId(
        car,
        conflictingOption.id,
      )

    return {
      blocked: true,
      reasonCode:
        COMPATIBILITY_REASON_CODES.CONFLICT,
      reason:
        `Not physically compatible with ${conflictingOption.name}.`,
      conflictingOptionId:
        conflictingOption.id,
      conflictingOptionName:
        conflictingOption.name,
      conflictingCategory,
      rule:
        'conflicts',
    }
  }

  return {
    blocked: false,
  }
}

/**
 * Backwards-compatible boolean compatibility API.
 *
 * @param {Car} car
 * @param {Record<string, string | null>} selections
 * @param {string} candidateOptionId
 * @param {keyof CarOptionsByCategory} [replacingCategory]
 * @returns {boolean}
 */
export function isCompatibleOption(
  car,
  selections,
  candidateOptionId,
  replacingCategory,
) {
  const candidate =
    findOptionById(
      car,
      candidateOptionId,
    )

  if (!candidate) {
    return false
  }

  return !getOptionAvailability(
    car,
    selections,
    candidate,
    replacingCategory,
  ).blocked
}

/**
 * Validate every selected option against
 * the complete active build.
 *
 * @param {Car} car
 * @param {Record<string, string | null>} selections
 * @returns {Array<object>}
 */
export function getSelectionConflicts(
  car,
  selections,
) {
  const conflicts = []

  if (!car) {
    return conflicts
  }

  for (
    const category of
      OPTION_CATEGORIES
  ) {
    const optionId =
      selections?.[category]

    if (!optionId) {
      continue
    }

    const option =
      findOptionInCategory(
        car,
        category,
        optionId,
      )

    if (!option) {
      conflicts.push({
        category,
        optionId,
        blocked: true,
        reasonCode:
          COMPATIBILITY_REASON_CODES.UNKNOWN_OPTION,
        reason:
          'The selected part no longer exists in this vehicle catalog.',
      })

      continue
    }

    const availability =
      getOptionAvailability(
        car,
        selections,
        option,
        category,
      )

    if (
      availability.blocked
    ) {
      conflicts.push({
        category,
        optionId,
        ...availability,
      })
    }
  }

  return conflicts
}

/**
 * @param {Car} car
 * @param {Record<string, string | null>} selections
 * @param {keyof CarOptionsByCategory} category
 */
export function getActiveSelectionConflict(
  car,
  selections,
  category,
) {
  const selectedId =
    selections?.[category]

  if (!selectedId) {
    return null
  }

  const selectedOption =
    findOptionInCategory(
      car,
      category,
      selectedId,
    )

  if (!selectedOption) {
    return null
  }

  const availability =
    getOptionAvailability(
      car,
      selections,
      selectedOption,
      category,
    )

  if (!availability.blocked) {
    return null
  }

  return {
    conflictingOptionId:
      availability.conflictingOptionId,

    conflictingOptionName:
      availability.conflictingOptionName,

    conflictingCategory:
      availability.conflictingCategory,

    reasonCode:
      availability.reasonCode,

    reason:
      availability.reason,

    missingInterfaceIds:
      availability.missingInterfaceIds,
  }
}

/**
 * Build a technically valid default configuration.
 *
 * Defaults prefer included-price options but never override
 * actual compatibility rules.
 *
 * @param {Car} car
 * @returns {Record<keyof CarOptionsByCategory, string | null>}
 */
export function buildDefaultSelections(
  car,
) {
  const selections =
    createEmptySelections()

  if (!car) {
    return selections
  }

  for (
    const category of
      OPTION_CATEGORIES
  ) {
    const list =
      car.options?.[category] ?? []

    if (list.length === 0) {
      continue
    }

    const included =
      list.find(
        (option) =>
          option.priceAdd === 0,
      )

    const ordered =
      included
        ? [
            included,
            ...list.filter(
              (option) =>
                option !== included,
            ),
          ]
        : list

    const compatible =
      ordered.find(
        (candidate) =>
          !getOptionAvailability(
            car,
            selections,
            candidate,
            category,
          ).blocked,
      )

    selections[category] =
      compatible?.id ?? null
  }

  return selections
}

/**
 * Merge a saved/shared build into safe defaults.
 *
 * The incoming build is never allowed to bypass
 * technical compatibility validation.
 *
 * @param {Car} car
 * @param {Partial<Record<string, string | null>>} override
 * @returns {Record<keyof CarOptionsByCategory, string | null>}
 */
export function mergeBuildSelections(
  car,
  override,
) {
  const merged =
    buildDefaultSelections(
      car,
    )

  const supplied =
    override &&
    typeof override === 'object'
      ? override
      : {}

  const requested = {...merged, ...Object.fromEntries(
    OPTION_CATEGORIES.filter(category => Object.hasOwn(supplied,category)).map(category => [category,supplied[category]])
  )}
  if (!getSelectionConflicts(car, requested).length) return requested

  const pending =
    OPTION_CATEGORIES.filter(
      (category) =>
        typeof supplied[
          category
        ] === 'string' &&
        supplied[
          category
        ].length > 0,
    )

  /*
   * Fixed-point resolution allows dependencies
   * to resolve without depending on category order.
   */
  for (
    let pass = 0;
    pass <
      OPTION_CATEGORIES.length + 1 &&
      pending.length > 0;
    pass += 1
  ) {
    let progress = false

    for (
      let index =
        pending.length - 1;
      index >= 0;
      index -= 1
    ) {
      const category =
        pending[index]

      const optionId =
        supplied[category]

      const candidate =
        findOptionInCategory(
          car,
          category,
          optionId,
        )

      if (!candidate) {
        pending.splice(
          index,
          1,
        )
        continue
      }

      const availability =
        getOptionAvailability(
          car,
          merged,
          candidate,
          category,
        )

      if (
        !availability.blocked
      ) {
        merged[category] =
          optionId

        pending.splice(
          index,
          1,
        )

        progress = true
      }
    }

    if (!progress) {
      break
    }
  }

  return merged
}

/**
 * @param {Car} car
 * @param {Record<string, string | null>} selections
 * @returns {number}
 */
export function computeConfiguredPrice(
  car,
  selections,
) {
  if (!car) {
    return 0
  }

  let total =
    car.basePrice

  for (
    const category of
      OPTION_CATEGORIES
  ) {
    const option =
      findOptionInCategory(
        car,
        category,
        selections?.[
          category
        ] ?? '',
      )

    if (option) {
      total += option.priceAdd
    }
  }

  return total
}

/**
 * @typedef {{
 *   category: keyof CarOptionsByCategory,
 *   name: string,
 *   priceAdd: number
 * }} SelectedItem
 */

/**
 * @param {Car} car
 * @param {Record<string, string | null>} selections
 * @returns {SelectedItem[]}
 */
export function buildSelectedItemsList(
  car,
  selections,
) {
  /** @type {SelectedItem[]} */
  const items = []

  if (!car) {
    return items
  }

  for (
    const category of
      OPTION_CATEGORIES
  ) {
    const option =
      findOptionInCategory(
        car,
        category,
        selections?.[
          category
        ] ?? '',
      )

    if (option) {
      items.push({
        category,
        name: option.name,
        priceAdd:
          option.priceAdd,
      })
    }
  }

  return items
}