import { vi } from 'vitest'

export const NotifyError = vi.fn()
export const NotifySuccess = vi.fn()

export function useOverlayNavigation () {
  return {
    getOverlayRoute: route => ({ ...route, query: { ...route.query, overlay: true } }),
    getNormalizedRoute: route => route
  }
}
