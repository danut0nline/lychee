import { calculateSm2 } from '@/src/sm2-algorithm';

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

export const MISTAKE_REPLAY_GRADES = ['Again', 'Hard', 'Good', 'Easy'] as const;

export type MistakeReplayGrade = (typeof MISTAKE_REPLAY_GRADES)[number];

export type MistakeReplayScheduleState = {
  repetitions: number;
  interval: number;
  easeFactor: number;
};

const QUALITY_BY_GRADE: Record<MistakeReplayGrade, number> = {
  Again: 0,
  Hard: 3,
  Good: 4,
  Easy: 5,
};

export function calculateMistakeReplaySchedule(
  grade: MistakeReplayGrade,
  previous: MistakeReplayScheduleState,
  now = Date.now()
) {
  const schedule = calculateSm2(
    QUALITY_BY_GRADE[grade],
    previous.repetitions,
    previous.interval,
    previous.easeFactor
  );
  return {
    ...schedule,
    reviewDueAt: now + schedule.interval * DAY_IN_MILLISECONDS,
  };
}
