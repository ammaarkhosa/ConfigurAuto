import { getSelectionConflicts } from '../utils/optionCompatibility.js'

const CATEGORY_LABELS = {
  paint: 'Paint',
  engine: 'Engine',
  transmission: 'Transmission',
  wheels: 'Wheels',
  interior: 'Interior',
}

function priceLabel(priceAdd) {
  if (priceAdd === 0) {
    return 'Included'
  }

  if (priceAdd > 0) {
    return `+$${priceAdd.toLocaleString()}`
  }

  return `−$${Math.abs(priceAdd).toLocaleString()}`
}

export default function OptionPanel({
  car,
  selectedOptions,
  selectOption,
}) {
  const selections = selectedOptions ?? {}

  if (!car) {
    return null
  }

  return (
    <div className="flex flex-col gap-6 px-6 py-4 border-t border-steel/20">
      {Object.keys(CATEGORY_LABELS).map((category) => {
        const options = car.options?.[category] ?? []

        if (options.length === 0) {
          return null
        }

        return (
          <div key={category}>
            <span className="text-xs text-steel font-mono uppercase tracking-wide">
              {CATEGORY_LABELS[category]}
            </span>

            <div className="flex flex-wrap gap-2 mt-2">
              {options.map((option) => {
                const isSelected =
                  selections[category] === option.id

                /*
                 * The active option remains selectable even if another
                 * later selection makes the overall configuration invalid.
                 *
                 * This prevents the user from getting trapped in a state
                 * where every option appears disabled.
                 */
                const availability =
                  getSelectionConflicts(car, {...selections, [category]: option.id})[0] ?? {blocked:false}

                const compatible =
                  isSelected ||
                  !availability.blocked

                const label =
                  priceLabel(option.priceAdd)

                const incompatibilityMessage =
                  availability.conflictingOptionName
                    ? `Not available with ${availability.conflictingOptionName}`
                    : availability.reason ??
                      'Not available with your current selection'

                if (category === 'paint') {
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() =>
                        compatible &&
                        selectOption(
                          category,
                          option.id,
                        )
                      }
                      aria-pressed={isSelected}
                      disabled={!compatible}
                      aria-label={`${option.name}, ${label}`}
                      title={
                        compatible
                          ? option.name
                          : `${option.name} — ${incompatibilityMessage}`
                      }
                      className={`h-8 w-8 rounded-full border-2 transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
                        isSelected
                          ? 'border-accent'
                          : 'border-steel/40'
                      }`}
                      style={{
                        backgroundColor: option.hex,
                      }}
                    />
                  )
                }

                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() =>
                      compatible &&
                      selectOption(
                        category,
                        option.id,
                      )
                    }
                    aria-pressed={isSelected}
                      disabled={!compatible}
                    aria-label={`${option.name}, ${label}`}
                    title={
                      compatible
                        ? option.name
                        : incompatibilityMessage
                    }
                    className={`rounded-lg border px-3 py-2 text-left transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'border-accent bg-accent/10'
                        : 'border-steel/30 bg-surface hover:border-steel/60'
                    }`}
                  >
                    <p className="text-sm">
                      {option.name}
                    </p>

                    <p className="font-mono text-xs text-steel">
                      {label}
                    </p>
                    {!compatible && <small>{incompatibilityMessage}</small>}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}