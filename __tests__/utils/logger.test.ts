// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { logger } from '@/utils'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('logger', () => {
  it('writes an error to the console with what was being done', () => {
    const write = vi.spyOn(console, 'error').mockImplementation(() => {})
    const error = new Error('boom')

    logger.error('The walk did not load', error)

    expect(write).toHaveBeenCalledWith('[NVC Maps] The walk did not load', error)
  })
})
