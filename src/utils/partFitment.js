/**
 * ConfigurAuto Part Fitment Domain
 *
 * This module is deliberately independent from the UI and Zustand.
 *
 * Its responsibility is to answer:
 *
 *   "Can this physical part be mounted on this vehicle/build?"
 *
 * It does NOT answer:
 *
 *   "Should the user choose this?"
 *   "Is this a good option?"
 *   "Is this expensive?"
 *   "Will this hurt fuel economy?"
 *   "Is this recommended?"
 *
 * Those concerns are intentionally outside the fitment domain.
 *
 * Current interface representation:
 *
 *   interfaceIds: string[]
 *
 * Example:
 *
 *   "front-bumper-mount"
 *   "5x114.3-hub"
 *   "mustang-s550-brake-mount"
 *
 * The representation is intentionally simple today so the existing
 * catalog remains backwards compatible. The domain can later evolve
 * to richer interface objects without changing the configurator API.
 */

/**
 * @typedef {import('../data/carTypes.js').Car} Car
 * @typedef {import('../data/carTypes.js').CarOption} CarOption
 */

/**
 * @typedef {Object} FitmentProfile
 *
 * @property {string[]} compatibleVehicleIds
 * @property {string[]} incompatibleVehicleIds
 * @property {string[]} requiresOptionIds
 * @property {string[]} requiresCategories
 * @property {string[]} requiredInterfaceIds
 * @property {string[]} requiredDrivetrains
 * @property {string[]} conflicts
 * @property {string[]} providedInterfaceIds
 */

/**
 * Convert arbitrary input into a clean unique string array.
 *
 * @param {unknown} value
 * @returns {string[]}
 */
export function normalizeIdList(value) {
  if (!Array.isArray(value)) {
    return []
  }

  return [
    ...new Set(
      value.filter(
        (item) =>
          typeof item === 'string' &&
          item.trim().length > 0,
      ),
    ),
  ]
}

/**
 * Normalize the compatibility section of a part.
 *
 * Legacy `incompatibleWith` remains supported separately by the
 * compatibility engine for backwards compatibility with older data.
 *
 * @param {CarOption | null | undefined} option
 * @returns {FitmentProfile}
 */
export function getPartFitmentProfile(option) {
  const compatibility =
    option?.compatibility &&
    typeof option.compatibility === 'object'
      ? option.compatibility
      : {}

  return {
    compatibleVehicleIds: normalizeIdList(
      compatibility.compatibleVehicleIds,
    ),

    incompatibleVehicleIds: normalizeIdList(
      compatibility.incompatibleVehicleIds,
    ),

    requiresOptionIds: normalizeIdList(
      compatibility.requiresOptionIds,
    ),

    requiresCategories: normalizeIdList(
      compatibility.requiresCategories,
    ),

    requiredInterfaceIds: normalizeIdList(
      compatibility.requiredInterfaceIds,
    ),

    requiredDrivetrains: normalizeIdList(
      compatibility.requiredDrivetrains,
    ),

    conflicts: normalizeIdList(
      compatibility.conflicts,
    ),

    providedInterfaceIds: normalizeIdList(
      option?.interfaceIds,
    ),
  }
}

/**
 * Return the physical interfaces supplied by the base vehicle.
 *
 * @param {Car | null | undefined} car
 * @returns {Set<string>}
 */
export function getVehicleInterfaces(car) {
  return new Set(
    normalizeIdList(
      car?.interfaceIds,
    ),
  )
}

/**
 * Return interfaces supplied by currently installed parts.
 *
 * The candidate part being evaluated is deliberately NOT included.
 *
 * This distinction is fundamental:
 *
 *   candidate requires X
 *
 * means that X must already be supplied by the vehicle or by another
 * installed part. The candidate cannot satisfy its own mounting
 * requirement.
 *
 * @param {Car | null | undefined} car
 * @param {CarOption[]} selectedOptions
 * @returns {Set<string>}
 */
export function getInstalledInterfaces(
  car,
  selectedOptions,
) {
  const interfaces =
    getVehicleInterfaces(car)

  for (
    const option of
      selectedOptions ?? []
  ) {
    for (
      const interfaceId of
        normalizeIdList(
          option?.interfaceIds,
        )
    ) {
      interfaces.add(interfaceId)
    }
  }

  return interfaces
}

/**
 * Check whether all required interfaces are physically available.
 *
 * Only the vehicle and already-installed parts are considered.
 * The candidate itself is never added to the provided interface set.
 *
 * @param {Car | null | undefined} car
 * @param {CarOption[]} selectedOptions
 * @param {CarOption | null | undefined} candidate
 * @returns {{
 *   valid: boolean,
 *   missingInterfaceIds: string[],
 *   providedInterfaceIds: string[]
 * }}
 */
export function validateRequiredInterfaces(
  car,
  selectedOptions,
  candidate,
) {
  const profile =
    getPartFitmentProfile(
      candidate,
    )

  const provided =
    getInstalledInterfaces(
      car,
      selectedOptions,
    )

  const missing =
    profile.requiredInterfaceIds.filter(
      (interfaceId) =>
        !provided.has(
          interfaceId,
        ),
    )

  return {
    valid:
      missing.length === 0,

    missingInterfaceIds:
      missing,

    providedInterfaceIds: [
      ...provided,
    ],
  }
}

/**
 * Return all technical dependencies declared by a part.
 *
 * @param {CarOption | null | undefined} option
 * @returns {{
 *   optionIds: string[],
 *   categories: string[],
 *   interfaces: string[],
 *   drivetrains: string[]
 * }}
 */
export function getPartDependencies(
  option,
) {
  const profile =
    getPartFitmentProfile(
      option,
    )

  return {
    optionIds:
      profile.requiresOptionIds,

    categories:
      profile.requiresCategories,

    interfaces:
      profile.requiredInterfaceIds,

    drivetrains:
      profile.requiredDrivetrains,
  }
}

/**
 * Return all interfaces that a part supplies after installation.
 *
 * @param {CarOption | null | undefined} option
 * @returns {string[]}
 */
export function getPartProvidedInterfaces(
  option,
) {
  return getPartFitmentProfile(
    option,
  ).providedInterfaceIds
}

/**
 * Return a normalized physical fitment summary.
 *
 * This is useful later for:
 *
 * - fitment UI
 * - dependency graphs
 * - 3D mounting visualization
 * - backend validation
 * - automated build validation
 * - future physics systems
 *
 * @param {Car | null | undefined} car
 * @param {CarOption[]} selectedOptions
 * @param {CarOption | null | undefined} candidate
 * @returns {{
 *   partId: string | null,
 *   providedInterfaceIds: string[],
 *   requiredInterfaceIds: string[],
 *   availableInterfaceIds: string[],
 *   missingInterfaceIds: string[],
 *   requiresOptionIds: string[],
 *   requiresCategories: string[],
 *   requiredDrivetrains: string[],
 *   compatibleVehicleIds: string[],
 *   incompatibleVehicleIds: string[],
 *   conflicts: string[],
 *   physicallyMountable: boolean
 * }}
 */
export function describePartFitment(
  car,
  selectedOptions,
  candidate,
) {
  const profile =
    getPartFitmentProfile(
      candidate,
    )

  const interfaceValidation =
    validateRequiredInterfaces(
      car,
      selectedOptions,
      candidate,
    )

  return {
    partId:
      candidate?.id ?? null,

    providedInterfaceIds:
      profile.providedInterfaceIds,

    requiredInterfaceIds:
      profile.requiredInterfaceIds,

    availableInterfaceIds:
      interfaceValidation.providedInterfaceIds,

    missingInterfaceIds:
      interfaceValidation.missingInterfaceIds,

    requiresOptionIds:
      profile.requiresOptionIds,

    requiresCategories:
      profile.requiresCategories,

    requiredDrivetrains:
      profile.requiredDrivetrains,

    compatibleVehicleIds:
      profile.compatibleVehicleIds,

    incompatibleVehicleIds:
      profile.incompatibleVehicleIds,

    conflicts:
      profile.conflicts,

    physicallyMountable:
      interfaceValidation.valid,
  }
}