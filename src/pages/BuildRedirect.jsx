import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { fetchSavedBuild } from '../api/carsApi'
import { isApiEnabled } from '../api/config'
import { normalizeConfiguredBuild } from '../utils/configuredBuild'

export default function BuildRedirect() {
  const { buildId } = useParams()
  const navigate = useNavigate()
  const [error, setError] = useState(/** @type {string | null} */ (null))

  useEffect(() => {
    if (!buildId) {
      navigate('/', { replace: true })
      return
    }

    if (!isApiEnabled()) {
      setError('Saved builds require VITE_API_BASE_URL to be configured.')
      return
    }

    fetchSavedBuild(buildId)
      .then((response) => {
        const build = normalizeConfiguredBuild(response)
        if (!build?.buildId) {
          throw new Error('Saved build is invalid.')
        }

        navigate(`/car/${build.carId}?saved=${build.buildId}`, {
          replace: true,
          state: { configuredBuild: build },
        })
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Build not found.')
      })
  }, [buildId, navigate])

  if (error) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-xl font-bold text-offwhite">Build unavailable</h1>
        <p className="mt-3 text-sm text-steel">{error}</p>
        <Link
          to="/"
          className="accent-ring mt-8 inline-block rounded border border-steel/40 px-5 py-2.5 text-sm"
        >
          Back to Garage
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <div
        className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-steel border-t-[var(--color-accent)]"
        role="status"
        aria-label="Loading saved build"
      />
      <p className="mt-4 text-sm text-steel">Loading saved build…</p>
    </div>
  )
}
