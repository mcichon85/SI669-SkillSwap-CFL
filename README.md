# SkillSwap

SkillSwap is a React Native app for a fictional campus community to exchange everyday help using time credits. One credit represents one hour of help. The app opens as Alex Morgan and includes discovery, service bookings, community requests, skill listings, exchange history, and a wallet.

## Run the app

Use Node.js 22.13 or newer. From this directory:

```sh
npm install
npx expo start
```

Press `i` for an iOS simulator, `a` for an Android emulator, or scan the QR code with Expo Go on a phone. Expo Go is supported by the current dependencies. If the phone cannot reach the development server on the local network, run:

```sh
npx expo start --tunnel
```

For a browser preview, run `npx expo start --web`. No environment variables or service credentials are required.

## Checks

```sh
npm run typecheck
npm test
```

## App structure

- `App.tsx` contains the native screens, tab navigation, forms, and detail views.
- `src/model.ts` defines the app state, fictional seed data, credit calculations, and exchange transitions.
- `src/storage.ts` loads and saves the versioned state with AsyncStorage. Writes are serialized so an older write cannot replace a newer one.
- `src/model.test.ts` covers seeded accounting, requests, offers, cancellation, completion, persistence recovery, and reset behavior.
- `src/App.test.tsx` exercises screen flows and visible actions using a React Native component test adapter.
- Navigation uses an in-app tab and detail history stack in `App.tsx`; this project does not use Expo Router.
- `PRESENTATION_GUIDE.md` has the classroom booking walkthrough and rehearsal checklist.

## Seed data and wallet

People, availability, reviews, requests, and exchanges are fictional. Alex begins with 1.0 total credit: 0.5 is reserved for a confirmed Excel tutoring session with Noah, and 0.5 is available. The wallet ledger is balanced in half-credit units:

- Welcome to SkillSwap opening allocation: +2.0 credits.
- Completed laptop troubleshooting: −1.0 credit.
- Current total: 1.0 credit.

Thirty minutes equals 0.5 credits. A received-service request reserves credits without lowering the total. Cancelling a pending request releases that reservation. Providing help does not reserve credits; earned or spent credits are recorded when completion is confirmed.

The profile shows the two latest wallet transactions. When there are more than two, **View all** opens the full transaction history.

The app stores its state under the `skillswap-local-v1` AsyncStorage key. It hydrates that state before showing data-dependent screens and seeds the initial records only when the stored state is missing or invalid. Use **Profile → Settings → Reset local data** to confirm a reset. The reset removes only SkillSwap's storage key.

## Local-only limits

This is a single-device classroom app. Local bookings, offers, and listings do not reach real people, and local changes do not sync to other devices. The app has no accounts, backend, live messaging, push notifications, map or location access, payments, or real identity verification. Seeded people and history are fictional examples. Community status text is stored on this device; a real exchange partner cannot accept or confirm an exchange in this app.

## Known limitations

- New received-service requests remain **Awaiting acceptance** until a real partner workflow exists.
- The app supports the steps Alex can take locally, but it cannot collect a second person's confirmation.
- Only a small set of fictional local listings and requests is included.
- Expo Go launched in the iOS simulator, but the full interaction walkthrough has not been repeated on a physical phone. Automated screen tests do not verify device gestures or keyboard behavior.
