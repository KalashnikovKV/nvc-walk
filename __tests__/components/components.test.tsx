import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryRouter, MemoryRouter, RouterProvider, type RouteObject } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type * as Utils from '@/utils'
import {
  Alert,
  AlertTone,
  AppLayout,
  Breadcrumbs,
  Button,
  ButtonVariant,
  Dialog,
  Loading,
  PageHeader,
  QueryError,
  StatusBadge,
} from '@/components'
import { api, ApiError, queryKeys } from '@/data'
import { reloadPage } from '@/utils'
import { testQueryClient, session } from '../helpers'

vi.mock('@/utils', async (original) => ({
  ...(await original<typeof Utils>()),
  reloadPage: vi.fn(),
}))

afterEach(() => {
  vi.restoreAllMocks()
  vi.mocked(reloadPage).mockClear()
})

describe('Alert', () => {
  it('interrupts a screen reader only for an error', () => {
    render(
      <>
        <Alert tone={AlertTone.Error}>Failed</Alert>
        <Alert tone={AlertTone.Success}>Done</Alert>
        <Alert tone={AlertTone.Info}>Building</Alert>
      </>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Failed')
    expect(screen.getAllByRole('status').map((node) => node.textContent)).toEqual([
      'Done',
      'Building',
    ])
  })
})

describe('Button', () => {
  it('is a plain button unless told otherwise, and keeps extra classes', () => {
    render(
      <>
        <Button>Primary</Button>
        <Button variant={ButtonVariant.Secondary} className="wide" type="submit">
          Secondary
        </Button>
      </>,
    )

    const primary = screen.getByRole('button', { name: 'Primary' })
    expect(primary).toHaveAttribute('type', 'button')
    expect(primary).toHaveClass('primary')
    const secondary = screen.getByRole('button', { name: 'Secondary' })
    expect(secondary).toHaveAttribute('type', 'submit')
    expect(secondary).toHaveClass('secondary', 'wide')
    expect(primary).not.toHaveAttribute('aria-busy')
  })

  it('shows a spinner and takes no second press while busy', () => {
    const onClick = vi.fn()
    const { rerender } = render(
      <Button busy onClick={onClick}>
        Sign out
      </Button>,
    )

    const button = screen.getByRole('button', { name: 'Sign out' })
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toBeDisabled()
    expect(button.querySelector('[aria-hidden="true"]')).toHaveClass('spinner')
    fireEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()

    rerender(<Button onClick={onClick}>Sign out</Button>)
    expect(button).toBeEnabled()
    expect(button.querySelector('[aria-hidden="true"]')).toBeNull()
  })
})

describe('Loading, PageHeader, StatusBadge', () => {
  it('say what is loading, title the page and name the status', () => {
    render(
      <>
        <Loading label="Loading your maps…" />
        <PageHeader title="My maps">Maps of your places.</PageHeader>
        <PageHeader title="Walk check" />
        <StatusBadge status="running" />
      </>,
    )

    expect(screen.getByRole('status')).toHaveTextContent('Loading your maps…')
    expect(screen.getByRole('heading', { name: 'My maps' })).toBeInTheDocument()
    expect(screen.getByText('Maps of your places.')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Walk check' }).parentElement?.children,
    ).toHaveLength(1)
    expect(screen.getByText('Building')).toHaveClass('running')
  })

  it('shows placeholder rows while a list loads, and tells screen readers what loads', () => {
    const { container } = render(<Loading label="Loading your maps…" rows={3} />)

    expect(screen.getByRole('status')).toHaveTextContent('Loading your maps…')
    expect(screen.getByRole('status')).toHaveClass('hidden')
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(3)
  })

  it('names the browser tab after the page', () => {
    const { rerender } = render(<PageHeader title="Map of 14 Nov, 18:03" />)
    expect(document.title).toBe('Map of 14 Nov, 18:03 · NVC Maps')

    rerender(<PageHeader title="Sign in to NVC Maps" />)
    expect(document.title).toBe('Sign in to NVC Maps')

    // A title that is not plain text leaves the tab as it was.
    rerender(
      <PageHeader
        title={
          <>
            My <em>maps</em>
          </>
        }
      />,
    )
    expect(document.title).toBe('Sign in to NVC Maps')
  })
})

describe('Breadcrumbs', () => {
  it('links every crumb with an address and marks the page the user is on', () => {
    render(
      <MemoryRouter>
        <Breadcrumbs
          items={[
            { label: 'My maps', to: '/maps' },
            { label: 'Section' },
            { label: 'Map of 3 Nov', to: '/maps/job_1' },
            { label: 'Walk check' },
          ]}
        />
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: /My maps/ })).toHaveTextContent('‹My maps')
    expect(screen.getByRole('link', { name: 'Map of 3 Nov' })).toHaveAttribute(
      'href',
      '/maps/job_1',
    )
    expect(screen.getByText('Section')).not.toHaveAttribute('aria-current')
    expect(screen.getByText('Walk check')).toHaveAttribute('aria-current', 'page')
  })
})

describe('Dialog', () => {
  it('opens as a modal with its content, and closes with × or Esc', () => {
    const onClose = vi.fn()
    const view = (open: boolean) => (
      <Dialog open={open} title="Add a capture file" onClose={onClose}>
        <p>Content</p>
      </Dialog>
    )
    const { rerender } = render(view(false))
    const dialog = screen.getByRole('dialog', { hidden: true }) as HTMLDialogElement

    expect(dialog.open).toBe(false)
    expect(screen.queryByText('Content')).not.toBeInTheDocument()

    rerender(view(true))
    expect(dialog.open).toBe(true)
    expect(screen.getByRole('dialog', { name: 'Add a capture file' })).toBeInTheDocument()
    expect(screen.getByText('Content')).toBeInTheDocument()
    rerender(view(true))
    expect(dialog.open).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(1)

    // Esc closes the native dialog itself; the component is told through its close event.
    rerender(view(false))
    expect(dialog.open).toBe(false)
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})

describe('QueryError', () => {
  it('shows the words of the service and both ways out', () => {
    const onRetry = vi.fn()
    render(<QueryError error={new ApiError(404, 'This map was not found.')} onRetry={onRetry} />)

    expect(screen.getByRole('alert')).toHaveTextContent('This map was not found.')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Reload page' }))
    expect(reloadPage).toHaveBeenCalled()
  })

  it('stays busy while the repeated request runs, and only then', async () => {
    let settle = () => {}
    const pending = new Promise<void>((resolve) => (settle = resolve))
    const { rerender } = render(
      <QueryError error={new ApiError(503, 'Try later.')} onRetry={() => pending} />,
    )
    const retry = screen.getByRole('button', { name: 'Try again' })

    fireEvent.click(retry)
    expect(retry).toHaveAttribute('aria-busy', 'true')
    await act(async () => settle())
    expect(retry).not.toHaveAttribute('aria-busy')

    // A retry that answers at once, like clearing a failed build, shows no spinner.
    rerender(<QueryError error={new ApiError(503, 'Try later.')} onRetry={() => undefined} />)
    fireEvent.click(retry)
    expect(retry).not.toHaveAttribute('aria-busy')
  })

  it('keeps technical errors to itself and offers no retry without one', () => {
    render(<QueryError error={new TypeError('x is undefined')} />)

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong.')
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
  })
})

describe('AppLayout', () => {
  const renderLayout = async (kind?: 'device' | 'guest', extraRoutes: RouteObject[] = []) => {
    const client = testQueryClient()
    if (kind) client.setQueryData(queryKeys.session, session(kind))
    else vi.spyOn(api.session, 'get').mockRejectedValue(new ApiError(401, 'Not signed in.'))
    const router = createMemoryRouter(
      [
        {
          element: <AppLayout />,
          children: [
            { path: '/maps', element: <p>My maps page</p> },
            { path: '/login', element: <p>Sign-in page</p> },
            ...extraRoutes,
          ],
        },
      ],
      { initialEntries: ['/maps'] },
    )
    render(
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )
    await screen.findByText('My maps page')
    return { client, router }
  }

  it('says that the next page is opening while its code loads', async () => {
    let finish: () => void = () => {}
    const { router } = await renderLayout('device', [
      {
        path: '/slow',
        lazy: () =>
          new Promise((resolve) => {
            finish = () => resolve({ Component: () => <p>Slow page</p> })
          }),
      },
    ])
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    await act(async () => {
      void router.navigate('/slow')
    })
    expect(await screen.findByRole('status')).toHaveTextContent('Opening the page…')
    expect(screen.getByText('My maps page')).toBeInTheDocument()

    await act(async () => finish())
    expect(await screen.findByText('Slow page')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('says who is signed in, how long data is kept, and signs out to the sign-in page', async () => {
    vi.spyOn(api.session, 'end').mockResolvedValue()
    const { client } = await renderLayout('device')

    expect(screen.getByText('Signed in with your phone')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveTextContent('kept for 90 days')
    expect(screen.getByRole('link', { name: 'NVC Maps' })).toHaveAttribute('href', '/maps')

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(await screen.findByText('Sign-in page')).toBeInTheDocument()
    expect(api.session.end).toHaveBeenCalled()
    expect(client.getQueryData(queryKeys.session)).toBeUndefined()
  })

  it('says why signing out failed and stays on the page', async () => {
    vi.spyOn(api.session, 'end').mockRejectedValue(
      new Error('Cannot reach NVC Maps. Check your internet connection.'),
    )
    await renderLayout('device')

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach NVC Maps.')
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
  })

  it('tells a reviewer about the workspace and its 7 days', async () => {
    await renderLayout('guest')

    expect(screen.getByText('Reviewer workspace')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveTextContent('deleted after 7 days')
  })

  it('offers no sign-out to a browser that is not signed in', async () => {
    await renderLayout()

    await waitFor(() => expect(api.session.get).toHaveBeenCalled())
    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument()
  })
})
