import { useMemo, useState } from 'react'
import { useCarsCatalog } from '../context/CarsContext.jsx'
import { useConfigStore } from '../store/configStore'
import { AnimatedNumber } from './AnimatedNumber'

/** @typedef {import('../data/carTypes.js').Car} Car */

/**
 * @param {Car[]} compareCars
 * @param {string} metric
 */
function getBestIndices(compareCars, metric) {
  if (compareCars.length < 2) return new Set()

  const values = compareCars.map((car) => {
    if (metric === 'basePrice') return car.basePrice
    if (metric === 'horsepower') return car.specs.horsepower
    if (metric === 'zeroToSixty') return car.specs.zeroToSixty
    if (metric === 'topSpeed') return parseInt(car.specs.topSpeed, 10)
    return 0
  })

  const best =
    metric === 'basePrice' || metric === 'zeroToSixty'
      ? Math.min(...values)
      : Math.max(...values)

  return new Set(values.map((v, i) => (v === best ? i : -1)).filter((i) => i >= 0))
}

/** @param {{ initialCarIds?: string[] }} props */
export default function ComparePanel({ initialCarIds = [] }) {
  const selectedCarId = useConfigStore((s) => s.selectedCarId)
  const { cars } = useCarsCatalog()

  const defaultIds = useMemo(() => {
    const seed = selectedCarId ?? initialCarIds[0] ?? cars[0]?.id
    if (!seed) return []
    const anchor = cars.find((c) => c.id === seed)
    const ids = [seed, ...(anchor?.compareWith ?? [])]
    return [...new Set(ids)].filter((id) => cars.some((c) => c.id === id)).slice(0, 3)
  }, [cars, selectedCarId, initialCarIds])

  const [compareIds, setCompareIds] = useState(defaultIds)
  const [pickerValue, setPickerValue] = useState('')

  const compareCars = compareIds
    .map((id) => cars.find((c) => c.id === id))
    .filter(Boolean)

  const availableToAdd = cars.filter((c) => !compareIds.includes(c.id))

  const bestHp = getBestIndices(compareCars, 'horsepower')
  const bestZero = getBestIndices(compareCars, 'zeroToSixty')
  const bestTop = getBestIndices(compareCars, 'topSpeed')
  const bestPrice = getBestIndices(compareCars, 'basePrice')

  const addCar = (id) => {
    if (!id || compareIds.length >= 3 || compareIds.includes(id)) return
    setCompareIds((prev) => [...prev, id])
    setPickerValue('')
  }

  const removeCar = (id) => {
    setCompareIds((prev) => prev.filter((item) => item !== id))
  }


  const rows = [
    {
      label: 'Base price',
      render: (car, index) => (
        <span className={bestPrice.has(index) ? 'accent-text font-semibold' : ''}>
          $<AnimatedNumber value={car.basePrice} />
        </span>
      ),
    },
    {
      label: 'Horsepower',
      render: (car, index) => (
        <span className={bestHp.has(index) ? 'accent-text font-semibold' : ''}>
          <AnimatedNumber value={car.specs.horsepower} /> hp
        </span>
      ),
    },
    {
      label: 'Engine',
      render: car => <span>{car.options.engine.find(option=>!option.priceAdd)?.name ?? 'Standard'}</span>,
    },
    {
      label: 'Torque',
      render: (car) => <span>{car.specs.torque}</span>,
    },
    {
      label: '0–60 mph',
      render: (car, index) => (
        <span className={bestZero.has(index) ? 'accent-text font-semibold' : ''}>
          <AnimatedNumber value={car.specs.zeroToSixty} format={(n) => n.toFixed(1)} /> s
        </span>
      ),
    },
    {
      label: 'Top speed',
      render: (car, index) => (
        <span className={bestTop.has(index) ? 'accent-text font-semibold' : ''}>
          {car.specs.topSpeed}
        </span>
      ),
    },
    {
      label: 'Drivetrain',
      render: (car) => <span>{car.specs.drivetrain}</span>,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        {compareIds.map((id) => {
          const car = cars.find((c) => c.id === id)
          if (!car) return null
          return (
            <div
              key={id}
              className="flex items-center gap-2 rounded border border-steel/30 bg-[#1a1b22] px-3 py-2 text-sm"
            >
              <span>
                {car.make} {car.model}
              </span>
              <button
                type="button"
                onClick={() => removeCar(id)}
                className="accent-ring rounded px-1.5 text-steel hover:accent-text"
                aria-label={`Remove ${car.make} ${car.model}`}
              >
                ×
              </button>
            </div>
          )
        })}

        {compareIds.length < 3 && availableToAdd.length > 0 && (
          <label className="flex flex-col gap-1 text-xs text-steel">
            Add vehicle
            <select aria-label="Add vehicle"
              value={pickerValue}
              onChange={(e) => addCar(e.target.value)}
              className="accent-ring rounded border border-steel/40 bg-graphite px-3 py-2 text-sm text-offwhite"
            >
              <option value="">Select…</option>
              {availableToAdd.map((car) => (
                <option key={car.id} value={car.id}>
                  {car.year} {car.make} {car.model}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border border-steel/30">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-steel/30 bg-[#1a1b22]">
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-steel">
                Spec
              </th>
              {compareCars.map((car) => (
                <th key={car.id} className="px-4 py-3 text-left font-medium text-offwhite">
                  <span className="block text-xs text-steel">{car.year}</span>
                  {car.make} {car.model}
                  <span className="mt-0.5 block text-xs font-normal text-steel">{car.bodyStyle}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-dotted border-steel/30">
                <td className="px-4 py-3 text-steel">{row.label}</td>
                {compareCars.map((car, index) => (
                  <td key={car.id} className="px-4 py-3 font-tabular text-offwhite">
                    {row.render(car, index)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
