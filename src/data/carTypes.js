/**
 * Rule data used only for genuine technical compatibility. These optional
 * fields deliberately do not express recommendations, cost, comfort,
 * performance preferences, or manufacturer preferences.
 *
 * @typedef {Object} PartCompatibility
 * @property {string[]} [compatibleVehicleIds]
 *   Restricts a part to the listed vehicle ids.
 * @property {string[]} [incompatibleVehicleIds]
 *   Vehicle ids that physically cannot use the part.
 * @property {string[]} [requiresOptionIds]
 *   Installed part ids required by this part.
 * @property {(keyof CarOptionsByCategory)[]} [requiresCategories]
 *   Categories that must contain a selected part.
 * @property {string[]} [requiredInterfaceIds]
 *   Physical mounting/interfaces required by this part.
 * @property {string[]} [requiredDrivetrains]
 *   Drivetrains that can physically use the part.
 * @property {string[]} [conflicts]
 *   Additional conflicting part ids.
 *   `incompatibleWith` remains supported for backwards compatibility.
 */

/**
 * A selectable vehicle part.
 *
 * Existing options remain valid parts so existing option ids and category ids
 * remain stable for the configurator and saved builds.
 *
 * @typedef {Object} CarOption
 * @property {string} id
 * @property {string} name
 * @property {number} priceAdd
 * @property {string} [hex]
 * @property {string[]} [incompatibleWith]
 * @property {PartCompatibility} [compatibility]
 * @property {string[]} [interfaceIds]
 * @property {number} [horsepowerOverride]
 * @property {string} [torqueOverride]
 * @property {number} [zeroToSixtyOverride]
 * @property {string} [topSpeedOverride]
 */

/**
 * @typedef {Object} CarSpecs
 * @property {number} horsepower
 * @property {string} torque
 * @property {number} zeroToSixty
 * @property {string} topSpeed
 * @property {string} drivetrain
 */

/**
 * @typedef {Object} CarReview
 * @property {string} author
 * @property {number} rating
 * @property {string} summary
 */

/**
 * @typedef {Object} CarOptionsByCategory
 * @property {CarOption[]} paint
 * @property {CarOption[]} engine
 * @property {CarOption[]} transmission
 * @property {CarOption[]} wheels
 * @property {CarOption[]} interior
 */

/**
 * @typedef {
 *   "v8-muscle" |
 *   "i4-sport" |
 *   "v6-luxury" |
 *   "ev-hum" |
 *   "diesel-truck"
 * } EngineSoundCategory
 */

/**
 * @typedef {Object} Car
 * @property {string} id
 * @property {string} make
 * @property {string} model
 * @property {number} year
 * @property {string} bodyStyle
 * @property {number} basePrice
 * @property {string} modelPath
 * @property {string} paintMaterialName
 * @property {string[]} [interfaceIds]
 * @property {string} thumbnail
 * @property {CarSpecs} specs
 * @property {EngineSoundCategory} engineSoundCategory
 * @property {CarOptionsByCategory} options
 * @property {CarReview[]} reviews
 * @property {string[]} compareWith
 */

/** @type {Record<keyof CarOptionsByCategory, string>} */
export const OPTION_CATEGORY_LABELS = {
  paint: 'paint',
  engine: 'engine',
  transmission: 'transmission',
  wheels: 'wheels',
  interior: 'interior',
}

export {}