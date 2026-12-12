import { useState } from 'react'
import { submitReview } from '../api/carsApi'
import { isApiEnabled } from '../api/config'

/** @param {{ carId: string, onSubmitted: () => Promise<void> | void }} props */
export default function ReviewForm({ carId, onSubmitted }) {
  const [author, setAuthor] = useState('')
  const [rating, setRating] = useState(4)
  const [summary, setSummary] = useState('')
  const [status, setStatus] = useState('idle')
  const [message, setMessage] = useState('')

  if (!isApiEnabled()) {
    return (
      <p className="rounded border border-dotted border-steel/40 p-3 text-xs text-steel">
        Connect <code className="text-offwhite">VITE_API_BASE_URL</code> to submit owner reviews to
        the database.
      </p>
    )
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setStatus('submitting')
    setMessage('')

    try {
      await submitReview(carId, {
        author: author.trim(),
        rating: Math.round(rating * 2) / 2,
        summary: summary.trim(),
      })
      setAuthor('')
      setRating(4)
      setSummary('')
      setStatus('success')
      setMessage('Review submitted.')
      await onSubmitted()
    } catch (err) {
      setStatus('error')
      setMessage(err instanceof Error ? err.message : 'Could not submit review.')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded border border-steel/30 bg-[#1a1b22] p-4">
      <p className="text-xs font-semibold uppercase tracking-widest text-steel">Submit a review</p>

      <label className="block text-sm">
        <span className="text-steel">Display name</span>
        <input
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          maxLength={60}
          required
          className="accent-ring mt-1 w-full rounded border border-steel/40 bg-graphite px-3 py-2 text-offwhite"
        />
      </label>

      <label className="block text-sm">
        <span className="text-steel">Rating · {rating.toFixed(1)}</span>
        <input
          type="range"
          min="1"
          max="5"
          step="0.5"
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
          className="mt-2 w-full accent-[var(--color-accent)]"
        />
      </label>

      <label className="block text-sm">
        <span className="text-steel">Summary</span>
        <textarea
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          minLength={10}
          maxLength={500}
          required
          rows={3}
          className="accent-ring mt-1 w-full rounded border border-steel/40 bg-graphite px-3 py-2 text-offwhite"
        />
      </label>

      <button
        type="submit"
        disabled={status === 'submitting'}
        className="accent-ring w-full rounded border border-steel/40 py-2.5 text-sm font-medium transition-colors hover:border-[var(--color-accent)] disabled:opacity-50"
      >
        {status === 'submitting' ? 'Submitting…' : 'Post review'}
      </button>

      {message && (
        <p className={`text-xs ${status === 'error' ? 'text-red-400' : 'text-steel'}`} role="status">
          {message}
        </p>
      )}
    </form>
  )
}
