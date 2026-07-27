export type Workout = { minutes: number; outdoors: boolean };

export type DayRecord = {
  date: string;
  diet: boolean;
  water: boolean;
  reading: boolean;
  workouts: Workout[];
  photoUri?: string;
};

export type Attempt = {
  id: string;
  startedOn: string;
  timezone: string;
  days: Record<string, DayRecord>;
};
export type AppState = {
  activeAttempt: Attempt;
  notificationId?: string;
  hasCompletedBriefing?: boolean;
};

export const todayInTimezone = (timeZone: string, date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

export const blankDay = (date: string): DayRecord => ({
  date,
  diet: false,
  water: false,
  reading: false,
  workouts: [],
});

export const isComplete = (day: DayRecord) =>
  day.diet &&
  day.water &&
  day.reading &&
  Boolean(day.photoUri) &&
  day.workouts.some((workout) => workout.minutes >= 45 && !workout.outdoors) &&
  day.workouts.some((workout) => workout.minutes >= 45 && workout.outdoors);

export const challengeDay = (attempt: Attempt, today: string) => {
  const start = Date.parse(`${attempt.startedOn}T00:00:00Z`);
  const current = Date.parse(`${today}T00:00:00Z`);
  return Math.floor((current - start) / 86_400_000) + 1;
};

/** Returns the local-calendar date for a numbered day of an attempt (1–75). */
export const challengeDate = (attempt: Attempt, day: number) => {
  const start = new Date(`${attempt.startedOn}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() + day - 1);
  return start.toISOString().slice(0, 10);
};

export const newAttempt = (date: string, timezone: string): Attempt => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  startedOn: date,
  timezone,
  days: { [date]: blankDay(date) },
});

/** Fails the old attempt once a new local date starts with an incomplete prior day. */
export const enforceDeadline = (state: AppState, now = new Date()): AppState => {
  const active = state.activeAttempt;
  const today = todayInTimezone(active.timezone, now);
  if (today === active.startedOn || active.days[today]) return state;
  const previous = Object.keys(active.days).sort().at(-1);
  if (previous && !isComplete(active.days[previous])) {
    return { ...state, activeAttempt: newAttempt(today, active.timezone) };
  }
  return {
    ...state,
    activeAttempt: { ...active, days: { ...active.days, [today]: blankDay(today) } },
  };
};
