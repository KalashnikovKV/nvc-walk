// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { reloadPage } from '@/utils'

describe('reloadPage', () => {
  it('asks the browser to load the page again', () => {
    const location = { reload: vi.fn() }

    reloadPage(location)

    expect(location.reload).toHaveBeenCalledTimes(1)
  })

  it('reloads the window it runs in unless told otherwise', () => {
    const reload = vi.fn()
    vi.stubGlobal('window', { location: { reload } })

    reloadPage()

    expect(reload).toHaveBeenCalledTimes(1)
    vi.unstubAllGlobals()
  })
})
