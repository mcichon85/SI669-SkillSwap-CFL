import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const { asyncStorage } = vi.hoisted(() => ({
  asyncStorage: {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
  },
}))

vi.mock('@react-native-async-storage/async-storage', () => ({ default: asyncStorage }))
vi.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null }))
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }))
vi.mock('react-native-safe-area-context', async () => {
  const ReactModule = await import('react')
  const Native = await import('./test-native')
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => ReactModule.createElement(ReactModule.Fragment, null, children),
    SafeAreaView: ({ children, ...props }: { children: React.ReactNode; [key: string]: unknown }) => ReactModule.createElement(Native.View, props, children),
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  }
})

import App from '../App'

beforeEach(() => {
  asyncStorage.getItem.mockResolvedValue(null)
  asyncStorage.setItem.mockResolvedValue(undefined)
  asyncStorage.removeItem.mockResolvedValue(undefined)
})
afterEach(() => cleanup())

async function openApp() {
  render(<App />)
  await screen.findByText(/Hi Alex\. What could your neighbors help you do/)
}

function pressText(value: string | RegExp) {
  fireEvent.click(screen.getByText(value))
}

describe('SkillSwap screens and classroom interactions', () => {
  it('searches and filters Discover, then opens a listing detail', async () => {
    await openApp()
    const search = screen.getByLabelText('Search skills or neighbors')
    fireEvent.change(search, { target: { value: 'Spanish' } })
    expect(screen.getByText('Conversational Spanish')).toBeTruthy()
    expect(screen.queryByText('Quick bike tune-up')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'View all' }))
    expect(screen.getByText('Quick bike tune-up')).toBeTruthy()
    pressText('Tech')
    expect(screen.getByText('Laptop troubleshooting')).toBeTruthy()
    expect(screen.queryByText('Beginner guitar')).toBeNull()
    pressText('All')
    pressText('Tutoring')
    expect(screen.getByText('Excel tutoring')).toBeTruthy()
    expect(screen.getByText('Résumé feedback')).toBeTruthy()
    expect(screen.queryByText('Laptop troubleshooting')).toBeNull()
    pressText('Creative')
    expect(screen.getByText('Watercolor painting')).toBeTruthy()
    expect(screen.getByText('Beginner guitar')).toBeTruthy()
    expect(screen.queryByText('Résumé feedback')).toBeNull()
    pressText('All')
    pressText('Flat tire before class?')
    expect(await screen.findByText('Quick bike tune-up')).toBeTruthy()
    expect(screen.getByText('Neighbor reviews')).toBeTruthy()
    expect(screen.getByText('Campus Library bike racks')).toBeTruthy()
  })

  it('opens each seeded Discover listing card', async () => {
    await openApp()
    const listings = [
      ['Conversational Spanish', 'Sofia Rivera'],
      ['Excel tutoring', 'Noah Williams'],
      ['Résumé feedback', 'Priya Shah'],
      ['Laptop troubleshooting', 'Marcus Chen'],
      ['Beginner guitar', 'Emma Brooks'],
      ['Intro statistics help', 'Noah Williams'],
      ['Watercolor painting', 'Isabella Turner'],
    ]
    for (const [title, owner] of listings) {
      const search = screen.getByLabelText('Search skills or neighbors')
      fireEvent.change(search, { target: { value: title } })
      fireEvent.click(await screen.findByText(title))
      expect(await screen.findByText(`with ${owner}`)).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Go back' }))
    }
  })

  it('opens Discover help pages and lets a member report and hide a listing', async () => {
    await openApp()
    pressText('How it works')
    expect(await screen.findByText('Your time is your currency.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }))
    fireEvent.click(screen.getByRole('button', { name: /Built for neighborly, low-risk help/ }))
    expect(await screen.findByText('Safety & community guidelines')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }))
    pressText('Laptop troubleshooting')
    fireEvent.click(await screen.findByRole('button', { name: 'Report listing' }))
    expect(await screen.findByText('Report saved.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Hide this listing' }))
    expect(await screen.findByText('Listing hidden.')).toBeTruthy()
    expect(screen.queryByText('Laptop troubleshooting')).toBeNull()
  })

  it('books bike help, saves one awaiting-acceptance exchange, and opens it from Upcoming', async () => {
    await openApp()
    pressText('Flat tire before class?')
    fireEvent.click(await screen.findByRole('button', { name: 'Choose a time' }))
    expect(await screen.findByText('Available times')).toBeTruthy()
    pressText('Tomorrow · 11:00 AM')
    fireEvent.change(screen.getByLabelText('Optional booking note'), { target: { value: 'Flat tire before class' } })
    fireEvent.click(screen.getByRole('button', { name: /Request exchange · 0\.5 credits/ }))
    expect(await screen.findByText('Awaiting acceptance')).toBeTruthy()
    expect(screen.getByText('0.5 credits is reserved. Your total stays the same until the exchange is completed.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'View exchange' }))
    expect(await screen.findByText('Upcoming')).toBeTruthy()
    const newBooking = await screen.findByRole('button', { name: /Quick bike tune-up.*Awaiting acceptance/ })
    expect(newBooking).toBeTruthy()
    fireEvent.click(newBooking)
    expect(await screen.findByText('Your request is waiting for the other member to respond.')).toBeTruthy()
    expect(screen.getByText('Flat tire before class')).toBeTruthy()
    await waitFor(() => expect(asyncStorage.setItem).toHaveBeenCalled())
  })

  it('confirms cancellation and returns a booking reservation exactly once', async () => {
    await openApp()
    pressText('Flat tire before class?')
    fireEvent.click(await screen.findByRole('button', { name: 'Choose a time' }))
    fireEvent.click(screen.getByRole('button', { name: /Request exchange/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'View exchange' }))
    fireEvent.click(await screen.findByRole('button', { name: /Quick bike tune-up.*Awaiting acceptance/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel request' }))
    expect(await screen.findByText('Cancel this request?')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Keep request' }))
    expect(screen.queryByText('Cancel this request?')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel request' }))
    const cancelButtons = screen.getAllByRole('button', { name: 'Cancel request' })
    fireEvent.click(cancelButtons[cancelButtons.length - 1])
    expect(await screen.findByText('Request cancelled. Reserved credits are available again.')).toBeTruthy()
    pressText('Profile')
    expect(await screen.findByText('Available credits')).toBeTruthy()
    expect(screen.getByText('Available credits').parentElement?.textContent).toContain('0.5')
    expect(screen.getByText('Reserved credits').parentElement?.textContent).toContain('0.5')
  })

  it('submits an offer from Requests without reserving or earning credits', async () => {
    await openApp()
    pressText('Requests')
    pressText('Maya Patel needs help with Excel formulas')
    fireEvent.change(screen.getByLabelText('Optional response to community request'), { target: { value: 'I can help with SUM.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send offer to help' }))
    expect(await screen.findByText('Awaiting acceptance')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }))
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }))
    pressText('Profile')
    expect(await screen.findByText('Total credits')).toBeTruthy()
    expect(screen.getByText('Available credits').parentElement?.textContent).toContain('0.5')
    expect(screen.getByText('Reserved credits').parentElement?.textContent).toContain('0.5')
  })

  it('opens another request, changes the meeting preference, and prevents a duplicate active offer', async () => {
    await openApp()
    pressText('Requests')
    pressText('Beginner guitar chords')
    expect(await screen.findByText('Owen Kim needs help with Beginner guitar chords')).toBeTruthy()
    fireEvent.click(screen.getByRole('radio'))
    expect(screen.getByText('Meet at campus library')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Send offer to help' }))
    expect(await screen.findByText('Awaiting acceptance')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }))
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }))
    pressText('Beginner guitar chords')
    expect(await screen.findByText('Your offer is in Upcoming Exchanges. Credits are earned after the exchange is completed.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Send offer to help' })).toBeNull()
  })

  it('validates the blank skill form before publishing', async () => {
    await openApp()
    pressText('Post')
    const title = await screen.findByLabelText('Skill title')
    fireEvent.change(title, { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'Publish your skill' }))
    expect(await screen.findByText('Fill in the title, description, availability, and service area.')).toBeTruthy()
    expect(asyncStorage.setItem).not.toHaveBeenCalled()
  })

  it('publishes a skill from the complete form and makes it discoverable', async () => {
    await openApp()
    pressText('Post')
    fireEvent.change(await screen.findByLabelText('Skill title'), { target: { value: 'Math study session' } })
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Review algebra practice.' } })
    fireEvent.change(screen.getByLabelText('Availability'), { target: { value: 'Saturday mornings' } })
    fireEvent.change(screen.getByLabelText('Approximate service area'), { target: { value: 'Campus library' } })
    pressText('60 min')
    fireEvent.click(screen.getByRole('button', { name: 'Tutoring' }))
    pressText('Creative')
    pressText('Online')
    fireEvent.click(screen.getByRole('button', { name: 'Publish your skill' }))
    expect(await screen.findByText('Listing created.')).toBeTruthy()
    expect(await screen.findByText('Math study session')).toBeTruthy()
    pressText('Math study session')
    expect(await screen.findByText('with Alex Morgan')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }))
    pressText('Profile')
    expect(await screen.findByText('My listings')).toBeTruthy()
    expect(screen.getByText('Math study session')).toBeTruthy()
  })

  it('shows all three Figma exchange sections and supports Alex’s lifecycle actions', async () => {
    await openApp()
    pressText('Exchanges')
    expect(await screen.findByText('Upcoming')).toBeTruthy()
    expect(screen.getByText('Awaiting acceptance')).toBeTruthy()
    expect(screen.getByText('In progress')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Needs confirmation' }))
    expect(screen.getByText('Presentation feedback')).toBeTruthy()
    expect(screen.queryByText('Excel formulas')).toBeNull()
    expect(screen.queryByText('Awaiting completion confirmation')).toBeNull()
    pressText('Completed')
    expect(screen.getByText('Laptop troubleshooting')).toBeTruthy()
    expect(screen.queryByText('Excel basics')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Upcoming' }))
    expect(screen.getByText('Excel tutoring')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Needs confirmation' }))
    pressText('Presentation feedback')
    expect(await screen.findByText('Awaiting completion confirmation')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Confirm completion' }))
    expect(await screen.findByText('Exchange completed and the wallet was updated.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }))
    pressText('Profile')
    fireEvent.click(await screen.findByRole('button', { name: 'View all transaction history' }))
    expect(await screen.findByText('Transaction history')).toBeTruthy()
    expect(screen.getByText('Help for Emma Brooks')).toBeTruthy()
    expect(screen.getByText('Welcome to SkillSwap!')).toBeTruthy()
  })

  it('starts a confirmed exchange and saves a review and issue report for completed history', async () => {
    await openApp()
    pressText('Exchanges')
    pressText('Excel tutoring')
    fireEvent.click(await screen.findByRole('button', { name: 'Start session' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Mark session complete' }))
    expect(await screen.findByText('Completion saved. The other member must confirm before credits move.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Confirm completion' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }))
    fireEvent.click(screen.getByRole('button', { name: 'Needs confirmation' }))
    expect(screen.getByText('Excel tutoring')).toBeTruthy()
    expect(screen.queryByText('Awaiting completion confirmation')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Completed' }))
    pressText('Laptop troubleshooting')
    fireEvent.click(await screen.findByRole('button', { name: 'Report an issue' }))
    await waitFor(() => expect(screen.getAllByText('Issue report saved.').length).toBeGreaterThan(0))
    fireEvent.change(screen.getByLabelText('Review message'), { target: { value: 'Clear and helpful.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save review' }))
    await waitFor(() => expect(screen.getAllByText('Review saved.').length).toBeGreaterThan(0))
  })

  it('opens wallet, time-credit explanation, Swap Path, safety help, and resets through settings', async () => {
    await openApp()
    pressText('Profile')
    expect(await screen.findByText('Total credits')).toBeTruthy()
    expect(screen.getByText('Reserved credits')).toBeTruthy()
    expect(screen.getByText('Available credits')).toBeTruthy()
    expect(screen.getByText('Welcome to SkillSwap!')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'View all transaction history' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'How credits work' }))
    expect(await screen.findByText('Your time is your currency.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'See the Swap Path' }))
    expect(await screen.findByText('A COMMUNITY CYCLE')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }))
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }))
    fireEvent.click(screen.getByRole('button', { name: /Safety & community guidelines/ }))
    expect(await screen.findByText('Safety & community guidelines')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reset local data' }))
    expect(await screen.findByText('This will remove your changes on this device and restore the initial data.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByText('This will remove your changes on this device and restore the initial data.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Reset local data' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reset data' }))
    expect(await screen.findByText(/Hi Alex\. What could your neighbors help you do/)).toBeTruthy()
    await waitFor(() => expect(asyncStorage.removeItem).toHaveBeenCalledTimes(1))
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByText('Initial community records restored.')).toBeNull()
  })
})
