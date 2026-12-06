import AsyncStorage from '@react-native-async-storage/async-storage'
import { AppState, STORAGE_KEY, loadState } from './model'

let writes: Promise<void> = Promise.resolve()

function enqueue(write: () => Promise<void>) {
  const current = writes.catch(() => undefined).then(write)
  writes = current
  return current
}

export async function loadLocalState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY)
    return loadState(raw)
  } catch {
    return loadState(null)
  }
}

export function saveLocalState(state: AppState): Promise<void> {
  const serialized = JSON.stringify(state)
  return enqueue(() => AsyncStorage.setItem(STORAGE_KEY, serialized))
}

export function resetLocalState(): Promise<void> {
  return enqueue(() => AsyncStorage.removeItem(STORAGE_KEY))
}
