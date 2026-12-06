export type Screen = 'discover' | 'requests' | 'post' | 'exchanges' | 'profile' | 'transaction-history' | 'detail' | 'booking' | 'booking-success' | 'exchange-detail' | 'request-detail' | 'how-it-works' | 'swap-path' | 'guidelines'
export type Status = 'awaiting_acceptance' | 'confirmed' | 'in_progress' | 'awaiting_completion_confirmation' | 'completed' | 'cancelled'
export type ExchangeKind = 'receive' | 'provide'

export interface Listing {
  id: string; owner: string; initials: string; title: string; category: string; description: string
  minutes: number; units: number; distance: string; availability: string; rating: string; reviews: number
  online?: boolean
}
export interface Exchange {
  id: string; sourceId: string; kind: ExchangeKind; title: string; person: string; initials: string; units: number; minutes: number
  status: Status; time: string; location: string; note: string; createdAt: number; alexConfirmed: boolean; otherConfirmed: boolean
}
export interface Transaction { id: string; label: string; detail: string; delta: number; date: string }
export interface UserListing extends Listing { availability: string; online: boolean }
export interface CommunityRequest { id: string; owner: string; initials: string; title: string; description: string; minutes: number; units: number; time: string; location: string; category: string }
export interface UserProfile { name: string; community: string; joined: string; offers: string[]; wants: string[] }
export interface AppState {
  version: 1; profile: UserProfile; totalUnits: number; exchanges: Exchange[]; transactions: Transaction[]
  listings: UserListing[]; requests: CommunityRequest[]; activeTab: 'upcoming' | 'needs-confirmation' | 'completed'; reported: string[]
  blocked: string[]; reviews: { exchangeId: string; text: string; createdAt: number }[]
}

export const STORAGE_KEY = 'skillswap-local-v1'
export const STARTING_UNITS = 2
export const LISTINGS: Listing[] = [
  { id: 'jordan-bike', owner: 'Jordan Lee', initials: 'JL', title: 'Quick bike tune-up', category: 'Repairs', description: 'Basic tire checks and bike adjustments. Parts are not included.', minutes: 30, units: 1, distance: '0.3 mi', availability: 'Today', rating: '4.9', reviews: 18 },
  { id: 'sofia-spanish', owner: 'Sofia Rivera', initials: 'SR', title: 'Conversational Spanish', category: 'Language', description: 'Relaxed conversation practice for beginners.', minutes: 60, units: 2, distance: '0.6 mi', availability: 'Wednesday', rating: '5.0', reviews: 12 },
  { id: 'noah-excel', owner: 'Noah Williams', initials: 'NW', title: 'Excel tutoring', category: 'Tutoring', description: 'Step-by-step help with formulas, tables, and class spreadsheets.', minutes: 30, units: 1, distance: '0.7 mi', availability: 'Tomorrow', rating: '4.9', reviews: 14 },
  { id: 'priya-resume', owner: 'Priya Shah', initials: 'PS', title: 'Résumé feedback', category: 'Tutoring', description: 'Clear, practical feedback for your next application.', minutes: 30, units: 1, distance: '0.4 mi', availability: 'Tomorrow', rating: '4.9', reviews: 9 },
  { id: 'marcus-laptop', owner: 'Marcus Chen', initials: 'MC', title: 'Laptop troubleshooting', category: 'Tech', description: 'Help with updates, slow laptops, and setup.', minutes: 60, units: 2, distance: '0.8 mi', availability: 'Thursday', rating: '4.8', reviews: 21 },
  { id: 'emma-guitar', owner: 'Emma Brooks', initials: 'EB', title: 'Beginner guitar', category: 'Creative', description: 'Learn a few chords and play your first song.', minutes: 30, units: 1, distance: '0.5 mi', availability: 'Friday', rating: '5.0', reviews: 7 },
  { id: 'noah-stats', owner: 'Noah Williams', initials: 'NW', title: 'Intro statistics help', category: 'Tutoring', description: 'Friendly help with core concepts and homework.', minutes: 60, units: 2, distance: '0.7 mi', availability: 'Tomorrow', rating: '4.9', reviews: 14 },
  { id: 'isabella-watercolor', owner: 'Isabella Turner', initials: 'IT', title: 'Watercolor painting', category: 'Creative', description: 'Try simple watercolor techniques and paint a small campus scene.', minutes: 60, units: 2, distance: '0.5 mi', availability: 'Friday', rating: '5.0', reviews: 6 },
]
export const CATEGORIES = ['All', 'Tech', 'Tutoring', 'Repairs', 'Creative', 'Language']
export const COMMUNITY_REQUESTS: CommunityRequest[] = [
  { id: 'maya-excel', owner: 'Maya Patel', initials: 'MP', title: 'Excel formulas', description: 'I’m making a class budget spreadsheet and need help with SUM and basic formulas.', minutes: 30, units: 1, time: 'Tomorrow afternoon', location: 'Online or campus library', category: 'Tutoring' },
  { id: 'nina-slides', owner: 'Nina Davis', initials: 'ND', title: 'Presentation feedback', description: 'I would appreciate a second pair of eyes on a short class presentation.', minutes: 30, units: 1, time: 'Thursday afternoon', location: 'Campus library', category: 'Creative' },
  { id: 'owen-guitar', owner: 'Owen Kim', initials: 'OK', title: 'Beginner guitar chords', description: 'Help me learn a few beginner chords before my first lesson.', minutes: 30, units: 1, time: 'Friday evening', location: 'Online', category: 'Creative' },
  { id: 'lena-photos', owner: 'Lena Brooks', initials: 'LB', title: 'Organize phone photos', description: 'Show me a simple way to sort and back up my photos.', minutes: 60, units: 2, time: 'Saturday morning', location: 'Student Union', category: 'Tech' },
]

const at = (days: number, hour: number, minute = 0, reference = new Date()) => {
  const date = new Date(reference)
  date.setDate(date.getDate() + days)
  date.setHours(hour, minute, 0, 0)
  return date.toISOString()
}
export const createId = (kind: string) => `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`

const seedExchanges = (): Exchange[] => [
  { id: 'seed-noah-confirmed', sourceId: 'seed-noah-confirmed', kind: 'receive', title: 'Excel tutoring', person: 'Noah Williams', initials: 'NW', units: 1, minutes: 30, status: 'confirmed', time: at(1, 15, 30), location: 'Online', note: 'We’ll work through a class spreadsheet together.', createdAt: Date.now() - 86_400_000, alexConfirmed: false, otherConfirmed: false },
  { id: 'seed-emma-finish', sourceId: 'seed-emma-finish', kind: 'provide', title: 'Presentation feedback', person: 'Emma Brooks', initials: 'EB', units: 1, minutes: 30, status: 'awaiting_completion_confirmation', time: at(-1, 17), location: 'Student Union main entrance', note: 'We reviewed the slide order and timing.', createdAt: Date.now() - 172_800_000, alexConfirmed: false, otherConfirmed: true },
  { id: 'seed-sofia-progress', sourceId: 'seed-sofia-progress', kind: 'provide', title: 'Conversational Spanish', person: 'Sofia Rivera', initials: 'SR', units: 2, minutes: 60, status: 'in_progress', time: at(0, 16), location: 'Campus café seating', note: 'Practice introductions and everyday phrases.', createdAt: Date.now() - 216_000_000, alexConfirmed: false, otherConfirmed: false },
  { id: 'seed-noah-offer', sourceId: 'seed-noah-offer', kind: 'provide', title: 'Intro statistics help', person: 'Noah Williams', initials: 'NW', units: 2, minutes: 60, status: 'awaiting_acceptance', time: at(3, 14), location: 'Online', note: 'I can review the practice problems with you.', createdAt: Date.now() - 259_200_000, alexConfirmed: false, otherConfirmed: false },
  { id: 'seed-laptop-complete', sourceId: 'seed-laptop-complete', kind: 'receive', title: 'Laptop troubleshooting', person: 'Marcus Chen', initials: 'MC', units: 2, minutes: 60, status: 'completed', time: at(-4, 13), location: 'Campus Library', note: '', createdAt: Date.now() - 345_600_000, alexConfirmed: true, otherConfirmed: true },
]

export const initialState = (): AppState => ({
  version: 1,
  profile: { name: 'Alex Morgan', community: 'Campus & Nearby', joined: 'Nov 2026', offers: ['Excel basics', 'Presentation feedback', 'Beginner guitar'], wants: ['Bike repair', 'Conversational Spanish'] },
  totalUnits: STARTING_UNITS,
  exchanges: seedExchanges(),
  transactions: [
    { id: 'tx-laptop-start', label: 'Laptop help from Marcus Chen', detail: '60 minutes · Laptop troubleshooting', delta: -2, date: 'Nov 2026' },
    { id: 'tx-opening', label: 'Welcome to SkillSwap!', detail: 'Your starting balance · 2.0 credits', delta: 4, date: 'Nov 2026' },
  ],
  listings: [], requests: COMMUNITY_REQUESTS.map((request) => ({ ...request })), activeTab: 'upcoming', reported: [], blocked: [], reviews: [],
})

export const formatCredits = (units: number) => `${(units / 2).toFixed(1)} ${units === 2 ? 'credit' : 'credits'}`
export const availableUnits = (state: AppState) => state.totalUnits - state.exchanges.filter((e) => e.kind === 'receive' && ['awaiting_acceptance', 'confirmed', 'in_progress', 'awaiting_completion_confirmation'].includes(e.status)).reduce((sum, e) => sum + e.units, 0)
export const reservedUnits = (state: AppState) => state.totalUnits - availableUnits(state)
export const statusLabel = (status: Status) => ({ awaiting_acceptance: 'Awaiting acceptance', confirmed: 'Confirmed', in_progress: 'In progress', awaiting_completion_confirmation: 'Awaiting completion confirmation', completed: 'Completed', cancelled: 'Cancelled' })[status]
export const formatExchangeTime = (value: string) => {
  const date = new Date(value)
  if (Number.isNaN(date.valueOf())) return value
  return date.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

const validStatus = (status: unknown): status is Status => ['awaiting_acceptance', 'confirmed', 'in_progress', 'awaiting_completion_confirmation', 'completed', 'cancelled'].includes(String(status))
const validExchange = (entry: unknown): entry is Exchange => {
  if (!entry || typeof entry !== 'object') return false
  const e = entry as Partial<Exchange>
  return typeof e.id === 'string' && typeof e.sourceId === 'string' && typeof e.title === 'string' && typeof e.person === 'string' && typeof e.initials === 'string' && typeof e.location === 'string' && typeof e.time === 'string' && typeof e.note === 'string' && Number.isInteger(e.units) && (e.units ?? 0) > 0 && Number.isInteger(e.minutes) && (e.minutes ?? 0) > 0 && validStatus(e.status) && (e.kind === 'provide' || e.kind === 'receive') && typeof e.createdAt === 'number' && typeof e.alexConfirmed === 'boolean' && typeof e.otherConfirmed === 'boolean'
}
const isStringArray = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === 'string')
const validRequest = (entry: unknown): entry is CommunityRequest => {
  if (!entry || typeof entry !== 'object') return false
  const r = entry as Partial<CommunityRequest>
  return ['id', 'owner', 'initials', 'title', 'description', 'time', 'location', 'category'].every((key) => typeof r[key as keyof CommunityRequest] === 'string') && Number.isInteger(r.minutes) && Number.isInteger(r.units) && (r.units ?? 0) > 0
}
const validateListing = (entry: unknown): entry is UserListing => {
  if (!entry || typeof entry !== 'object') return false
  const item = entry as Partial<UserListing>
  return ['id', 'owner', 'initials', 'title', 'category', 'description', 'distance', 'availability', 'rating'].every((key) => typeof item[key as keyof UserListing] === 'string') && Number.isInteger(item.minutes) && Number.isInteger(item.units) && Number.isInteger(item.reviews) && typeof item.online === 'boolean'
}

export function loadState(raw: string | null): AppState {
  if (!raw) return initialState()
  try {
    const parsed = JSON.parse(raw) as Partial<AppState>
    const savedTab = (parsed as { activeTab?: string }).activeTab
    if (parsed.version !== 1 || !parsed.profile || typeof parsed.profile.name !== 'string' || typeof parsed.profile.community !== 'string' || typeof parsed.profile.joined !== 'string' || !isStringArray(parsed.profile.offers) || !isStringArray(parsed.profile.wants) || !Array.isArray(parsed.exchanges) || !parsed.exchanges.every(validExchange) || !Array.isArray(parsed.transactions) || !parsed.transactions.every((tx) => tx && typeof tx.id === 'string' && typeof tx.label === 'string' && typeof tx.detail === 'string' && Number.isInteger(tx.delta) && typeof tx.date === 'string') || !Array.isArray(parsed.listings) || !parsed.listings.every(validateListing) || !Array.isArray(parsed.requests) || !parsed.requests.every(validRequest) || !Array.isArray(parsed.reported) || !isStringArray(parsed.reported) || !Array.isArray(parsed.blocked) || !isStringArray(parsed.blocked) || !Array.isArray(parsed.reviews) || !parsed.reviews.every((review) => review && typeof review.exchangeId === 'string' && typeof review.text === 'string' && typeof review.createdAt === 'number') || !Number.isInteger(parsed.totalUnits) || (parsed.totalUnits ?? -1) < 0 || !['ongoing', 'upcoming', 'needs-confirmation', 'completed'].includes(String(savedTab))) return initialState()
    const state = { ...initialState(), ...parsed, activeTab: savedTab === 'ongoing' ? 'upcoming' : savedTab as AppState['activeTab'] } as AppState
    if (state.exchanges.some((e) => !e.id || !e.sourceId) || availableUnits(state) < 0) return initialState()
    const removedSeedIds = new Set(['seed-maya-confirmed', 'seed-excel-complete'])
    const hasLegacyExcelTransaction = state.transactions.some((transaction) => transaction.id === 'tx-excel-start')
    const shouldNormalizeWelcome = state.transactions.some((transaction) => transaction.id === 'tx-opening' && transaction.label !== 'Welcome to SkillSwap!')
    if (state.exchanges.some((exchange) => removedSeedIds.has(exchange.id)) || hasLegacyExcelTransaction || shouldNormalizeWelcome) {
      const transactions = state.transactions.filter((transaction) => transaction.id !== 'tx-excel-start').map((transaction) => {
        if (transaction.id !== 'tx-opening') return transaction
        const delta = transaction.delta + (hasLegacyExcelTransaction ? 1 : 0)
        return { ...transaction, label: 'Welcome to SkillSwap!', detail: `Your starting balance · ${(delta / 2).toFixed(1)} credits`, delta }
      })
      return { ...state, exchanges: state.exchanges.filter((exchange) => !removedSeedIds.has(exchange.id)), transactions }
    }
    return state
  } catch { return initialState() }
}

export function createExchange(state: AppState, listing: Listing, time: string, location: string, note: string, id = createId('exchange')): AppState {
  if (state.exchanges.some((exchange) => exchange.id === id)) return state
  if (!time || Number.isNaN(new Date(time).valueOf()) || !location.trim()) throw new Error('Choose an available time and public meeting place.')
  if (availableUnits(state) < listing.units) throw new Error('You do not have enough available credits for this booking.')
  const exchange: Exchange = { id, sourceId: listing.id, kind: 'receive', title: listing.title, person: listing.owner, initials: listing.initials, units: listing.units, minutes: listing.minutes, status: 'awaiting_acceptance', time, location: location.trim(), note: note.trim(), createdAt: Date.now(), alexConfirmed: false, otherConfirmed: false }
  return { ...state, exchanges: [exchange, ...state.exchanges] }
}

export type ExchangeAction = 'start' | 'session-complete' | 'confirm-completion' | 'cancel'
export function transitionExchange(state: AppState, id: string, action: ExchangeAction): AppState {
  const found = state.exchanges.find((e) => e.id === id)
  if (!found) return state
  let status = found.status
  if (action === 'cancel' && found.status === 'awaiting_acceptance') status = 'cancelled'
  if (action === 'start' && found.status === 'confirmed') status = 'in_progress'
  if (action === 'session-complete' && found.status === 'in_progress') status = 'awaiting_completion_confirmation'
  if (action === 'confirm-completion' && found.status === 'awaiting_completion_confirmation' && found.otherConfirmed && !found.alexConfirmed) status = 'completed'
  if (status === found.status) return state
  const exchanges = state.exchanges.map((e) => e.id === id ? { ...e, status, ...(action === 'confirm-completion' ? { alexConfirmed: true } : {}) } : e)
  let totalUnits = state.totalUnits
  let transactions = state.transactions
  if (status === 'completed') {
    const delta = found.kind === 'receive' ? -found.units : found.units
    totalUnits += delta
    transactions = [{ id: `tx-${found.id}`, label: found.kind === 'receive' ? `Help from ${found.person}` : `Help for ${found.person}`, detail: `${found.minutes} minutes · ${found.title}`, delta, date: 'Just now' }, ...transactions]
  }
  return { ...state, exchanges, totalUnits, transactions }
}

export function offerToHelp(state: AppState, request: CommunityRequest, note: string, location: string, id = createId('offer')): AppState {
  if (state.exchanges.some((e) => e.sourceId === request.id && e.kind === 'provide' && !['cancelled', 'completed'].includes(e.status))) throw new Error('You already have an active offer for this request.')
  const offer: Exchange = { id, sourceId: request.id, kind: 'provide', title: request.title, person: request.owner, initials: request.initials, units: request.units, minutes: request.minutes, status: 'awaiting_acceptance', time: request.time, location: location.trim(), note: note.trim(), createdAt: Date.now(), alexConfirmed: false, otherConfirmed: false }
  return { ...state, exchanges: [offer, ...state.exchanges] }
}

export function publishListing(state: AppState, listing: UserListing): AppState {
  if (!listing.title.trim() || !listing.description.trim() || !listing.availability.trim() || !listing.distance.trim()) throw new Error('Fill in the title, description, availability, and service area.')
  if (![30, 60, 90].includes(listing.minutes) || listing.units !== listing.minutes / 30) throw new Error('Choose a valid session length.')
  return { ...state, listings: [listing, ...state.listings] }
}
export function saveReview(state: AppState, exchangeId: string, text: string): AppState {
  if (!text.trim() || state.reviews.some((review) => review.exchangeId === exchangeId)) return state
  return { ...state, reviews: [...state.reviews, { exchangeId, text: text.trim(), createdAt: Date.now() }] }
}
export function resetState(): AppState { return initialState() }
