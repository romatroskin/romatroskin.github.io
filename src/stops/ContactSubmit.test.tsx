import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FilmProvider } from '@/film/FilmProvider'
import { ContactStop } from './ContactStop'

// Uses the real Formspree client; only the network is replaced.
const fetchMock = vi.fn()
beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  history.replaceState(null, '', '/')
  render(<FilmProvider><ContactStop /></FilmProvider>)
})
afterEach(() => vi.unstubAllGlobals())

async function fillAndSend() {
  await userEvent.type(screen.getByLabelText(/name/i), 'Ada')
  await userEvent.type(screen.getByLabelText(/email/i), 'ada@example.com')
  await userEvent.type(screen.getByLabelText(/message/i), 'We need an online shop.')
  await userEvent.click(screen.getByRole('button', { name: 'Send message' }))
}

describe('sending the form', () => {
  it.each([
    ['the connection drops', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['the service refuses', () => Promise.resolve(new Response(JSON.stringify({ errors: [{ code: 'INACTIVE', message: 'Form not active' }] }), { status: 403 }))],
  ])('keeps the message and offers another try when %s', async (_, reply) => {
    fetchMock.mockImplementation(reply)
    await fillAndSend()
    expect(await screen.findByRole('alert')).toHaveTextContent('Your message was not sent')
    expect(screen.getByLabelText(/message/i)).toHaveValue('We need an online shop.')
    expect(screen.getByRole('button', { name: 'Send message' })).toBeEnabled()
  })

  it('confirms when the message is delivered', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ next: '/thanks' }), { status: 200 }))
    await fillAndSend()
    expect(await screen.findByRole('status')).toHaveTextContent('Thank you')
  })

  it('stays put while someone is typing', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo')
    await userEvent.type(screen.getByLabelText(/name/i), 'Ada')
    expect(scrollTo).not.toHaveBeenCalled()
    expect(location.hash).toBe('')
  })
})
