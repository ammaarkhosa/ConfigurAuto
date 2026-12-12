import { API_BASE_URL, isApiEnabled } from './config'

/** @typedef {import('../data/carTypes.js').Car} Car */
/** @typedef {import('../data/carTypes.js').CarReview} CarReview */
/** @typedef {import('../data/carTypes.js').SavedBuild} SavedBuild */

/**
 * @param {string} path
 * @param {RequestInit} [options]
 */
export async function apiFetch(
  path,
  options = {},
) {
  const response = await fetch(
    `${API_BASE_URL}${path}`,
    {
      signal: AbortSignal.timeout(15000),
      ...options,
      headers: {
        'Content-Type':
          'application/json',
        ...(options.headers ?? {}),
      },
    },
  )

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const detail = body?.detail
    throw new Error(typeof detail === 'string' ? detail : detail?.message || `Request failed (${response.status}).`)
  }

  if (
    response.status === 204
  ) {
    return null
  }

  return response.json()
}

/**
 * Require the backend API.
 */
function requireApi() {
  if (!isApiEnabled()) {
    throw new Error(
      'The API backend is not configured.',
    )
  }
}

/**
 * Fetch the complete catalog.
 *
 * resolveMedia=true tells the backend to resolve
 * missing/stale vehicle media while preserving
 * cached media whenever it is still fresh.
 *
 * @returns {Promise<Car[]>}
 */
export async function fetchAllCars() {
  requireApi()

  return apiFetch(
    '/cars',
  )
}

/**
 * Fetch one vehicle.
 *
 * resolveMedia=true keeps direct vehicle navigation
 * consistent with catalog loading. The backend performs
 * the actual cache/freshness decision, so the frontend
 * does not duplicate media-resolution logic.
 *
 * @param {string} carId
 * @returns {Promise<Car | null>}
 */
export async function fetchCarById(
  carId,
) {
  requireApi()

  return apiFetch(
    `/cars/${encodeURIComponent(
      carId,
    )}`,
  )
}

/**
 * Force a fresh internet image search for one vehicle.
 *
 * @param {string} carId
 * @returns {Promise<Car>}
 */
export async function refreshCarMedia(
  carId,
) {
  requireApi()

  return apiFetch(
    `/cars/${encodeURIComponent(
      carId,
    )}/media/refresh`,
    {
      method: 'POST',
    },
  )
}

/**
 * @param {string} carId
 * @param {{
 *   author: string,
 *   rating: number,
 *   summary: string
 * }} review
 * @returns {Promise<CarReview>}
 */
export async function submitReview(
  carId,
  review,
) {
  if (!isApiEnabled()) {
    throw new Error(
      'Review submission requires the API backend.',
    )
  }

  return apiFetch(
    '/reviews',
    {
      method: 'POST',
      body: JSON.stringify({
        carId,
        author: review.author,
        rating: review.rating,
        summary: review.summary,
      }),
    },
  )
}

/**
 * Save the current configuration as a new
 * canonical saved build.
 *
 * @param {string} carId
 * @param {Record<string, string | null>} selectedOptions
 * @returns {Promise<{
 *   id: string,
 *   shareUrl: string
 * }>}
 */
export async function saveBuild(
  carId,
  selectedOptions,
) {
  if (!isApiEnabled()) {
    throw new Error(
      'Saving builds requires the backend API.',
    )
  }

  return apiFetch(
    '/builds',
    {
      method: 'POST',
      body: JSON.stringify({
        carId,
        selectedOptions,
      }),
    },
  )
}

/**
 * Fetch every saved build for the Virtual Garage.
 *
 * The backend returns the canonical saved-build
 * representation:
 *
 * {
 *   id,
 *   carId,
 *   selectedOptions
 * }
 *
 * @param {{
 *   carId?: string | null,
 *   limit?: number
 * }} [options]
 * @returns {Promise<SavedBuild[]>}
 */
export async function fetchSavedBuilds(
  options = {},
) {
  if (!isApiEnabled()) {
    throw new Error(
      'Saved builds require the backend API.',
    )
  }

  const params =
    new URLSearchParams()

  if (
    options.carId
  ) {
    params.set(
      'carId',
      options.carId,
    )
  }

  if (
    Number.isFinite(
      options.limit,
    )
  ) {
    const limit = Math.max(
      1,
      Math.min(
        100,
        Math.trunc(
          options.limit,
        ),
      ),
    )

    params.set(
      'limit',
      String(limit),
    )
  }

  const query =
    params.toString()

  return apiFetch(
    query
      ? `/builds?${query}`
      : '/builds',
  )
}

/**
 * Fetch one saved build by its canonical ID.
 *
 * @param {string} buildId
 * @returns {Promise<SavedBuild>}
 */
export async function fetchSavedBuild(
  buildId,
) {
  if (!isApiEnabled()) {
    throw new Error(
      'Saved builds require the backend API.',
    )
  }

  return apiFetch(
    `/builds/${encodeURIComponent(
      buildId,
    )}`,
  )
}