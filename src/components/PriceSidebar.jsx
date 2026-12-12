import { buildSelectedItemsList, computeConfiguredPrice } from '../utils/optionCompatibility.js'

export default function PriceSidebar({ car, selectedOptions }) {
  if (!car) return null

  const total = computeConfiguredPrice(car, selectedOptions)
  const items = buildSelectedItemsList(car, selectedOptions)

  return (
    <aside className="w-full lg:w-72 shrink-0 border-t lg:border-t-0 lg:border-l border-steel/20 px-6 py-4 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
      <details open><summary className="cursor-pointer text-sm uppercase tracking-wide mb-4">Your build price</summary>

      <div className="flex justify-between text-sm py-2 border-b border-steel/10">
        <span>Base price</span>
        <span className="font-mono">${car.basePrice.toLocaleString()}</span>
      </div>

      {items.map((item) => (
        <div
          key={item.category}
          className="flex justify-between gap-3 text-sm py-2 border-b border-steel/10"
        >
          <span className="text-steel capitalize">{item.name}</span>
          <span className="font-mono shrink-0">
            {item.priceAdd === 0
              ? '—'
              : item.priceAdd > 0
                ? `+$${item.priceAdd.toLocaleString()}`
                : `−$${Math.abs(item.priceAdd).toLocaleString()}`}
          </span>
        </div>
      ))}

      <div className="flex justify-between text-base font-semibold pt-4">
        <span>Total</span>
        <span className="font-mono text-accent">${total.toLocaleString()}</span>
      </div>
      </details>
    </aside>
  )
}
