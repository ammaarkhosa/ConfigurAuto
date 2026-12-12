/** @param {{ rating: number, className?: string }} props */
export default function StarRating({ rating, className = '' }) {
  const rounded = Math.round(rating * 2) / 2
  const stars = []

  for (let i = 1; i <= 5; i += 1) {
    if (rounded >= i) {
      stars.push('full')
    } else if (rounded >= i - 0.5) {
      stars.push('half')
    } else {
      stars.push('empty')
    }
  }

  return (
    <div className={`flex items-center gap-0.5 ${className}`} aria-label={`${rounded} out of 5 stars`}>
      {stars.map((kind, index) => (
        <span key={index} className="relative inline-block h-4 w-4">
          <svg viewBox="0 0 20 20" className="h-4 w-4 text-steel/30" aria-hidden="true">
            <path
              fill="currentColor"
              d="M10 1.5l2.47 5.01 5.53.8-4 3.9.94 5.5L10 14.77l-4.94 2.94.94-5.5-4-3.9 5.53-.8L10 1.5z"
            />
          </svg>
          {kind !== 'empty' && (
            <svg
              viewBox="0 0 20 20"
              className="absolute inset-0 h-4 w-4 accent-text"
              aria-hidden="true"
              style={kind === 'half' ? { clipPath: 'inset(0 50% 0 0)' } : undefined}
            >
              <path
                fill="currentColor"
                d="M10 1.5l2.47 5.01 5.53.8-4 3.9.94 5.5L10 14.77l-4.94 2.94.94-5.5-4-3.9 5.53-.8L10 1.5z"
              />
            </svg>
          )}
        </span>
      ))}
    </div>
  )
}
