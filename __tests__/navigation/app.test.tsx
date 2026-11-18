import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

/** The modules are loaded anew for every case, so the service is faked on the fresh copy. */
async function signedIn() {
  const { api } = await import('@/data')
  vi.spyOn(api.session, 'get').mockResolvedValue({ kind: 'device', can_upload: true })
  vi.spyOn(api.jobs, 'list').mockResolvedValue([])
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.resetModules()
  document.body.replaceChildren()
})

describe('App', () => {
  it('opens My maps for a signed-in browser', async () => {
    await signedIn()
    const { App } = await import('@/App')

    render(<App />)

    expect(await screen.findByRole('heading', { name: 'My maps' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/maps')
  })
})

describe('main', () => {
  it('mounts the app into #root', async () => {
    await signedIn()
    const root = document.body.appendChild(document.createElement('div'))
    root.id = 'root'

    await import('@/main')

    expect(await screen.findByRole('heading', { name: 'My maps' })).toBeInTheDocument()
  })

  it('says what is wrong when index.html has no #root', async () => {
    await expect(import('@/main')).rejects.toThrow('index.html is missing #root')
  })
})
