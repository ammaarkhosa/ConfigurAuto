import { cars } from '../data/cars'
import StarRating from './StarRating'

/** @typedef {import('../data/carTypes.js').CarReview} CarReview */

/**
 * Curated owner reviews rendered from static catalog data.
 * If third-party review integration is added later, it must summarize and link out
 * rather than reproduce review text verbatim, for copyright reasons.
 *
 * @param {{ reviews: CarReview[] }} props
 */
export default function ReviewList({ reviews, carId }) {
  if (!reviews?.length) {
    return (
      <ul className="space-y-3 text-sm text-steel">
        <li className="rounded border border-dotted border-steel/40 p-3">No owner reviews yet.</li>
      </ul>
    )
  }

  return (
    <ul className="space-y-3">
      {reviews.map((review, index) => (
        <li
          key={`${review.author}-${index}`}
          className="rounded border border-steel/30 bg-[#1a1b22] p-4 text-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-offwhite">{review.author}</span>
            <small>{cars.find(car => car.id === carId)?.reviews.some(r => r.author === review.author && r.summary === review.summary) ? 'Catalogue sample' : 'Community review'}</small>
            <StarRating rating={review.rating} />
          </div>
          <p className="mt-2 text-steel">{review.summary}</p>
        </li>
      ))}
    </ul>
  )
}
