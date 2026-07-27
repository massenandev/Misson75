import { describe, expect, it } from 'vitest';
import { blankDay, enforceDeadline, isComplete, newAttempt } from './domain';

describe('Mission75 challenge rules', () => {
  it('requires all five rules, including one indoor and one outdoor 45-minute workout', () => {
    const day = {
      ...blankDay('2026-07-27'),
      diet: true,
      water: true,
      reading: true,
      photoUri: 'file://photo',
      workouts: [
        { minutes: 45, outdoors: false },
        { minutes: 45, outdoors: true },
      ],
    };
    expect(isComplete(day)).toBe(true);
    expect(
      isComplete({ ...day, workouts: [{ minutes: 30, outdoors: false }, day.workouts[1]] }),
    ).toBe(false);
  });
  it('restarts after an incomplete prior day', () => {
    const attempt = newAttempt('2026-07-27', 'UTC');
    const result = enforceDeadline({ activeAttempt: attempt }, new Date('2026-07-28T00:01:00Z'));
    expect(result.activeAttempt.startedOn).toBe('2026-07-28');
  });
});
