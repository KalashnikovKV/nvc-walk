// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { toApiError } from './http'

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })

describe('toApiError', () => {
  it('reads a plain detail', async () => {
    const error = await toApiError(json(404, { detail: 'This map was not found.' }))
    expect([error.status, error.message]).toEqual([404, 'This map was not found.'])
  })

  it('reads the message of a rejected bundle', async () => {
    const error = await toApiError(
      json(400, {
        detail: { message: 'The capture is missing: camera poses.', missing: ['camera poses'] },
      }),
    )
    expect(error.message).toBe('The capture is missing: camera poses.')
  })

  it('falls back when the body is not JSON', async () => {
    const error = await toApiError(new Response('<html>', { status: 502 }))
    expect(error.message).toBe('NVC Maps did not answer. Try again in a moment.')
  })
})
