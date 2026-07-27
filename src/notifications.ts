import * as Notifications from 'expo-notifications';

export const FINAL_HOUR =
  'FINAL HOUR. Finish every task before midnight. Miss one requirement and your progress resets to Day 1.';

export async function scheduleFinalHourReminder(existingId?: string) {
  if (existingId) await Notifications.cancelScheduledNotificationAsync(existingId);
  const permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) return undefined;
  return Notifications.scheduleNotificationAsync({
    content: { title: 'MISSION75', body: FINAL_HOUR, sound: 'default' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 23, minute: 0 },
  });
}
