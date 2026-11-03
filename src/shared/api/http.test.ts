// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { toApiError } from './http'

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })

describe('toApiError', () => {
  it('reads a plain detail', async () => {
    const error = await toApiError(json(404, { detail: 'Задание не найдено.' }))
    expect([error.status, error.message]).toEqual([404, 'Задание не найдено.'])
  })

  it('reads the message of a rejected bundle', async () => {
    const error = await toApiError(
      json(400, { detail: { message: 'Не хватает: позы.', missing: ['позы'] } }),
    )
    expect(error.message).toBe('Не хватает: позы.')
  })

  it('falls back when the body is not JSON', async () => {
    const error = await toApiError(new Response('<html>', { status: 502 }))
    expect(error.message).toBe('Сервис не ответил. Попробуйте ещё раз.')
  })
})
