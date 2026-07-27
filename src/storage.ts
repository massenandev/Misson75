import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, newAttempt, todayInTimezone } from './domain';

const KEY = 'seventy-five-hard-state-v1';
const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Madrid';

export async function loadState(): Promise<AppState> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : { activeAttempt: newAttempt(todayInTimezone(timezone), timezone) };
}
export const saveState = (state: AppState) => AsyncStorage.setItem(KEY, JSON.stringify(state));
export const clearState = () => AsyncStorage.removeItem(KEY);
