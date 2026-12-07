import { MaterialCommunityIcons } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  BackHandler, KeyboardAvoidingView, Modal, Platform, Pressable as NativePressable, ScrollView,
  StyleSheet, Text as NativeText, TextInput, useWindowDimensions, View, type PressableStateCallbackType, type ScrollViewInstance,
} from 'react-native'
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  AppState, CATEGORIES, CommunityRequest, Exchange, ExchangeAction, Listing, LISTINGS, Screen, Transaction, UserListing,
  availableUnits, createExchange, createId, exchangeSortTime, formatCredits, formatExchangeTime, initialState, offerToHelp,
  publishListing, reservedUnits, saveIssueReport, saveReview, statusLabel, transitionExchange,
} from './src/model'
import { loadLocalState, resetLocalState, saveLocalState } from './src/storage'

const C = { ink: '#102d38', teal: '#07877d', paper: '#fbfaf6', muted: '#71868c', line: '#dce1dc', cream: '#f4f2ec', mint: '#e6f3f0', amber: '#fff1d9', white: '#ffffff', orange: '#c17724', red: '#ae4c3d' }
const MIN_ACCESSIBLE_FONT_SIZE = 14
type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name']
const responsiveScale = (width: number) => Math.min(1.3, Math.max(1.18, (width / 390) * 1.22))
function Text(props: React.ComponentProps<typeof NativeText>) {
  const { width } = useWindowDimensions()
  const flatStyle = StyleSheet.flatten(props.style)
  const scale = responsiveScale(width)
  const fontSize = Math.max(typeof flatStyle?.fontSize === 'number' ? flatStyle.fontSize * scale : 14 * scale, MIN_ACCESSIBLE_FONT_SIZE)
  const lineHeight = typeof flatStyle?.lineHeight === 'number' ? flatStyle.lineHeight : undefined
  return <NativeText {...props} style={[props.style, { fontSize, ...(lineHeight ? { lineHeight: lineHeight * scale } : {}) }]} />
}
const Icon = ({ name, size = 22, color = C.muted }: { name: IconName; size?: number; color?: string }) => {
  const { width } = useWindowDimensions()
  return <MaterialCommunityIcons name={name} size={size * responsiveScale(width)} color={color} />
}
function Pressable(props: React.ComponentProps<typeof NativePressable>) {
  const { style, disabled, ...rest } = props
  const resolvedStyle = (state: PressableStateCallbackType) => {
    const baseStyle = typeof style === 'function' ? style(state) : style
    const hovered = (state as PressableStateCallbackType & { hovered?: boolean }).hovered
    return [baseStyle, !disabled && hovered && s.interactiveHover, !disabled && state.pressed && s.interactivePressed]
  }
  return <NativePressable {...rest} accessibilityRole={rest.accessibilityRole ?? 'button'} disabled={disabled} style={resolvedStyle} />
}

function Avatar({ initials, size = 46 }: { initials: string; size?: number }) {
  const colors = ['#b9dce5', '#f4b7a1', '#b9ddd5', '#f5d894', '#d9c6e4']
  const color = colors[initials.charCodeAt(0) % colors.length]
  return <View accessibilityRole="image" accessibilityLabel={`${initials} avatar`} style={[s.avatar, { width: size, height: size, borderRadius: size * 0.3, backgroundColor: color }]}><Text style={[s.avatarText, { fontSize: size * 0.28 }]}>{initials}</Text></View>
}
function Action({ label, onPress, kind = 'primary', disabled = false, icon }: { label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'quiet' | 'danger' | 'light'; disabled?: boolean; icon?: IconName }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [s.button, s[`button_${kind}`], disabled && s.disabled, pressed && !disabled && s.pressed]}><Text style={[s.buttonText, kind === 'primary' || kind === 'danger' ? s.whiteText : kind === 'light' ? s.inkText : null]}>{label}</Text>{icon && <Icon name={icon} size={17} color={kind === 'primary' || kind === 'danger' ? C.white : C.ink}/>}</Pressable>
}
function Tag({ label, amber = true, compact = false }: { label: string; amber?: boolean; compact?: boolean }) { return <View style={[s.tag, amber ? s.tagAmber : s.tagMint, compact && s.tagCompact]}><Text style={[s.tagText, !amber && { color: C.teal }, compact && s.tagCompactText]}>{label}</Text></View> }
function Card({ children, style }: { children: React.ReactNode; style?: object }) { return <View style={[s.card, style]}>{children}</View> }
function Eyebrow({ children, style }: { children: React.ReactNode; style?: object }) { return <Text style={[s.eyebrow, style]}>{children}</Text> }
function Heading({ children, size = 27, style }: { children: React.ReactNode; size?: number; style?: object }) { return <Text style={[s.heading, { fontSize: size }, style]}>{children}</Text> }
function Body({ children, style }: { children: React.ReactNode; style?: object }) { return <Text style={[s.body, style]}>{children}</Text> }
function SectionTitle({ children, right }: { children: string; right?: string }) { return <View style={s.sectionTitleRow}><Text style={s.sectionTitle}>{children}</Text>{right ? <Text style={s.mutedSmall}>{right}</Text> : null}</View> }
function InfoBox({ title, text, amber = false, icon = 'shield-check-outline' as IconName }: { title: string; text: string; amber?: boolean; icon?: IconName }) { return <View style={[s.infoBox, amber && s.infoAmber]}><Icon name={icon} color={amber ? C.orange : C.teal}/><View style={s.flex}><Text style={s.infoTitle}>{title}</Text><Text style={s.infoText}>{text}</Text></View></View> }
function CreditPill({ state, onPress }: { state: AppState; onPress: () => void }) { return <Pressable accessibilityRole="button" accessibilityLabel="Open credit wallet" onPress={onPress} style={s.creditPill}><View style={s.creditIcon}><Icon name="clock-time-four-outline" size={15} color={C.teal}/></View><Text style={s.creditAmount}>{(state.totalUnits / 2).toFixed(1)}</Text><Text style={s.mutedSmall}>credits</Text></Pressable> }
function AppHeader({ state, onHelp, onWallet }: { state: AppState; onHelp: () => void; onWallet: () => void }) { return <View style={s.appHeader}><View style={s.brand}><View style={s.logo}><Icon name="swap-horizontal" size={22} color={C.white}/></View><Text style={s.brandText}>SkillSwap</Text></View><Pressable accessibilityRole="button" accessibilityLabel="How it works" onPress={onHelp} style={s.headerHelp}><Icon name="presentation" color="#526d74" size={21}/></Pressable><CreditPill state={state} onPress={onWallet}/></View> }
const isMainScreen = (screen: Screen) => ['discover', 'requests', 'post', 'exchanges', 'profile'].includes(screen)
const isSpecial = (screen: Screen) => !isMainScreen(screen)
export default function App() { return <SafeAreaProvider><AppContent/></SafeAreaProvider> }

function AppContent() {
  const insets = useSafeAreaInsets()
  const [state, setState] = useState<AppState>(initialState)
  const stateRef = useRef<AppState>(initialState())
  const [ready, setReady] = useState(false)
  const [saving, setSaving] = useState(false)
  const [screen, setScreen] = useState<Screen>('discover')
  const [history, setHistory] = useState<Screen[]>([])
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null)
  const [selectedRequest, setSelectedRequest] = useState<CommunityRequest>(initialState().requests[0])
  const [selectedExchangeId, setSelectedExchangeId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [activeTab, setActiveTab] = useState<AppState['activeTab']>('needs-confirmation')
  const [resetDialog, setResetDialog] = useState(false)
  const [cancelDialogId, setCancelDialogId] = useState<string | null>(null)
  const [reportingExchangeId, setReportingExchangeId] = useState<string | null>(null)
  const [reportReason, setReportReason] = useState('')
  const [toast, setToast] = useState('')
  const busyRef = useRef(false)
  const scrollRef = useRef<ScrollViewInstance | null>(null)

  useEffect(() => {
    let live = true
    loadLocalState().then((saved) => { if (live) { stateRef.current = saved; setState(saved) } }).finally(() => { if (live) setReady(true) })
    return () => { live = false }
  }, [])
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 2800); return () => clearTimeout(timer) }, [toast])

  const navigate = (next: Screen) => { setHistory((items) => [...items, screen]); setScreen(next) }
  const back = () => { const previous = history[history.length - 1] ?? 'discover'; setHistory((items) => items.slice(0, -1)); setScreen(previous) }
  const goTab = (next: Screen) => { setScreen(next); setHistory([]) }
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (resetDialog) { setResetDialog(false); return true } if (cancelDialogId) { setCancelDialogId(null); return true } if (isSpecial(screen) || history.length > 0) { back(); return true } return false })
    return () => sub.remove()
  }, [screen, history, resetDialog, cancelDialogId])
  useEffect(() => { scrollRef.current?.scrollTo({ y: 0, animated: false }) }, [screen])

  const persistUpdate = async (fn: (current: AppState) => AppState) => {
    if (busyRef.current) return false
    busyRef.current = true
    setSaving(true)
    try {
      const next = fn(stateRef.current)
      await saveLocalState(next)
      stateRef.current = next
      setState(next)
      return true
    } catch {
      setToast('Could not save that change. Please try again.')
      return false
    } finally { busyRef.current = false; setSaving(false) }
  }
  const selectedExchange = state.exchanges.find((e) => e.id === selectedExchangeId) ?? null
  const filteredListings = useMemo(() => [...state.listings, ...LISTINGS].filter((item) => !state.blocked.includes(item.id) && (category === 'All' || item.category === category) && `${item.title} ${item.owner} ${item.category}`.toLowerCase().includes(query.toLowerCase())), [state.listings, state.blocked, category, query])
  const reset = async () => {
    if (busyRef.current) return
    busyRef.current = true
    setSaving(true)
    try {
      await resetLocalState()
      const fresh = initialState()
      stateRef.current = fresh; setState(fresh)
      setScreen('discover'); setHistory([]); setSelectedListing(null); setSelectedExchangeId(null); setQuery(''); setCategory('All'); setActiveTab('needs-confirmation'); setResetDialog(false)
      setToast('Initial community records restored.')
    } catch { setToast('Could not reset local data. Please try again.') }
    finally { busyRef.current = false; setSaving(false) }
  }
  const openListing = (item: Listing) => { setSelectedListing(item); navigate('detail') }
  const openRequest = (item: CommunityRequest) => { setSelectedRequest(item); navigate('request-detail') }
  const openExchange = (item: Exchange) => { setSelectedExchangeId(item.id); navigate('exchange-detail') }
  const completeBooking = async (time: string, location: string, note: string) => {
    if (!selectedListing) return
    const id = createId('booking')
    if (await persistUpdate((current) => createExchange(current, selectedListing, time, location, note, id))) { setSelectedExchangeId(id); navigate('booking-success') }
  }
  const offerHelp = async (request: CommunityRequest, note: string, location: string) => {
    const id = createId('offer')
    if (await persistUpdate((current) => offerToHelp(current, request, note, location, id))) { setSelectedExchangeId(id); setActiveTab('needs-confirmation'); navigate('exchange-detail') }
  }
  const viewCreatedExchange = () => { if (selectedExchangeId) { setActiveTab('needs-confirmation'); goTab('exchanges') } }
  const confirmCancel = async () => {
    if (!cancelDialogId) return
    if (await persistUpdate((current) => transitionExchange(current, cancelDialogId, 'cancel'))) {
      setCancelDialogId(null)
      setScreen('exchanges')
      setHistory([])
      setActiveTab('incomplete')
      setToast('Request cancelled. Reserved credits are available again.')
    }
  }
  const completeAsAlex = async (id: string, action: ExchangeAction) => {
    if (await persistUpdate((current) => transitionExchange(current, id, action))) {
      if (stateRef.current.exchanges.find((exchange) => exchange.id === id)?.status === 'completed') setToast('Exchange completed and the wallet was updated.')
      if (action === 'session-complete') setToast('Completion saved. The other member must confirm before credits move.')
    }
  }
  const submitReview = async (id: string, text: string, rating: number) => { if (await persistUpdate((current) => saveReview(current, id, text, rating))) setToast('Review saved.') }
  const reportExchange = (id: string) => { setReportingExchangeId(id); setReportReason('') }
  const submitIssueReport = async () => {
    if (!reportingExchangeId || !reportReason.trim()) return
    if (await persistUpdate((current) => saveIssueReport(current, reportingExchangeId, reportReason))) {
      setReportingExchangeId(null)
      setReportReason('')
      setToast('Issue report submitted.')
    }
  }
  const atTabRoot = isMainScreen(screen) && history.length === 0
  const showBackHeader = isSpecial(screen) || history.length > 0
  const active = screen === 'requests' || screen === 'request-detail' ? 'requests' : screen === 'post' ? 'post' : screen === 'exchanges' || screen === 'exchange-detail' ? 'exchanges' : screen === 'profile' ? 'profile' : 'discover'
  const headerTitle = screen === 'request-detail' ? 'Community request' : screen === 'transaction-history' ? 'Transaction history' : screen === 'how-it-works' ? 'How it works' : screen === 'booking' ? 'Choose a time' : screen === 'booking-success' ? 'Request sent' : screen === 'exchange-detail' ? 'Exchange details' : screen === 'detail' ? 'Service details' : screen === 'swap-path' ? 'Swap Path' : screen === 'guidelines' ? 'Safety & Help' : ''
  return <SafeAreaView style={s.safe} edges={['top']}><StatusBar style="dark"/><View style={s.app}>
    {showBackHeader && <View style={s.header}><Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={back} style={s.backButton}><Icon name="chevron-left" color="#5f777d" size={28}/></Pressable><Text style={s.headerTitle}>{headerTitle || screen[0].toUpperCase() + screen.slice(1)}</Text><View style={s.headerSpacer}/></View>}
    {!ready ? <View style={s.loading}><Text style={s.body}>Loading your account…</Text></View> : <>
      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={4}><ScrollView ref={scrollRef} style={s.flex} contentContainerStyle={[s.scroll, { paddingBottom: (atTabRoot ? 98 : 32) + insets.bottom }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {isMainScreen(screen) && <AppHeader state={state} onHelp={() => navigate('how-it-works')} onWallet={() => goTab('profile')}/>}
        {screen === 'discover' && <Discover state={state} listings={filteredListings} query={query} setQuery={setQuery} category={category} setCategory={setCategory} openListing={openListing} request={() => openRequest(state.requests[0])} how={() => navigate('how-it-works')} guidelines={() => navigate('guidelines')} scale={1}/>}
        {screen === 'requests' && <Requests state={state} request={openRequest}/>}
        {screen === 'post' && <PostSkill saving={saving} publish={async (listing) => { if (await persistUpdate((current) => publishListing(current, listing))) { setToast('Listing created.'); goTab('discover') } }} scale={1}/>}
        {screen === 'exchanges' && <Exchanges state={state} activeTab={activeTab} setActiveTab={setActiveTab} open={openExchange}/>}
        {screen === 'profile' && <Profile state={state} how={() => navigate('how-it-works')} swap={() => navigate('swap-path')} guidelines={() => navigate('guidelines')} reset={() => setResetDialog(true)} openListing={openListing} openTransactionHistory={() => navigate('transaction-history')}/>}
        {screen === 'transaction-history' && <TransactionHistory transactions={state.transactions}/>}
        {screen === 'detail' && selectedListing && <ListingDetail listing={selectedListing} state={state} book={() => navigate('booking')} report={async () => { if (await persistUpdate((current) => ({ ...current, reported: [...new Set([...current.reported, selectedListing.id])] }))) setToast('Report saved.') }} block={async () => { if (await persistUpdate((current) => ({ ...current, blocked: [...new Set([...current.blocked, selectedListing.id])] }))) { setToast('Listing hidden.'); back() }}}/>}
        {screen === 'booking' && selectedListing && <BookingForm listing={selectedListing} state={state} saving={saving} submit={completeBooking}/>}
        {screen === 'booking-success' && selectedExchange && <BookingSuccess exchange={selectedExchange} viewExchange={viewCreatedExchange}/>}
        {screen === 'exchange-detail' && selectedExchange && <ExchangeDetail exchange={selectedExchange} saving={saving} transition={(action) => completeAsAlex(selectedExchange.id, action)} cancel={() => setCancelDialogId(selectedExchange.id)} viewExchanges={() => goTab('exchanges')} saveReview={(text, rating) => submitReview(selectedExchange.id, text, rating)} review={state.reviews.find((item) => item.exchangeId === selectedExchange.id)?.text} reviewRating={state.reviews.find((item) => item.exchangeId === selectedExchange.id)?.rating} report={() => reportExchange(selectedExchange.id)} reported={state.reported.includes(`exchange:${selectedExchange.id}`)}/>}
        {screen === 'request-detail' && <RequestDetail request={selectedRequest} state={state} saving={saving} offer={offerHelp}/>}
        {screen === 'how-it-works' && <HowItWorks swap={() => navigate('swap-path')}/>}
        {screen === 'swap-path' && <SwapPath/>}
        {screen === 'guidelines' && <Guidelines/>}
      </ScrollView></KeyboardAvoidingView>
      {atTabRoot && <BottomNav active={active} go={goTab} safeBottom={insets.bottom}/>}
    </>}
    {toast ? <View accessibilityLiveRegion="polite" style={[s.toast, { bottom: 82 + insets.bottom }]}><Icon name="check-circle-outline" color="#80d5c6" size={18}/><Text style={s.toastText}>{toast}</Text><Pressable accessibilityLabel="Dismiss" onPress={() => setToast('')}><Icon name="close" color={C.white} size={18}/></Pressable></View> : null}
  </View>
  <Modal transparent visible={resetDialog} animationType="fade" onRequestClose={() => setResetDialog(false)}><View style={s.modalBackdrop}><View style={s.confirmCard}><View style={s.modalIcon}><Icon name="backup-restore" color={C.teal}/></View><Heading size={21}>Reset local data?</Heading><Body style={s.modalCopy}>This will remove your changes on this device and restore the initial data.</Body><View style={s.modalButtons}><Action label="Cancel" kind="secondary" disabled={saving} onPress={() => setResetDialog(false)}/><Action label={saving ? 'Resetting…' : 'Reset data'} kind="danger" disabled={saving} onPress={reset}/></View></View></View></Modal>
  <Modal transparent visible={!!cancelDialogId} animationType="fade" onRequestClose={() => setCancelDialogId(null)}><View style={s.modalBackdrop}><View style={s.confirmCard}><View style={s.modalIcon}><Icon name="calendar-remove" color={C.teal}/></View><Heading size={21}>Cancel this request?</Heading><Body style={s.modalCopy}>Your reserved credits will be released back to your available balance.</Body><View style={s.modalButtons}><Action label="Keep request" kind="secondary" disabled={saving} onPress={() => setCancelDialogId(null)}/><Action label={saving ? 'Cancelling…' : 'Cancel request'} kind="danger" disabled={saving} onPress={confirmCancel}/></View></View></View></Modal>
  <Modal transparent visible={!!reportingExchangeId} animationType="fade" onRequestClose={() => setReportingExchangeId(null)}><View style={s.modalBackdrop}><View style={s.confirmCard}><View style={s.modalIcon}><Icon name="flag-outline" color={C.teal}/></View><Heading size={21}>Report a community member</Heading><Body style={s.modalCopy}>Tell us why you’re reporting {selectedExchange?.person ?? 'this member'}. Describe what happened; your report will be saved with this exchange on this device.</Body><TextInput accessibilityLabel="Reason for report" placeholder="Enter a reason for this report" value={reportReason} onChangeText={setReportReason} multiline maxLength={500} style={[s.input, s.textArea]}/><View style={s.modalButtons}><Action label="Cancel" kind="secondary" disabled={saving} onPress={() => setReportingExchangeId(null)}/><Action label={saving ? 'Submitting…' : 'Submit report'} disabled={saving || !reportReason.trim()} onPress={() => void submitIssueReport()}/></View></View></View></Modal>
  </SafeAreaView>
}

function Discover({ state, listings, query, setQuery, category, setCategory, openListing, request, how, guidelines, scale }: { state: AppState; listings: Listing[]; query: string; setQuery: (v: string) => void; category: string; setCategory: (v: string) => void; openListing: (l: Listing) => void; request: () => void; how: () => void; guidelines: () => void; scale: number }) {
  const featuredBike = !state.blocked.includes(LISTINGS[0].id)
  return <><View style={s.intro}><Eyebrow>CAMPUS &amp; NEARBY</Eyebrow><Heading size={27 * scale} style={s.discoverHeading}>Hi Alex. What could your neighbors help you do?</Heading><View style={s.introBottom}><Text style={s.mutedSmall}>Give an hour. Get an hour.</Text><Pressable onPress={how} style={s.textLink}><Text style={s.linkText}>How it works</Text><Icon name="chevron-right" size={16} color={C.teal}/></Pressable></View></View>
    {featuredBike && <Pressable accessibilityRole="button" onPress={() => openListing(LISTINGS[0])} style={s.featured}><Eyebrow style={{ color: C.white }}>FEATURED NEAR YOU</Eyebrow><Text style={[s.featuredTitle, { fontSize: 22 * scale }]}>Flat tire before class?</Text><Text style={s.featuredCopy}>Jordan can help fix it today.</Text><Text style={s.featuredMeta}>30 min  ·  0.5 credits  ·  0.3 mi away</Text><View style={s.featureAction}><Text style={s.featureActionText}>Find help</Text><Icon name="arrow-right" size={17} color={C.ink}/></View><View pointerEvents="none" style={s.featureDecor}><View style={s.featureWrench}><Icon name="wrench" size={42} color={C.ink}/></View><View style={[s.featureRing, s.featureRingLeft]}/><View style={[s.featureRing, s.featureRingRight]}/></View></Pressable>}
    <Text style={s.formLabel}>What do you need help with?</Text><View style={s.searchBox}><Icon name="magnify" size={19} color={C.muted}/><TextInput accessibilityLabel="Search skills or neighbors" placeholder="Search skills or neighbors" placeholderTextColor="#91a0a3" value={query} onChangeText={setQuery} style={s.searchInput}/></View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chipRow}>{CATEGORIES.map((item) => <Pill key={item} label={item} selected={category === item} onPress={() => setCategory(item)}/>)}</ScrollView>
    <View style={s.matchCard}><View style={s.matchSpark}><Icon name="creation" size={18} color="#79551b"/></View><View style={s.matchContent}><Eyebrow>YOUR MATCH</Eyebrow><Text style={s.matchTitle}>Your skills are needed</Text><Text style={s.matchCopy}>Maya needs 30 minutes of Excel help. You could earn <Text style={[s.matchCopy, s.bold]}>0.5 credits.</Text></Text><Text style={s.reason}>Because you offer the Excel skills Maya needs.</Text><Pressable accessibilityRole="button" onPress={request} style={s.seeRequest}><Text style={s.seeRequestText}>See request</Text></Pressable></View></View>
    <View style={s.suggestedTitleRow}><View style={s.flex}><Eyebrow>SUGGESTED FOR YOU</Eyebrow><Text style={s.suggestedTitle}>Help that fits your day</Text></View><Pressable onPress={() => { setQuery(''); setCategory('All') }}><Text style={s.linkText}>View all</Text></Pressable></View><Text style={s.mutedNote}>Suggested because you want bike repair and these sessions fit your 1.0-credit balance.</Text>
    {listings.map((item) => <ListingCard key={item.id} listing={item} onPress={() => openListing(item)}/>)}{listings.length === 0 && <Empty title="No matches found" text="Try another skill or category."/>}
    <Pressable onPress={guidelines} style={s.guidelineInline}><Icon name="shield-check-outline"/><Text style={s.flex}>Built for neighborly, low-risk help</Text><Icon name="chevron-right"/></Pressable>
  </>
}

function Pill({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) { return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[s.pill, selected && s.pillSelected]}><Text style={[s.pillText, selected && s.pillTextSelected]}>{label}</Text></Pressable> }
function ListingCard({ listing, onPress }: { listing: Listing; onPress: () => void }) { return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.listingCard, pressed && s.pressed]}><View style={s.listingHead}><Avatar initials={listing.initials}/><View style={s.flex}><Text style={s.listingCardTitle}>{listing.title}</Text><Text style={s.mutedSmall}>{listing.owner}</Text></View><View style={s.rating}><Icon name="star" size={13} color={C.orange}/><Text style={s.ratingText}>{listing.rating}</Text><Text style={s.reviewCount}> ({listing.reviews})</Text></View></View><Text style={s.listingDesc}>{listing.description}</Text><View style={s.listingFacts}><View style={s.inlineFact}><Icon name="clock-outline" size={14}/><Text style={s.fact}>{listing.minutes} min</Text></View><Text style={s.fact}>·</Text><Text style={s.factStrong}>{formatCredits(listing.units)}</Text><Text style={s.fact}>·</Text><View style={s.inlineFact}><Icon name="map-marker-outline" size={14}/><Text style={s.fact}>{listing.distance}</Text></View></View><View style={s.available}><View style={s.inlineFact}><View style={s.availableDot}/><Text style={s.availableText}>Available {listing.availability}</Text></View><Icon name="chevron-right" size={16}/></View></Pressable> }
function Empty({ title, text }: { title: string; text: string }) { return <View style={s.empty}><Icon name="swap-horizontal" size={29}/><Text style={s.emptyTitle}>{title}</Text><Text style={s.mutedSmall}>{text}</Text></View> }
function Requests({ state, request }: { state: AppState; request: (item: CommunityRequest) => void }) {
  const featured = state.requests[0]
  const activeOffer = state.exchanges.some((item) => item.sourceId === featured.id && item.kind === 'provide' && !['cancelled', 'completed'].includes(item.status))
  return <><Eyebrow>EARN TIME CREDITS</Eyebrow><Heading>Your skills can help nearby</Heading><Body style={s.pageSub}>Contribute what you know, then use credits with anyone in the community.</Body>{featured && <Pressable onPress={() => request(featured)} style={s.topMatch}><View style={s.matchHeader}><Avatar initials={featured.initials} size={58}/><View style={s.flex}><Eyebrow>TOP MATCH</Eyebrow><Text style={s.topMatchTitle}>{featured.owner} needs help with {featured.title}</Text><Text style={s.linkText}>Because you offer Excel basics</Text></View></View><Text style={s.quote}>“{featured.description}”</Text><View style={s.facts}><Text style={s.fact}>◷ {featured.minutes} min</Text><Text style={s.factStrong}>Earn {formatCredits(featured.units)}</Text></View><Text style={s.mutedSmall}>Preferred: {featured.time} · {featured.location}</Text><Action label={activeOffer ? 'View offer' : 'Offer to help'} icon="chevron-right" onPress={() => request(featured)}/></Pressable>}<SectionTitle children="More community requests" right={`${Math.max(0, state.requests.length - 1)} nearby`}/>{state.requests.slice(1).map((item) => <RequestRow key={item.id} item={item} onPress={() => request(item)}/>)}<InfoBox title="Everyday help only" text="Keep exchanges low-risk and meet somewhere public."/></>
}
function RequestRow({ item, onPress }: { item: CommunityRequest; onPress: () => void }) { return <Pressable accessibilityRole="button" onPress={onPress} style={s.requestRow}><Avatar initials={item.initials}/><View style={s.flex}><Text style={s.listingTitle}>{item.title}</Text><Text style={s.mutedSmall}>{item.owner} · {item.minutes} min · {formatCredits(item.units)}</Text></View><Icon name="chevron-right"/></Pressable> }

function ListingDetail({ listing, state, book, report, block }: { listing: Listing; state: AppState; book: () => void; report: () => void; block: () => void }) {
  const blocked = state.blocked.includes(listing.id)
  const sufficient = availableUnits(state) >= listing.units
  const availableTimes = getBookingTimeOptions()
  return <><View style={s.detailHero}><Avatar initials={listing.initials} size={68}/><Tag label="Campus community member" amber={false}/><Eyebrow>{listing.category.toUpperCase()} · {listing.distance.toUpperCase()} AWAY</Eyebrow><Heading size={25}>{listing.title}</Heading><Body>with {listing.owner}</Body></View><View style={s.statPanel}><Stat icon="clock-outline" title={listing.minutes + ' minutes'} sub="Session length"/><Stat icon="wallet-outline" title={formatCredits(listing.units)} sub="Time-based rate"/><Stat icon="map-marker-outline" title={listing.distance} sub="Approximate"/></View><Card><Eyebrow>AVAILABLE TIMES</Eyebrow>{availableTimes.map((slot) => <View key={slot.value} style={s.requestRow}><Icon name="clock-outline"/><Text style={s.listingTitle}>{slot.label}</Text></View>)}</Card><InfoBox title={listing.online ? 'Meet online' : 'Suggested public meeting place'} text={listing.online ? 'Meeting details are arranged in the exchange request.' : listing.id === 'jordan-bike' ? 'Campus Library bike racks' : 'Campus Library public seating'} icon={listing.online ? 'message-outline' : 'map-marker-outline'}/><SectionTitle children="About this session"/><Body style={s.pageSub}>{listing.description}</Body><InfoBox title="Good to know" text={listing.id === 'jordan-bike' ? 'Basic adjustments and tire help. Parts are not included.' : 'Agree on the task and session scope before you begin.'} amber icon="information-outline"/><SectionTitle children="What to expect"/><Step done title="Meet in public" sub={listing.online ? 'Use the online meeting preference.' : 'Choose a campus or community location.'}/><Step done={false} title="Agree on the scope" sub={listing.owner + ' begins after you agree on the task.'}/><Step done={false} title="Confirm afterward" sub="Credits transfer only after both members confirm."/><SectionTitle children="Neighbor reviews" right={listing.rating + ' · ' + listing.reviews + ' reviews'}/>{listing.reviews > 0 && <Card><Text style={s.listingTitle}>{listing.id === 'jordan-bike' ? '“Patient and clear.”' : '“Helpful and well prepared.”'}</Text><Text style={s.mutedSmall}>Community feedback from a previous session.</Text></Card>}<Action label={blocked ? 'Listing hidden' : sufficient ? 'Choose a time' : 'Not enough available credits'} icon="arrow-right" disabled={blocked || !sufficient} onPress={book}/>{!sufficient && <Text style={s.errorText}>You have {formatCredits(availableUnits(state))} available; this session needs {formatCredits(listing.units)}.</Text>}<View style={s.rowActions}><Pressable accessibilityRole="button" onPress={report}><Text style={s.subtleAction}>Report listing</Text></Pressable><Pressable accessibilityRole="button" onPress={block}><Text style={s.subtleAction}>{blocked ? 'Hidden' : 'Hide this listing'}</Text></Pressable></View></>
}
function Stat({ icon, title, sub }: { icon: IconName; title: string; sub: string }) { return <View style={s.stat}><Icon name={icon} color={C.teal}/><Text style={s.statTitle}>{title}</Text><Text style={s.mutedSmall}>{sub}</Text></View> }

function getBookingTimeOptions(reference = new Date()) {
  const options: { value: string; label: string }[] = []
  const slots = [{ days: 0, hour: 16, label: 'Today · 4:00 PM' }, { days: 1, hour: 11, label: 'Tomorrow · 11:00 AM' }, { days: 1, hour: 16, label: 'Tomorrow · 4:00 PM' }]
  for (const slot of slots) {
    const date = new Date(reference)
    date.setDate(date.getDate() + slot.days)
    date.setHours(slot.hour, 0, 0, 0)
    if (date > reference) options.push({ value: date.toISOString(), label: slot.label })
  }
  return options
}
function BookingForm({ listing, state, saving, submit }: { listing: Listing; state: AppState; saving: boolean; submit: (time: string, location: string, note: string) => Promise<void> }) {
  const times = getBookingTimeOptions()
  const [time, setTime] = useState(times[0]?.value ?? '')
  const [location, setLocation] = useState(listing.id === 'jordan-bike' ? 'Campus Library bike racks' : listing.online ? 'Online' : 'Campus Library public seating')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const places = listing.online ? ['Online', 'Campus Library study area'] : ['Campus Library bike racks', 'Student Union main entrance', 'Campus café seating']
  return <><Eyebrow>BOOK A SKILL</Eyebrow><Heading>Choose a time</Heading><Body style={s.pageSub}>Arrange a public, low-risk meetup with {listing.owner}.</Body><Card style={s.miniCard}><Avatar initials={listing.initials}/><View style={s.flex}><Text style={s.listingTitle}>{listing.title}</Text><Text style={s.mutedSmall}>{listing.owner} · {listing.minutes} min</Text></View><Text style={s.factStrong}>{formatCredits(listing.units)}</Text></Card><Text style={s.formLabel}>Available times</Text><View style={s.optionWrap}>{times.map((item) => <Pill key={item.value} label={item.label} selected={time === item.value} onPress={() => setTime(item.value)}/>)}</View><Text style={s.formLabel}>Public meeting place</Text><View style={s.optionWrap}>{places.map((item) => <Pill key={item} label={item} selected={location === item} onPress={() => setLocation(item)}/>)}</View><Text style={s.helpText}>Exact home addresses are never shown.</Text><Text style={s.formLabel}>Note · Optional</Text><TextInput accessibilityLabel="Optional booking note" value={note} onChangeText={setNote} placeholder={'Anything ' + listing.owner.split(' ')[0] + ' should know?'} multiline maxLength={180} style={[s.input, s.textArea]}/><InfoBox title="Credits reserved" text={`${formatCredits(listing.units)} will be held for this request and returned if you cancel it.`} icon="wallet-outline"/>{error ? <Text accessibilityRole="alert" style={s.errorText}>{error}</Text> : null}<Action label={saving ? 'Saving request…' : `Request exchange · ${formatCredits(listing.units)}`} icon="arrow-right" disabled={saving || !time || !location || availableUnits(state) < listing.units} onPress={() => { if (!time || !location) { setError('Choose a time and public location.'); return } if (availableUnits(state) < listing.units) { setError('Not enough available credits.'); return } void submit(time, location, note) }}/>{availableUnits(state) < listing.units && <Text style={s.errorText}>You need {formatCredits(listing.units)} available to request this session.</Text>}</>
}

function BookingSuccess({ exchange, viewExchange }: { exchange: Exchange; viewExchange: () => void }) {
  return <View style={s.completionCard}><View style={s.completionIcon}><Icon name="check" size={30} color={C.teal}/></View><Eyebrow>REQUEST SAVED</Eyebrow><Heading size={24}>Your request is on its way</Heading><Tag label={statusLabel(exchange.status)}/><Body style={s.centerCopy}>{exchange.title} with {exchange.person} is awaiting acceptance.</Body><Card><Text style={s.listingTitle}>{formatExchangeTime(exchange.time, exchange.createdAt)}</Text><Text style={s.mutedSmall}>{exchange.location} · {exchange.minutes} minutes · {formatCredits(exchange.units)}</Text></Card><InfoBox title="Credits reserved" text={`${formatCredits(exchange.units)} is reserved. Your total stays the same until the exchange is completed.`} icon="wallet-outline"/><Action label="View exchange" icon="arrow-right" onPress={viewExchange}/></View>
}

function RequestDetail({ request, state, saving, offer }: { request: CommunityRequest; state: AppState; saving: boolean; offer: (request: CommunityRequest, note: string, location: string) => Promise<void> }) {
  const [note, setNote] = useState('I can help you work through this step by step.')
  const [online, setOnline] = useState(request.location.toLowerCase().includes('online'))
  const exchange = state.exchanges.find((item) => item.sourceId === request.id && item.kind === 'provide' && !['cancelled', 'completed'].includes(item.status))
  const offersToRequest = state.exchanges.filter((item) => item.sourceId === request.id && item.kind === 'provide')
  return <View style={s.requestDetail}>
    <Avatar initials={request.initials} size={68}/><Tag label={exchange ? statusLabel(exchange.status) : 'OPEN REQUEST'} amber={false}/><Heading size={24}>{request.owner} needs help with {request.title}</Heading><Body style={s.centerCopy}>“{request.description}”</Body>
    <View style={s.statPanel}><Stat icon="clock-outline" title={`${request.minutes} minutes`} sub={request.time}/><Stat icon="plus" title={`Earn ${formatCredits(request.units)}`} sub="After completion"/></View>
    {exchange ? <View style={s.exchangeStatus}><Eyebrow>YOUR OFFER</Eyebrow><Heading size={21}>Awaiting acceptance</Heading><Body>Your offer is in Needs confirmation. Credits are earned after the exchange is completed.</Body></View> : <><Text style={[s.formLabel, { alignSelf: 'stretch' }]}>Your response · Optional</Text><TextInput accessibilityLabel="Optional response to community request" value={note} onChangeText={setNote} multiline maxLength={180} style={[s.input, s.textArea]}/><Pressable accessibilityRole="radio" accessibilityState={{ selected: online }} onPress={() => setOnline((value) => !value)} style={s.meetingChoice}><Icon name={online ? 'message-outline' : 'map-marker-outline'} color={C.teal}/><View style={s.flex}><Text style={s.listingTitle}>{online ? 'Meet online' : 'Meet at campus library'}</Text><Text style={s.mutedSmall}>{request.time}</Text></View><Icon name={online ? 'check-circle' : 'circle-outline'} color={C.teal}/></Pressable><Action label={saving ? 'Saving offer…' : 'Send offer to help'} disabled={saving} onPress={() => void offer(request, note, online ? 'Online' : 'Campus Library study area')}/></>}
    {offersToRequest.filter((item) => item.status === 'completed').map((item) => <Body key={item.id} style={s.mutedNote}>You previously completed an offer for this request.</Body>)}
  </View>
}

function Exchanges({ state, activeTab, setActiveTab, open }: { state: AppState; activeTab: AppState['activeTab']; setActiveTab: (v: AppState['activeTab']) => void; open: (e: Exchange) => void }) {
  const items = state.exchanges.filter((exchange) => activeTab === 'needs-confirmation'
    ? exchange.status === 'awaiting_acceptance'
    : activeTab === 'incomplete'
      ? ['confirmed', 'in_progress', 'awaiting_completion_confirmation'].includes(exchange.status)
      : exchange.status === 'completed')
    .sort((a, b) => activeTab === 'completed' ? exchangeSortTime(b) - exchangeSortTime(a) : exchangeSortTime(a) - exchangeSortTime(b))
  const emptyCopy = activeTab === 'needs-confirmation' ? 'Exchanges waiting for the other member to accept will appear here.' : activeTab === 'incomplete' ? 'Accepted and active exchanges will appear here.' : 'Your completed exchanges will appear here.'
  const tabs: AppState['activeTab'][] = ['needs-confirmation', 'incomplete', 'completed']
  const tabLabel = (value: AppState['activeTab']) => value === 'needs-confirmation' ? 'Needs confirmation' : value === 'incomplete' ? 'Incomplete' : 'Completed'
  return <><Eyebrow>YOUR ACTIVITY</Eyebrow><Heading>Exchanges</Heading><View style={s.segmented}>{tabs.map((value) => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: activeTab === value }} onPress={() => setActiveTab(value)} style={[s.segment, value === 'needs-confirmation' && s.segmentWide, activeTab === value && s.segmentActive]}><Text style={[s.segmentText, activeTab === value && s.segmentTextActive]}>{tabLabel(value)}</Text></Pressable>)}</View>{items.length ? items.map((item) => <ExchangeCard key={item.id} exchange={item} onPress={() => open(item)}/>) : <Empty title="Nothing here yet" text={emptyCopy}/>}</>
}
function ExchangeCard({ exchange, onPress }: { exchange: Exchange; onPress: () => void }) {
  const label = exchange.status === 'awaiting_acceptance' ? null
    : exchange.status === 'awaiting_completion_confirmation' ? exchange.otherConfirmed ? 'Your response\nneeded' : 'Awaiting confirmation'
    : statusLabel(exchange.status)
  const compactLabel = label?.includes('\n') ?? false
  return <Pressable accessibilityRole="button" onPress={onPress} style={s.exchangeCard}><View style={s.listingHead}><Avatar initials={exchange.initials}/><View style={s.flex}><Text style={s.listingTitle}>{exchange.title}</Text><Text style={s.mutedSmall}>{exchange.kind === 'receive' ? `Receiving help from ${exchange.person}` : `Providing help to ${exchange.person}`}</Text></View>{label && <Tag label={label} compact={compactLabel}/>}</View><View style={s.facts}><Text style={s.fact}>{exchange.minutes} min · {formatCredits(exchange.units)} {exchange.kind === 'receive' ? 'to use' : 'to earn'}</Text><Text style={s.mutedSmall}>{formatExchangeTime(exchange.time, exchange.createdAt)}</Text></View></Pressable>
}

function ExchangeDetail({ exchange, saving, transition, cancel, viewExchanges, saveReview, review, reviewRating, report, reported }: { exchange: Exchange; saving: boolean; transition: (action: ExchangeAction) => Promise<void>; cancel: () => void; viewExchanges: () => void; saveReview: (text: string, rating: number) => void; review?: string; reviewRating?: number; report: () => void; reported: boolean }) {
  const [reviewDraft, setReviewDraft] = useState(review ?? '')
  const [ratingDraft, setRatingDraft] = useState(reviewRating ?? 0)
  const isMayaOffer = exchange.kind === 'provide' && exchange.person === 'Maya Patel'
  const isJordanBike = exchange.kind === 'receive' && exchange.person === 'Jordan Lee' && exchange.sourceId === 'jordan-bike'
  const isDemoExchange = isMayaOffer || isJordanBike
  const partnerName = isMayaOffer ? 'Maya' : 'Jordan'
  const acceptAction: ExchangeAction = isMayaOffer ? 'pretend-maya-accept' : 'pretend-jordan-accept'
  const partnerConfirmAction: ExchangeAction = isMayaOffer ? 'pretend-maya-confirm' : 'pretend-jordan-confirm'
  const isDone = exchange.status === 'completed'
  const beforeSession = exchange.status === 'confirmed'
  const inSession = exchange.status === 'in_progress'
  const waitingForAlex = exchange.status === 'awaiting_completion_confirmation' && exchange.otherConfirmed && !exchange.alexConfirmed
  const waitingForOther = exchange.status === 'awaiting_completion_confirmation' && !exchange.otherConfirmed
  const active = !isDone && exchange.status !== 'cancelled'
  const actionText = exchange.kind === 'receive' ? `${formatCredits(exchange.units)} used` : `${formatCredits(exchange.units)} earned`
  const statusCopy = exchange.status === 'awaiting_acceptance' ? 'Your request is waiting for the other member to respond.'
    : isDemoExchange && exchange.status === 'confirmed' ? 'Both members confirm completion before credits transfer.'
    : isDemoExchange && waitingForOther ? 'You confirmed completion. Waiting for the other member to confirm.'
    : isDemoExchange && waitingForAlex ? 'The other member confirmed completion. Confirm it here to finish the exchange.'
    : exchange.status === 'confirmed' ? 'The exchange is scheduled.'
    : exchange.status === 'in_progress' ? 'The session is underway.'
    : waitingForOther ? 'Your completion is recorded. Waiting for the other member to confirm.'
    : waitingForAlex ? 'The other member confirmed completion. Confirm it here to finish the exchange.'
    : isDone ? 'The exchange is complete and the wallet history has been updated.' : 'This request was cancelled.'
  return <><Eyebrow>{exchange.kind === 'receive' ? 'YOUR BOOKING · RECEIVE HELP' : 'YOUR OFFER · GIVE HELP'}</Eyebrow><Heading size={25}>{exchange.title}</Heading><Body>{exchange.kind === 'receive' ? `Receiving help from ${exchange.person}` : `Providing help to ${exchange.person}`}</Body><View style={s.statPanel}><Stat icon="clock-outline" title={`${exchange.minutes} minutes`} sub={formatExchangeTime(exchange.time, exchange.createdAt)}/><Stat icon="wallet-outline" title={`${exchange.kind === 'receive' ? 'Use' : 'Earn'} ${formatCredits(exchange.units)}`} sub={exchange.kind === 'receive' && !isDone ? 'Reserved' : 'After completion'}/></View><InfoBox title={exchange.location} text="Meet in a public place. Exact home addresses are never displayed." icon="map-marker-outline"/>{exchange.note ? <Card><Text style={s.formLabel}>Note from Alex</Text><Body>{exchange.note}</Body></Card> : null}
    <View style={s.exchangeStatus}><Eyebrow>STATUS</Eyebrow><Heading size={21}>{statusLabel(exchange.status)}</Heading><Body>{statusCopy}</Body></View><SectionTitle children="Exchange progress"/>
    <Step done title={exchange.kind === 'receive' ? 'Request sent' : 'Offer sent'} sub={formatExchangeTime(exchange.time, exchange.createdAt)}/>
    <Step done={['confirmed', 'in_progress', 'awaiting_completion_confirmation', 'completed'].includes(exchange.status)} title="Accepted" sub="Confirmed exchange"/>
    {isDemoExchange ? <Step done={isDone} title="Both members confirm completion" sub={isDone ? 'Confirmed by both members' : 'Wallet updates after both confirmations'}/> : <Step done={['awaiting_completion_confirmation', 'completed'].includes(exchange.status)} title="Session complete" sub="Both members confirm before credits transfer"/>}
    <Step done={isDone} title={exchange.kind === 'receive' ? 'Credits transferred' : 'Credits earned'} sub={isDone ? 'Added to transaction history' : 'Wallet updates after confirmation'}/>
    {!isDemoExchange && beforeSession && <Action label={saving ? 'Saving…' : 'Start session'} icon="arrow-right" disabled={saving} onPress={() => void transition('start')}/>}
    {!isDemoExchange && inSession && <Action label={saving ? 'Saving…' : 'Mark session complete'} icon="check" disabled={saving} onPress={() => void transition('session-complete')}/>}
    {isDemoExchange && ['confirmed', 'awaiting_completion_confirmation'].includes(exchange.status) && !exchange.alexConfirmed && <Action label={saving ? 'Saving…' : 'Confirm completion'} icon="check" disabled={saving} onPress={() => void transition('confirm-completion')}/>}
    {waitingForOther && (!isDemoExchange || exchange.alexConfirmed) && <InfoBox title="Waiting for confirmation" text="Credits stay reserved until the other member confirms completion." icon="clock-outline"/>}
    {waitingForAlex && !isDemoExchange && <Action label={saving ? 'Saving…' : 'Confirm completion'} icon="check" disabled={saving} onPress={() => void transition('confirm-completion')}/>}
    {isDone && <InfoBox title="Exchange complete" text={`${actionText}. Wallet history is updated.`} icon="check-circle-outline"/>}
    {exchange.status === 'awaiting_acceptance' && <Action label="Cancel request" kind="quiet" disabled={saving} onPress={cancel}/>}

    {active && <Action label="View exchanges" kind="secondary" icon="view-list-outline" onPress={viewExchanges}/>}
    {!reported && <Pressable onPress={report} style={s.reportLink}><Icon name="flag-outline" size={16}/><Text style={s.subtleAction}>Report an issue</Text></Pressable>}{reported && <Text style={s.mutedSmall}>Issue report submitted.</Text>}
    {isDone && exchange.kind === 'receive' && <Card><Text style={s.formLabel}>Leave a review · {ratingDraft}/5 stars</Text>{review !== undefined ? <><StarRating value={ratingDraft} onChange={() => {}} disabled/><Text style={s.linkText}>Review saved.</Text>{review ? <Body>{review}</Body> : null}</> : <><StarRating value={ratingDraft} onChange={setRatingDraft}/><TextInput accessibilityLabel="Review message" placeholder="Add a comment (optional)" value={reviewDraft} onChangeText={setReviewDraft} maxLength={160} style={s.input}/><Action label={saving ? 'Saving review…' : 'Save review'} kind="secondary" disabled={ratingDraft < 1 || saving} onPress={() => saveReview(reviewDraft, ratingDraft)}/></>}</Card>}
    {!active && <Action label="View exchanges" kind="secondary" icon="view-list-outline" onPress={viewExchanges}/>}
    {isDemoExchange && exchange.status === 'awaiting_acceptance' && <Action label={saving ? 'Saving…' : `Pretend ${partnerName} accepted`} kind="secondary" icon="check" disabled={saving} onPress={() => void transition(acceptAction)}/>}
    {isDemoExchange && ['confirmed', 'awaiting_completion_confirmation'].includes(exchange.status) && !exchange.otherConfirmed && <Action label={saving ? 'Saving…' : `Pretend ${partnerName} confirmed completion`} kind="secondary" icon="check" disabled={saving} onPress={() => void transition(partnerConfirmAction)}/>}
  </>
}
function StarRating({ value, onChange, disabled = false }: { value: number; onChange: (rating: number) => void; disabled?: boolean }) {
  return <View style={s.starPicker}>{[1, 2, 3, 4, 5].map((rating) => <Pressable key={rating} accessibilityRole="button" accessibilityLabel={`Rate ${rating} out of 5 stars`} accessibilityState={{ selected: value === rating, disabled }} disabled={disabled} onPress={() => onChange(rating)} style={s.starButton}><Icon name={rating <= value ? 'star' : 'star-outline'} size={25} color={C.orange}/></Pressable>)}</View>
}
function Step({ done, title, sub }: { done: boolean; title: string; sub: string }) { return <View style={s.exchangeStep}><View style={[s.exchangeStepNum, done && s.stepDone]}><Text style={done ? s.stepDoneText : s.mutedSmall}>✓</Text></View><View style={s.flex}><Text style={s.stepTitle}>{title}</Text><Text style={s.mutedSmall}>{sub}</Text></View></View> }

function PostSkill({ publish, saving, scale }: { publish: (l: UserListing) => Promise<void>; saving: boolean; scale: number }) {
  const [title, setTitle] = useState('Excel basics without the stress')
  const [category, setCategory] = useState('Tutoring')
  const [categoryOpen, setCategoryOpen] = useState(false)
  const [description, setDescription] = useState('I can help with formulas, formatting, and simple charts.')
  const [minutes, setMinutes] = useState(30)
  const [availability, setAvailability] = useState('Weekday afternoons')
  const [area, setArea] = useState('Campus & Nearby')
  const [online, setOnline] = useState(false)
  const [error, setError] = useState('')
  const save = () => { if (!title.trim() || !description.trim() || !area.trim() || !availability.trim()) { setError('Fill in the title, description, availability, and service area.'); return } const id = createId('listing'); void publish({ id, owner: 'Alex Morgan', initials: 'AM', title: title.trim(), category, description: description.trim(), minutes, units: minutes / 30, distance: area.trim(), availability: availability.trim(), rating: 'New', reviews: 0, online }) }
  return <>
    <Eyebrow>SHARE WHAT YOU KNOW</Eyebrow>
    <Heading size={27 * scale}>Post a skill</Heading>
    <Body style={s.pageSub}>Every skill earns the same time-based rate.</Body>
    <Field label="Skill title" value={title} onChange={setTitle}/>
    <View style={s.field}>
      <Text style={s.formLabel}>Category</Text>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: categoryOpen }} onPress={() => setCategoryOpen((value) => !value)} style={[s.input, s.selectInput]}>
        <Text style={s.inputValue}>{category}</Text><Icon name={categoryOpen ? 'chevron-up' : 'chevron-down'} color={C.ink}/>
      </Pressable>
      {categoryOpen && <View style={s.categoryOptions}>{CATEGORIES.filter((value) => value !== 'All').map((value) => <Pressable key={value} accessibilityRole="button" onPress={() => { setCategory(value); setCategoryOpen(false) }} style={s.categoryOption}><Text style={s.inputValue}>{value}</Text>{category === value && <Icon name="check" color={C.teal}/>}</Pressable>)}</View>}
    </View>
    <Field label="Description" value={description} onChange={setDescription} multiline/>
    <Text style={s.formLabel}>Duration</Text>
    <View style={s.durationRow}>{[30, 60, 90].map((n) => <Pressable key={n} accessibilityRole="radio" accessibilityState={{ selected: minutes === n }} onPress={() => setMinutes(n)} style={[s.durationChoice, minutes === n && s.durationSelected]}><Text style={s.durationTitle}>{n} min</Text><Text style={s.mutedSmall}>{(n / 60).toFixed(1)} credits</Text></Pressable>)}</View>
    <View style={s.calculated}><Eyebrow>AUTOMATICALLY CALCULATED</Eyebrow><Text style={s.calculatedValue}>{minutes} minutes = {(minutes / 60).toFixed(1)} credits</Text></View>
    <Field label="Availability" value={availability} onChange={setAvailability}/>
    <Field label="Approximate service area" value={area} onChange={setArea}/>
    <Text style={s.formLabel}>Meeting preference</Text>
    <View style={s.durationRow}><Pressable accessibilityRole="radio" accessibilityState={{ selected: !online }} onPress={() => setOnline(false)} style={[s.durationChoice, !online && s.durationSelected]}><Text style={s.durationTitle}>Public location</Text></Pressable><Pressable accessibilityRole="radio" accessibilityState={{ selected: online }} onPress={() => setOnline(true)} style={[s.durationChoice, online && s.durationSelected]}><Text style={s.durationTitle}>Online</Text></Pressable></View>
    {error ? <Text accessibilityRole="alert" style={s.errorText}>{error}</Text> : null}
    <Action label={saving ? 'Saving listing…' : 'Publish your skill'} disabled={saving} onPress={save}/>
    <Text style={s.postNote}>Your listing will appear in Discover and My listings.</Text>
  </>
}
function Field({ label, value, onChange, multiline = false }: { label: string; value: string; onChange: (v: string) => void; multiline?: boolean }) { return <View style={s.field}><Text style={s.formLabel}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChange} multiline={multiline} style={[s.input, multiline && s.textArea]}/></View> }

function Profile({ state, how, swap, guidelines, reset, openListing, openTransactionHistory }: { state: AppState; how: () => void; swap: () => void; guidelines: () => void; reset: () => void; openListing: (listing: Listing) => void; openTransactionHistory: () => void }) {
  const completed = state.exchanges.filter((e) => e.status === 'completed')
  const minutes = completed.reduce((sum, e) => sum + e.minutes, 0)
  const skillsShared = new Set([...state.listings.map((listing) => listing.title.trim().toLowerCase()), ...completed.filter((exchange) => exchange.kind === 'provide').map((exchange) => exchange.title.trim().toLowerCase())]).size
  return <>
    <View style={s.profileHead}><Avatar initials="AM" size={62}/><View style={s.flex}><Eyebrow>{state.profile.community.toUpperCase()}</Eyebrow><Heading size={22}>{state.profile.name}</Heading><Text style={s.mutedSmall}>Joined {state.profile.joined}</Text></View></View>
    <View style={s.wallet}><View style={s.walletTop}><View style={s.inlineFact}><Icon name="wallet-outline" color="#a8bdc0"/><Text style={s.walletLabel}>CREDIT WALLET</Text></View><Pressable accessibilityRole="button" accessibilityLabel="How credits work" onPress={how}><Text style={s.walletLink}>How credits work</Text></Pressable></View><View style={s.walletNumbers}><WalletNumber value={(state.totalUnits / 2).toFixed(1)} label="Total credits"/><WalletNumber value={(reservedUnits(state) / 2).toFixed(1)} label="Reserved credits" divided/><WalletNumber value={(availableUnits(state) / 2).toFixed(1)} label="Available credits" divided/></View><Text style={s.walletExplain}>60 minutes of help = 1 time credit. Earn credits helping one person, then use them with someone else.</Text></View>
    <View style={s.profileStats}><StatCount value={String(completed.length)} label="Exchanges completed"/><StatCount value={String(minutes)} label="Minutes contributed"/><StatCount value={String(skillsShared)} label="Skills shared"/></View>
    <SectionTitle children="Your skills"/><View style={s.skillPills}>{state.profile.offers.map((label) => <SkillTag key={label} label={label}/>)}</View><Text style={[s.mutedSmall, { marginTop: 14 }]}>Looking for</Text><View style={s.skillPills}>{state.profile.wants.map((label) => <SkillTag key={label} label={label} warm/>)}</View>
    <View style={s.sectionTitleRow}><Text style={s.sectionTitle}>My listings</Text><Text style={s.mutedSmall}>{state.listings.length} active</Text></View>{state.listings.length ? state.listings.map((listing) => <ListingCard key={listing.id} listing={listing} onPress={() => openListing(listing)}/>) : <Body style={s.mutedNote}>Skills you post will appear here.</Body>}
    <View style={s.sectionTitleRow}><Text style={s.sectionTitle}>Transaction history</Text>{state.transactions.length > 2 && <Pressable accessibilityRole="button" accessibilityLabel="View all transaction history" onPress={openTransactionHistory}><Text style={s.linkText}>View all</Text></Pressable>}</View><TransactionRows transactions={state.transactions.slice(0, 2)}/>
    <SectionTitle children="Community feedback"/><View style={s.requestRow}><Avatar initials="DR"/><View><Text style={s.listingTitle}>“Friendly and prepared.”</Text><Text style={s.mutedSmall}>From Devon R.</Text></View></View><SectionTitle children="Settings"/><MenuRow title="Safety & community guidelines" icon="shield-check-outline" onPress={guidelines}/><MenuRow title="How credits and Swap Path work" icon="swap-horizontal" onPress={swap}/><Action label="Reset local data" kind="secondary" onPress={reset}/>
  </>
}
function TransactionRows({ transactions }: { transactions: Transaction[] }) { return <>{transactions.map((item) => <View key={item.id} style={s.transaction}><View style={s.transactionIcon}><Text>{item.delta > 0 ? '+' : item.delta < 0 ? '−' : '·'}</Text></View><View style={s.flex}><Text style={s.transactionTitle}>{item.label}</Text><Text style={s.mutedSmall}>{item.detail} · {item.date}</Text></View><Text style={[s.transactionValue, item.delta > 0 && { color: C.teal }, item.delta < 0 && { color: C.red }]}>{item.delta === 0 ? '—' : (item.delta > 0 ? '+' : '−') + (Math.abs(item.delta) / 2).toFixed(1)}</Text></View>)}</> }
function TransactionHistory({ transactions }: { transactions: Transaction[] }) { return <><Eyebrow>YOUR WALLET</Eyebrow><Heading>All transactions</Heading><Body style={s.pageSub}>Credits earned, used, and added to your wallet.</Body><TransactionRows transactions={transactions}/></> }
function WalletNumber({ value, label, divided = false }: { value: string; label: string; divided?: boolean }) { return <View style={[s.walletNumber, divided && s.walletNumberDivider]}><Text style={s.walletBig}>{value}</Text><Text style={s.walletExplain}>{label}</Text></View> }
function SkillTag({ label, warm = false }: { label: string; warm?: boolean }) { return <View style={[s.skillTag, warm && s.skillTagWarm]}><Text style={[s.skillTagText, warm && s.skillTagTextWarm]}>{label}</Text></View> }
function StatCount({ value, label }: { value: string; label: string }) { return <View style={s.statCount}><Text style={s.statCountNumber}>{value}</Text><Text style={s.mutedSmall}>{label}</Text></View> }
function MenuRow({ title, icon, onPress }: { title: string; icon: IconName; onPress: () => void }) { return <Pressable onPress={onPress} style={s.menuRow}><Icon name={icon}/><Text style={s.flex}>{title}</Text><Icon name="chevron-right"/></Pressable> }

function HowItWorks({ swap }: { swap: () => void }) { return <><View style={s.howHero}><View style={s.howLogo}><Icon name="swap-horizontal" size={29} color={C.white}/></View><Eyebrow>THE SKILLSWAP IDEA</Eyebrow><Heading size={26}>Your time is your currency.</Heading><Body style={s.centerCopy}>Help one person. Use the time you earn to get help from someone else.</Body></View><View style={s.rateCard}><Rate value="30" label="minutes"/><Text style={s.rateEqual}>=</Text><Rate value="0.5" label="time credits"/></View><Card><Eyebrow>HOW CREDITS MOVE</Eyebrow><Text style={s.sectionTitle}>Help travels through the community</Text><SwapStep initials="AM" title="Alex helps Maya" sub="with Excel formulas" n="1"/><Text style={s.stepArrow}>⌄</Text><SwapStep title="Alex earns 0.5 credits" sub="for 30 minutes of help" n="2" mint icon="clock-outline"/><Text style={s.stepArrow}>⌄</Text><SwapStep initials="JL" title="Alex uses credits" sub="for Jordan’s bike repair" n="3"/><Text style={s.stepArrow}>⌄</Text><SwapStep title="Jordan can use them elsewhere" sub="with another community member" n="4" peach icon="swap-horizontal"/><InfoBox title="A connected community" text="You do not need a direct barter match. Credits connect people who share skills with people who need help." amber icon="creation"/></Card><SectionTitle children="Simple, equal rules"/><Rule icon="clock-outline" title="Every skill earns the same rate" text="60 minutes of service always equals 1 time credit."/><Rule icon="wallet-outline" title="Available and reserved are different" text="Booking reserves credits. Both people confirm before transfer."/><Rule icon="shield-check-outline" title="Credits are not money" text="They are not cash, cryptocurrency, or redeemable financial assets."/><Action label="See the Swap Path" kind="secondary" icon="arrow-right" onPress={swap}/></> }
function Rate({ value, label }: { value: string; label: string }) { return <View style={s.rateValue}><Text style={s.rateNumber}>{value}</Text><Text style={s.rateLabel}>{label}</Text></View> }
function SwapStep({ initials, title, sub, n, mint, peach, icon }: { initials?: string; title: string; sub: string; n: string; mint?: boolean; peach?: boolean; icon?: IconName }) { return <View style={[s.swapStep, mint && s.swapMint, peach && s.swapPeach]}><View style={s.stepBadge}><Text style={s.stepBadgeText}>{n}</Text></View>{initials ? <Avatar initials={initials} size={38}/> : <Icon name={icon ?? 'clock-outline'} color={C.teal}/>}<View style={s.flex}><Text style={s.listingTitle}>{title}</Text><Text style={s.mutedSmall}>{sub}</Text></View></View> }
function Rule({ icon, title, text }: { icon: IconName; title: string; text: string }) { return <View style={s.rule}><Icon name={icon} color={C.teal}/><View style={s.flex}><Text style={s.ruleTitle}>{title}</Text><Text style={s.mutedSmall}>{text}</Text></View></View> }
function SwapPath() { return <><Eyebrow>A COMMUNITY CYCLE</Eyebrow><Heading>Swap Path</Heading><Body style={s.pageSub}>Credits help neighbors exchange skills without a direct barter match.</Body><SwapFlow n="1" title="Help Maya with Excel" sub="30 minutes of support" initials="AM"/><Text style={s.flowConnector}>↓  completion confirmed</Text><SwapFlow n="2" title="Earn 0.5 credits" sub="Added to Alex’s available balance" mint icon="clock-outline"/><Text style={s.flowConnector}>↓  use with anyone</Text><SwapFlow n="3" title="Use credits for Jordan’s bike repair" sub="30-minute help session" peach initials="JL"/><InfoBox title="A connected community" text="Credits move between members after both sides confirm that the exchange is complete." amber icon="creation"/></> }
function SwapFlow({ n, title, sub, initials, icon, mint, peach }: { n: string; title: string; sub: string; initials?: string; icon?: IconName; mint?: boolean; peach?: boolean }) { return <View style={[s.flowCard, mint && s.swapMint, peach && s.swapPeach]}><View style={s.stepBadge}><Text style={s.stepBadgeText}>{n}</Text></View>{initials ? <Avatar initials={initials} size={38}/> : <Icon name={icon ?? 'clock-outline'} color={C.teal}/>}<View style={s.flex}><Text style={s.listingTitle}>{title}</Text><Text style={s.mutedSmall}>{sub}</Text></View></View> }
function Guidelines() { return <><Eyebrow>CARE FOR YOUR COMMUNITY</Eyebrow><Heading>Safety &amp; community guidelines</Heading><Body style={s.pageSub}>Keep SkillSwap focused on small, everyday help.</Body><Rule icon="map-marker-outline" title="Meet in public places" text="Choose a library, campus building, or busy café. Never share precise home addresses."/><Rule icon="shield-check-outline" title="Keep it low-risk" text="Swap skills like tutoring, feedback, basic repairs, and creative practice. No hazardous or regulated work."/><Rule icon="message-outline" title="Be clear and respectful" text="Agree on time, location, and task before meeting. Report concerns through exchange details."/><Rule icon="check-circle-outline" title="Member profiles and reviews" text="Profile details and reviews are community-provided; identity is not verified."/><InfoBox title="Stay safe" text="No badge guarantees a person’s identity or meetup outcome." amber/></> }

function BottomNav({ active, go, safeBottom }: { active: string; go: (screen: Screen) => void; safeBottom: number }) {
  const tabs: [Screen, string, IconName][] = [['discover', 'Discover', 'compass-outline'], ['requests', 'Requests', 'heart-outline'], ['post', 'Post', 'plus'], ['exchanges', 'Exchanges', 'swap-horizontal'], ['profile', 'Profile', 'account-outline']]
  return <View style={[s.bottomNav, { height: s.bottomNav.height + safeBottom, paddingBottom: safeBottom }]}>{tabs.map(([target, label, icon]) => { const selected = active === target; return <Pressable accessibilityRole="tab" accessibilityState={{ selected }} key={target} onPress={() => go(target)} style={s.navButton}><View style={[s.navIcon, target === 'post' && s.postIcon]}><Icon name={icon} color={target === 'post' ? C.white : selected ? C.teal : '#788a8e'} size={17}/></View><Text style={[s.navText, selected && s.navTextActive]}>{label}</Text></Pressable> })}</View>
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.paper }, app: { flex: 1, backgroundColor: C.paper, overflow: 'hidden' }, flex: { flex: 1 },
  appHeader: { height: 76, marginTop: -20, marginHorizontal: -20, marginBottom: 24, paddingHorizontal: 20, backgroundColor: C.paper, borderBottomWidth: 1, borderBottomColor: '#e4e4dd', flexDirection: 'row', alignItems: 'center', gap: 10 }, brand: { flexDirection: 'row', alignItems: 'center', gap: 9, marginRight: 'auto' }, logo: { width: 40, height: 40, borderRadius: 13, backgroundColor: C.teal, alignItems: 'center', justifyContent: 'center' }, brandText: { fontSize: 20, fontWeight: '900', color: C.ink, letterSpacing: -0.6 }, headerHelp: { width: 38, height: 44, alignItems: 'center', justifyContent: 'center' }, creditPill: { height: 46, paddingHorizontal: 9, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, alignItems: 'center', flexDirection: 'row', gap: 5 }, creditIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }, creditAmount: { color: C.ink, fontWeight: '800', fontSize: 13 },
  header: { height: 60, backgroundColor: C.paper, borderBottomWidth: 1, borderBottomColor: '#e4e4dd', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 9 }, headerTitle: { flex: 1, textAlign: 'center', fontWeight: '800', fontSize: 14, color: C.ink }, backButton: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' }, headerSpacer: { width: 44 },
  scroll: { padding: 20, paddingBottom: 32 }, loading: { flex: 1, alignItems: 'center', justifyContent: 'center' }, bottomNav: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 74, borderTopWidth: 1, borderColor: '#dfe3dd', backgroundColor: C.white, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 4 }, navButton: { flex: 1, minWidth: 0, minHeight: 58, paddingTop: 5, alignItems: 'center', justifyContent: 'center', gap: 2 }, navIcon: { width: 36, height: 32, alignItems: 'center', justifyContent: 'center' }, navIconActive: { color: C.teal }, postIcon: { width: 36, height: 36, marginTop: 0, backgroundColor: C.ink, borderRadius: 12, elevation: 4 }, navText: { fontSize: 11, color: '#75888d' }, navTextActive: { color: C.teal, fontWeight: '700' },
  intro: { marginBottom: 21 }, eyebrow: { color: '#687f85', fontWeight: '800', fontSize: 9, letterSpacing: 1.3, marginBottom: 6 }, heading: { fontSize: 27, fontWeight: '400', color: C.ink, lineHeight: 33, marginTop: 5, marginBottom: 8, letterSpacing: -0.4 }, discoverHeading: { maxWidth: 370 }, body: { color: '#72868b', fontSize: 13, lineHeight: 19 }, pageSub: { marginBottom: 20 }, introBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }, mutedSmall: { color: '#829397', fontSize: 10, lineHeight: 15 }, textLink: { flexDirection: 'row', alignItems: 'center', gap: 3 }, linkText: { color: C.teal, fontWeight: '800', fontSize: 11 }, suggestedTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 34, marginBottom: 9 }, suggestedTitle: { color: C.ink, fontSize: 19, fontWeight: '400' },
  featured: { minHeight: 210, borderRadius: 22, overflow: 'hidden', backgroundColor: '#0b8177', padding: 22, marginBottom: 22 }, featuredTitle: { maxWidth: 220, color: C.white, fontSize: 22, fontWeight: '400', marginTop: 9 }, featuredCopy: { color: '#d6ece7', fontSize: 13, marginTop: 4 }, featuredMeta: { color: '#c0e1da', fontSize: 10, marginTop: 11, marginBottom: 15 }, featureAction: { height: 44, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: C.white, paddingHorizontal: 16, borderRadius: 13 }, featureActionText: { color: C.ink, fontWeight: '800', fontSize: 12 }, featureDecor: { position: 'absolute', right: 6, bottom: -20, backgroundColor: '#d9a98e', width: 118, height: 118, borderRadius: 64, alignItems: 'center', justifyContent: 'center' }, featureWrench: { transform: [{ rotate: '35deg' }] }, featureRing: { position: 'absolute', width: 40, height: 40, borderRadius: 20, borderWidth: 3, borderColor: C.white, bottom: 19 }, featureRingLeft: { left: -17 }, featureRingRight: { right: -17 },
  formLabel: { color: C.ink, fontWeight: '800', fontSize: 12, marginTop: 14, marginBottom: 8 }, searchBox: { height: 52, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, paddingHorizontal: 13, alignItems: 'center', flexDirection: 'row', gap: 9 }, searchInput: { flex: 1, fontSize: 14, color: C.ink, paddingVertical: 6 }, chipRow: { gap: 8, paddingVertical: 11 }, pill: { minHeight: 38, paddingVertical: 9, paddingHorizontal: 14, borderRadius: 20, borderColor: '#e0e4df', borderWidth: 1, backgroundColor: C.white, justifyContent: 'center' }, pillSelected: { borderColor: C.ink, backgroundColor: C.ink }, pillText: { color: '#5f747a', fontSize: 10 }, pillTextSelected: { color: C.white, fontWeight: '700' },
  matchCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 18, borderRadius: 22, backgroundColor: '#fff5e5', borderColor: '#f4d49c', borderWidth: 1, marginTop: 5, marginBottom: 16 }, matchSpark: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f6d486' }, matchContent: { flex: 1 }, matchTitle: { color: C.ink, fontSize: 14, fontWeight: '500', marginTop: 1, marginBottom: 4 }, matchCopy: { color: '#526d74', fontSize: 10, lineHeight: 15, marginTop: 4 }, reason: { color: '#7c8e91', fontSize: 9, lineHeight: 14, marginTop: 7 }, seeRequest: { alignSelf: 'flex-start', minHeight: 40, justifyContent: 'center', backgroundColor: '#e1f0ec', borderColor: '#c3e2dc', borderWidth: 1, paddingHorizontal: 17, paddingVertical: 8, borderRadius: 14, marginTop: 12 }, seeRequestText: { fontSize: 12, fontWeight: '800', color: C.teal }, mutedNote: { color: '#89999d', fontSize: 10, lineHeight: 15, marginTop: 5, marginBottom: 10 },
  card: { borderRadius: 18, borderWidth: 1, borderColor: '#e2e6e0', backgroundColor: C.white, padding: 16, marginVertical: 8 }, listingCard: { borderRadius: 20, borderWidth: 1, borderColor: '#e3e5de', backgroundColor: C.white, padding: 16, marginVertical: 8 }, listingHead: { flexDirection: 'row', alignItems: 'center', gap: 10 }, avatar: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 }, avatarText: { color: '#193b44', fontWeight: '800' }, listingTitle: { color: C.ink, fontSize: 12, fontWeight: '800' }, listingCardTitle: { color: C.ink, fontSize: 13, fontWeight: '500' }, rating: { flexDirection: 'row', alignItems: 'center', gap: 3 }, ratingText: { color: C.orange, fontSize: 10 }, reviewCount: { color: C.muted, fontSize: 9 }, listingDesc: { color: '#72868b', fontSize: 10, lineHeight: 15, marginTop: 11, marginBottom: 9 }, listingFacts: { flexDirection: 'row', alignItems: 'center', gap: 7, marginVertical: 6 }, inlineFact: { flexDirection: 'row', alignItems: 'center', gap: 5 }, facts: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginVertical: 6 }, fact: { color: '#657d82', fontSize: 9 }, factStrong: { color: C.teal, fontWeight: '800', fontSize: 10 }, available: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderColor: '#edf0ec', marginTop: 10, paddingTop: 10 }, availableDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#49aa74' }, availableText: { color: '#536e72', fontSize: 10, fontWeight: '700' }, guidelineInline: { flexDirection: 'row', alignItems: 'center', gap: 9, borderTopWidth: 1, borderColor: '#e4e7e2', paddingVertical: 18, marginTop: 16 },
  topMatch: { borderWidth: 1, borderColor: '#dfe3dd', borderRadius: 17, padding: 13, backgroundColor: C.white, gap: 11, marginBottom: 8 }, matchHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 }, topMatchTitle: { fontSize: 15, fontWeight: '600', color: C.ink, marginBottom: 3 }, quote: { backgroundColor: C.cream, borderRadius: 11, color: '#697e83', padding: 11, fontSize: 11, lineHeight: 16 }, sectionTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 19, marginBottom: 7 }, sectionTitle: { fontSize: 17, fontWeight: '500', color: C.ink }, requestRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: '#e4e7e2' },
  button: { minHeight: 52, borderRadius: 14, paddingHorizontal: 17, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 9, marginTop: 10, marginBottom: 4, borderWidth: 1 }, button_primary: { backgroundColor: C.teal, borderColor: C.teal, elevation: 2 }, button_secondary: { backgroundColor: 'transparent', borderColor: '#d4ddda' }, button_quiet: { backgroundColor: '#f3f4f0', borderColor: '#f3f4f0' }, button_danger: { backgroundColor: C.red, borderColor: C.red }, button_light: { backgroundColor: C.white, borderColor: C.white }, buttonText: { fontSize: 12, color: C.ink, fontWeight: '800' }, whiteText: { color: C.white }, inkText: { color: C.ink }, disabled: { opacity: 0.48 }, pressed: { opacity: 0.8, transform: [{ scale: 0.99 }] }, tag: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6, alignItems: 'center', justifyContent: 'center' }, tagAmber: { backgroundColor: '#fff0d5' }, tagMint: { backgroundColor: '#e3f2ee' }, tagText: { color: '#92611f', fontWeight: '800', fontSize: 9, textAlign: 'center' }, tagCompact: { width: 76, flexShrink: 0, paddingHorizontal: 4 }, tagCompactText: { width: 68, textAlign: 'center', lineHeight: 11 },
  empty: { minHeight: 168, alignItems: 'center', justifyContent: 'center', borderRadius: 17, borderWidth: 1, borderStyle: 'dashed', borderColor: '#cad4d0', marginTop: 6, padding: 14 }, emptyTitle: { color: C.ink, fontWeight: '600', fontSize: 15, marginTop: 9, marginBottom: 4 }, pageTitle: { fontSize: 26, color: C.ink, fontWeight: '500' }, segmented: { backgroundColor: '#eeefeb', borderRadius: 13, flexDirection: 'row', padding: 4, marginVertical: 14 }, segment: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' }, segmentWide: { flex: 1.4 }, segmentActive: { backgroundColor: C.white, elevation: 1 }, segmentText: { fontSize: 9, color: '#74868a' }, segmentTextActive: { color: C.ink, fontWeight: '800' }, exchangeCard: { backgroundColor: C.white, borderWidth: 1, borderColor: '#e3e5de', borderRadius: 15, padding: 12, marginVertical: 5 },
  detailHero: { alignItems: 'center', gap: 8, marginBottom: 13 }, centerCopy: { textAlign: 'center', marginVertical: 5 }, statPanel: { flexDirection: 'row', borderRadius: 16, borderWidth: 1, borderColor: '#e0e4de', backgroundColor: C.white, marginVertical: 13, paddingVertical: 13 }, stat: { flex: 1, alignItems: 'center', gap: 4, paddingHorizontal: 6 }, statTitle: { fontWeight: '800', color: C.ink, fontSize: 11 }, walletValue: { fontSize: 25, fontWeight: '800', color: C.ink }, rowActions: { flexDirection: 'row', justifyContent: 'center', gap: 18, paddingVertical: 9 }, subtleAction: { fontSize: 10, color: C.muted },
  infoBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, borderRadius: 12, borderColor: '#dce9e4', borderWidth: 1, backgroundColor: '#edf6f2', padding: 11, marginVertical: 7 }, infoAmber: { backgroundColor: '#fff5e5', borderColor: '#f4dbb1' }, infoTitle: { color: '#163b43', fontWeight: '800', fontSize: 10, marginBottom: 2 }, infoText: { color: '#71868a', fontSize: 9, lineHeight: 14 },
  miniCard: { flexDirection: 'row', alignItems: 'center', gap: 10 }, optionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 }, helpText: { color: C.muted, fontSize: 9, marginTop: -3 }, input: { borderWidth: 1, borderColor: '#d4deda', borderRadius: 14, backgroundColor: C.white, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: C.ink, minHeight: 50 }, inputValue: { color: C.ink, fontSize: 14 }, selectInput: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, categoryOptions: { marginTop: 5, borderWidth: 1, borderColor: C.line, borderRadius: 14, backgroundColor: C.white, overflow: 'hidden' }, categoryOption: { minHeight: 50, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#edf0eb' }, textArea: { minHeight: 100, textAlignVertical: 'top' }, field: { marginVertical: 5 }, errorText: { color: C.red, fontSize: 11 }, postNote: { color: '#89999d', fontSize: 9, lineHeight: 14, textAlign: 'center', marginTop: 7 }, requestDetail: { alignItems: 'center' }, meetingChoice: { alignSelf: 'stretch', minHeight: 62, borderWidth: 2, borderColor: C.teal, borderRadius: 15, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: '#f4faf7', marginVertical: 7 },
  durationRow: { flexDirection: 'row', gap: 7, marginBottom: 8 }, durationChoice: { flex: 1, minHeight: 58, borderWidth: 1, borderColor: '#d8dfdb', borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 6 }, durationSelected: { borderColor: C.teal, borderWidth: 2, backgroundColor: '#f0f8f5' }, durationTitle: { color: C.ink, fontSize: 11, fontWeight: '800', textAlign: 'center' }, calculated: { backgroundColor: C.ink, borderRadius: 13, padding: 13, marginVertical: 8 }, calculatedValue: { color: C.white, fontWeight: '800', fontSize: 13, marginTop: 3 },
  profileHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 15 }, wallet: { backgroundColor: C.ink, borderRadius: 18, padding: 16, marginVertical: 4 }, walletTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, walletLabel: { color: '#a8bdc0', fontSize: 9, letterSpacing: 1 }, walletLink: { color: '#82d0c2', fontSize: 10, fontWeight: '800' }, walletNumbers: { flexDirection: 'row', marginVertical: 15 }, walletNumber: { flex: 1, gap: 2 }, walletNumberDivider: { borderLeftWidth: 1, borderColor: '#38525b', paddingLeft: 16, marginLeft: 8 }, walletBig: { color: C.white, fontSize: 30, fontWeight: '800' }, walletExplain: { color: '#b4c5c5', fontSize: 9, lineHeight: 14 }, profileStats: { flexDirection: 'row', gap: 6, marginTop: 17, marginBottom: 22 }, statCount: { flex: 1, backgroundColor: C.white, borderColor: '#e1e5df', borderWidth: 1, borderRadius: 12, padding: 9, alignItems: 'center', gap: 3 }, statCountNumber: { color: C.ink, fontSize: 19, fontWeight: '800' }, skillPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 8 }, skillTag: { backgroundColor: C.mint, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 8 }, skillTagWarm: { backgroundColor: '#fff0de' }, skillTagText: { color: C.teal, fontSize: 11, fontWeight: '700' }, skillTagTextWarm: { color: '#996321' }, transaction: { flexDirection: 'row', alignItems: 'center', gap: 9, borderTopWidth: 1, borderColor: '#edf0eb', paddingVertical: 9 }, transactionIcon: { width: 28, height: 28, borderRadius: 9, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }, transactionTitle: { color: C.ink, fontSize: 10, fontWeight: '700' }, transactionValue: { marginLeft: 'auto', color: C.ink, fontWeight: '800', fontSize: 11 },
  howHero: { alignItems: 'center', paddingTop: 8, paddingBottom: 11 }, howLogo: { width: 58, height: 58, backgroundColor: C.teal, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginBottom: 11 }, rateCard: { backgroundColor: C.ink, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginVertical: 8 }, rateValue: { alignItems: 'center', gap: 2 }, rateNumber: { color: C.white, fontSize: 28, fontWeight: '800' }, rateLabel: { color: '#acc0c3', fontSize: 9 }, rateEqual: { color: '#f0b450', fontWeight: '800', fontSize: 17 }, swapStep: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.cream, borderRadius: 12, padding: 9, marginTop: 9 }, swapMint: { backgroundColor: '#e8f4f0' }, swapPeach: { backgroundColor: '#fff0de' }, stepBadge: { width: 24, height: 24, borderRadius: 8, backgroundColor: '#dff1ec', alignItems: 'center', justifyContent: 'center' }, stepBadgeText: { color: C.teal, fontWeight: '800', fontSize: 10 }, stepArrow: { textAlign: 'center', color: '#6cb0a5', height: 24, fontSize: 19 }, rule: { flexDirection: 'row', gap: 10, marginVertical: 11, alignItems: 'flex-start' }, ruleTitle: { color: '#183b44', fontSize: 11, fontWeight: '800', marginBottom: 3 }, flowCard: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#dfe5df', borderRadius: 14, padding: 12, backgroundColor: C.white, marginTop: 5 }, flowConnector: { color: '#61a99d', fontSize: 10, textAlign: 'center', height: 32, textAlignVertical: 'center' },
  ...{
    bold: { fontWeight: '800' },
    exchangeStep: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, paddingVertical: 9 },
    exchangeStepNum: { width: 27, height: 27, borderWidth: 1, borderColor: '#d5dfda', borderRadius: 14, alignItems: 'center' as const, justifyContent: 'center' as const },
    stepDone: { backgroundColor: '#e1f3ee', borderColor: '#b7ded5' },
    stepDoneText: { color: C.teal, fontSize: 11, fontWeight: '800' },
    stepTitle: { color: C.ink, fontSize: 11, fontWeight: '700' },
  },
  interactiveHover: { transform: [{ translateY: -2 }], elevation: 5, shadowColor: C.ink, shadowOpacity: 0.14, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, zIndex: 1 }, interactivePressed: { transform: [{ translateY: 0 }, { scale: 0.99 }], elevation: 1 },
  toast: { position: 'absolute', left: 10, right: 10, bottom: 73, borderRadius: 12, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 11, elevation: 8 }, toastText: { flex: 1, color: C.white, fontSize: 10 }, reportLink: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', padding: 8 }, starPicker: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 8 }, starButton: { minWidth: 36, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  exchangeStatus: { alignSelf: 'stretch', borderWidth: 1, borderColor: '#d5e8e2', borderRadius: 19, backgroundColor: '#edf6f2', padding: 17, marginTop: 20 }, exchangeStatusButton: { minHeight: 52, marginTop: 16, borderRadius: 13, backgroundColor: C.teal, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, elevation: 2 }, exchangeStatusButtonText: { color: C.white, fontSize: 13, fontWeight: '800' }, completionCard: { alignSelf: 'stretch', alignItems: 'center', borderRadius: 20, backgroundColor: '#e4f2ee', padding: 22, marginTop: 22 }, completionIcon: { width: 64, height: 64, borderRadius: 22, backgroundColor: '#d6eee8', borderWidth: 8, borderColor: '#f2faf7', alignItems: 'center', justifyContent: 'center', marginBottom: 17 }, completionBalance: { alignSelf: 'stretch', minHeight: 54, borderRadius: 15, backgroundColor: C.white, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 18 }, completionAmount: { color: C.teal, fontSize: 26, fontWeight: '900' },
  modalBackdrop: { flex: 1, backgroundColor: '#102d3873', alignItems: 'center', justifyContent: 'center', padding: 20 }, menuRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderColor: '#edf0eb' }, confirmCard: { width: '100%', maxWidth: 340, borderRadius: 20, backgroundColor: C.paper, padding: 20, elevation: 12 }, modalIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }, modalCopy: { marginBottom: 10 }, modalButtons: { flexDirection: 'row', gap: 7, marginTop: 12 },
})
