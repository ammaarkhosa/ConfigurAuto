export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

export function isApiEnabled() {
  return Boolean(API_BASE_URL)
}

export function getFrontendOrigin() {
  if (typeof window !== 'undefined') return window.location.origin
  return import.meta.env.VITE_FRONTEND_URL ?? ''
}
