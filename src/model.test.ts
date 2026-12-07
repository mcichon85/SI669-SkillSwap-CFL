import { describe, expect, it } from 'vitest'
import {
  availableUnits, createExchange, exchangeSortTime, formatExchangeTime, initialState, loadState, offerToHelp, publishListing,
  resetState, reservedUnits, saveIssueReport, saveReview, transitionExchange,
} from './model'

const bike = { id: 'jordan-bike', owner: 'Jordan Lee', initials: 'JL', title: 'Quick bike tune-up', category: 'Repairs', description: 'Basic tire checks and adjustments.', minutes: 30, units: 1, distance: '0.3 mi', availability: 'Today', rating: '4.9', reviews: 18 }
const booking = (state = initialState(), id = 'booking-test') => createExchange(state, bike, '2027-01-12T16:00:00.000Z', 'Campus Library bike racks', 'Flat tire', id)

describe('SkillSwap community state', () => {
  it('seeds a coherent one-credit wallet with ongoing and completed exchanges', () => {
    const state = initialState()
    expect(state.totalUnits).toBe(2)
    expect(reservedUnits(state)).toBe(1)
    expect(availableUnits(state)).toBe(1)
    expect(state.exchanges.filter((item) => item.status === 'completed')).toHaveLength(1)
    expect(state.exchanges.filter((item) => !['completed', 'cancelled'].includes(item.status))).toHaveLength(4)
    expect(state.exchanges.some((item) => item.person === 'Maya Patel')).toBe(false)
    expect(state.transactions.some((item) => item.label.includes('Maya Patel'))).toBe(false)
    expect(state.transactions.find((item) => item.id === 'tx-opening')?.label).toBe('Welcome to SkillSwap!')
    expect(state.transactions.reduce((sum, item) => sum + item.delta, 0)).toBe(state.totalUnits)
    expect(state.transactions.map((item) => item.delta)).toEqual([-2, 4])
  })

  it('stores a booking with its selected details and awaiting acceptance status', () => {
    const state = booking()
    const created = state.exchanges[0]
    expect(created).toMatchObject({ id: 'booking-test', sourceId: 'jordan-bike', title: 'Quick bike tune-up', person: 'Jordan Lee', time: '2027-01-12T16:00:00.000Z', location: 'Campus Library bike racks', note: 'Flat tire', status: 'awaiting_acceptance' })
    expect(state.totalUnits).toBe(2)
    expect(reservedUnits(state)).toBe(2)
    expect(availableUnits(state)).toBe(0)
  })

  it('keeps repeat submissions with the same exchange id idempotent', () => {
    const first = booking()
    const second = createExchange(first, bike, '2027-01-12T16:00:00.000Z', 'Campus Library bike racks', 'Flat tire', 'booking-test')
    expect(second).toBe(first)
    expect(second.exchanges.filter((item) => item.id === 'booking-test')).toHaveLength(1)
  })

  it('orders ISO bookings before later relative afternoon requests', () => {
    const state = initialState()
    const tomorrowAtEleven = new Date()
    tomorrowAtEleven.setDate(tomorrowAtEleven.getDate() + 1)
    tomorrowAtEleven.setHours(11, 0, 0, 0)
    const bikeBooking = createExchange(state, { ...bike, id: 'jordan-bike', owner: 'Jordan Lee' }, tomorrowAtEleven.toISOString(), 'Campus Library bike racks', '', 'bike-soon')
    const mayaOffer = offerToHelp(state, state.requests[0], '', 'Online', 'maya-afternoon')
    expect(exchangeSortTime(bikeBooking.exchanges[0])).toBeLessThan(exchangeSortTime(mayaOffer.exchanges[0]))
  })

  it('formats relative exchange times as concrete dates', () => {
    const createdAt = new Date(2026, 11, 6, 10, 0, 0, 0).getTime()
    const expectedDate = new Date(2026, 11, 7, 15, 0, 0, 0)
    const formatted = formatExchangeTime('Tomorrow afternoon', createdAt)
    expect(formatted).toBe(expectedDate.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))
    expect(formatted).not.toMatch(/today|tomorrow|yesterday/i)
  })

  it('rejects a booking that costs more than the available wallet', () => {
    expect(() => createExchange(initialState(), { ...bike, units: 3, minutes: 90 }, '2027-01-12T16:00:00.000Z', 'Library', '', 'too-expensive')).toThrow(/not have enough available credits/)
  })

  it('cancels a pending request once and releases its reservation', () => {
    const created = booking()
    const cancelled = transitionExchange(created, 'booking-test', 'cancel')
    expect(availableUnits(cancelled)).toBe(1)
    expect(reservedUnits(cancelled)).toBe(1)
    expect(cancelled.totalUnits).toBe(2)
    expect(transitionExchange(cancelled, 'booking-test', 'cancel')).toBe(cancelled)
  })

  it('does not change credits for a provider offer and rejects duplicate active offers', () => {
    const state = initialState()
    const request = state.requests[0]
    const offered = offerToHelp(state, request, 'I can help with SUM.', 'Online', 'offer-one')
    expect(offered.exchanges[0].status).toBe('awaiting_acceptance')
    expect(offered.totalUnits).toBe(state.totalUnits)
    expect(reservedUnits(offered)).toBe(1)
    expect(() => offerToHelp(offered, request, 'Another offer', 'Online', 'offer-two')).toThrow(/already have an active offer/)
  })

  it('lets a Maya demo offer progress from acceptance directly to two completion confirmations', () => {
    const state = initialState()
    const offer = offerToHelp(state, state.requests[0], 'I can help with SUM.', 'Online', 'maya-demo')
    const accepted = transitionExchange(offer, 'maya-demo', 'pretend-maya-accept')
    expect(accepted.exchanges[0].status).toBe('confirmed')
    expect(transitionExchange(accepted, 'maya-demo', 'start')).toBe(accepted)
    const mayaConfirmed = transitionExchange(accepted, 'maya-demo', 'pretend-maya-confirm')
    expect(mayaConfirmed.exchanges[0]).toMatchObject({ status: 'awaiting_completion_confirmation', otherConfirmed: true, alexConfirmed: false })
    const completed = transitionExchange(mayaConfirmed, 'maya-demo', 'confirm-completion')
    expect(completed.exchanges[0]).toMatchObject({ status: 'completed', otherConfirmed: true, alexConfirmed: true })
    expect(completed.totalUnits).toBe(state.totalUnits + 1)
    expect(completed.transactions[0]).toMatchObject({ label: 'Help for Maya Patel', delta: 1 })
    expect(transitionExchange(completed, 'maya-demo', 'confirm-completion')).toBe(completed)
  })

  it('keeps the Maya-only acceptance action scoped to Maya offers', () => {
    const state = initialState()
    const offer = offerToHelp(state, state.requests[1], 'I can help with slides.', 'Campus library', 'not-maya-demo')
    expect(transitionExchange(offer, 'not-maya-demo', 'pretend-maya-accept')).toBe(offer)
  })

  it('lets Jordan accept a bike booking and either participant confirm completion first', () => {
    const booked = booking(initialState(), 'jordan-demo')
    const accepted = transitionExchange(booked, 'jordan-demo', 'pretend-jordan-accept')
    expect(accepted.exchanges[0].status).toBe('confirmed')
    const alexConfirms = transitionExchange(accepted, 'jordan-demo', 'confirm-completion')
    expect(alexConfirms.exchanges[0]).toMatchObject({ status: 'awaiting_completion_confirmation', alexConfirmed: true, otherConfirmed: false })
    const completed = transitionExchange(alexConfirms, 'jordan-demo', 'pretend-jordan-confirm')
    expect(completed.exchanges[0]).toMatchObject({ status: 'completed', alexConfirmed: true, otherConfirmed: true })
    expect(completed.totalUnits).toBe(1)
    expect(completed.transactions[0]).toMatchObject({ label: 'Help from Jordan Lee', delta: -1 })
  })

  it('saves a star rating and the reason submitted with an exchange report', () => {
    const state = initialState()
    const rated = saveReview(state, 'seed-laptop-complete', '', 4)
    expect(rated.reviews[0]).toMatchObject({ exchangeId: 'seed-laptop-complete', text: '', rating: 4 })
    const reported = saveIssueReport(rated, 'seed-laptop-complete', 'The member did not arrive.')
    expect(reported.issueReports[0]).toMatchObject({ exchangeId: 'seed-laptop-complete', reason: 'The member did not arrive.' })
    expect(reported.reported).toContain('exchange:seed-laptop-complete')
    expect(saveIssueReport(reported, 'seed-laptop-complete', 'Another reason')).toBe(reported)
  })

  it('requires a confirmed exchange before Alex can start the session', () => {
    const state = initialState()
    expect(transitionExchange(state, 'seed-noah-offer', 'start')).toBe(state)
    expect(transitionExchange(state, 'seed-noah-confirmed', 'start').exchanges.find((item) => item.id === 'seed-noah-confirmed')?.status).toBe('in_progress')
  })

  it('waits for the other confirmation and transfers credits only once', () => {
    const state = initialState()
    const completing = state.exchanges.find((item) => item.id === 'seed-emma-finish')!
    const completed = transitionExchange(state, completing.id, 'confirm-completion')
    expect(completed.exchanges.find((item) => item.id === completing.id)?.status).toBe('completed')
    expect(completed.totalUnits).toBe(3)
    expect(completed.transactions[0].delta).toBe(1)
    expect(transitionExchange(completed, completing.id, 'confirm-completion')).toBe(completed)
  })

  it('persists new listings through serialization and does not replace saved data with seeds', () => {
    const state = initialState()
    const listing = { ...bike, id: 'new-skill', owner: 'Alex Morgan', title: 'Spreadsheet basics', category: 'Tech', minutes: 60, units: 2, online: true }
    const changed = publishListing(state, listing)
    const restored = loadState(JSON.stringify(changed))
    expect(restored.listings[0]).toMatchObject({ id: 'new-skill', title: 'Spreadsheet basics', online: true })
    expect(restored.exchanges).toHaveLength(changed.exchanges.length)
  })

  it('migrates the previous Ongoing tab preference without discarding saved exchanges', () => {
    const legacyState = { ...initialState(), activeTab: 'ongoing' }
    const restored = loadState(JSON.stringify(legacyState))
    expect(restored.activeTab).toBe('incomplete')
    expect(restored.exchanges).toHaveLength(legacyState.exchanges.length)
  })

  it('removes the old Maya seed exchanges and keeps the wallet ledger balanced', () => {
    const current = initialState()
    const oldSeed = {
      ...current,
      exchanges: [
        ...current.exchanges,
        { ...current.exchanges[0], id: 'seed-maya-confirmed', sourceId: 'seed-maya-confirmed', person: 'Maya Patel' },
        { ...current.exchanges.find((item) => item.status === 'completed')!, id: 'seed-excel-complete', sourceId: 'seed-excel-complete', person: 'Maya Patel' },
      ],
      transactions: [
        ...current.transactions.map((transaction) => transaction.id === 'tx-opening' ? { ...transaction, label: 'Beginning time-credit allocation', detail: 'Fictional opening balance · 1.5 credits', delta: 3 } : transaction),
        { id: 'tx-excel-start', label: 'Excel help for Maya Patel', detail: '30 minutes · Excel basics', delta: 1, date: 'Nov 2026' },
      ],
    }
    const restored = loadState(JSON.stringify(oldSeed))
    expect(restored.exchanges.some((item) => item.person === 'Maya Patel')).toBe(false)
    expect(restored.transactions.some((item) => item.label.includes('Maya Patel'))).toBe(false)
    expect(restored.transactions.reduce((sum, item) => sum + item.delta, 0)).toBe(restored.totalUnits)
  })

  it('recovers from missing, malformed, and structurally invalid stored data', () => {
    const seed = initialState()
    expect(loadState(null).totalUnits).toBe(2)
    expect(loadState('{broken json').transactions).toEqual(seed.transactions)
    expect(loadState(JSON.stringify({ version: 99 })).exchanges).toHaveLength(seed.exchanges.length)
    const malformed = { ...seed, requests: [{ id: 'missing-fields' }] }
    expect(loadState(JSON.stringify(malformed)).requests).toHaveLength(seed.requests.length)
  })

  it('reset restores the seeded wallet, profile, and history', () => {
    expect(resetState().totalUnits).toBe(2)
    expect(resetState().profile.name).toBe('Alex Morgan')
    expect(resetState().exchanges.filter((item) => item.status === 'completed')).toHaveLength(1)
  })
})
