/** @typedef {import('../data/carTypes.js').Car} Car */
/** @typedef {import('../data/carTypes.js').CarSpecs} CarSpecs */

import { findOptionById } from './optionCompatibility.js'

/**
 * @param {Car} car
 * @param {Record<string, string | null>} selectedOptions
 * @returns {CarSpecs & { engineName: string, transmissionName: string, year: number }}
 */
export function getEffectiveSpecs(car, selectedOptions) {
  const base = car.specs
  const engineId = selectedOptions?.engine
  const transmissionId = selectedOptions?.transmission
  const engineOpt = engineId ? findOptionById(car, engineId) : undefined
  const transmissionOpt = transmissionId ? findOptionById(car, transmissionId) : undefined

  return {
    horsepower: engineOpt?.horsepowerOverride ?? base.horsepower,
    torque: engineOpt?.torqueOverride ?? base.torque,
    zeroToSixty: engineOpt?.zeroToSixtyOverride ?? base.zeroToSixty,
    topSpeed: engineOpt?.topSpeedOverride ?? base.topSpeed,
    drivetrain: base.drivetrain,
    year: car.year,
    engineName: engineOpt?.name ?? 'Standard',
    transmissionName: transmissionOpt?.name ?? 'Standard',
  }
}
