import { createContext, useContext } from 'react'

/**
 * `false` while a page is still behind its loading screen (home page).
 * Animations, paw trails and progress bars wait until it becomes `true`,
 * like `window.patiyuvaReady()` in the original pages.
 */
export const PageReadyContext = createContext<boolean>(true)

export function usePageReady(): boolean {
  return useContext(PageReadyContext)
}
