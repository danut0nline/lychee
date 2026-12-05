import {
  calculateMistakeReplaySchedule,
  type MistakeReplayGrade,
} from '@/src/chesscom/replay-schedule';

const DAY = 24 * 60 * 60 * 1000;

describe('Chess.com mistake replay scheduling', () => {
  it.each([
    ['Again', 0, 0, 2.5, 1, 0, 2.5],
    ['Hard', 3, 0, 2.5, 1, 1, 2.36],
    ['Good', 4, 0, 2.5, 1, 1, 2.5],
    ['Easy', 5, 0, 2.5, 1, 1, 2.6],
    ['Good', 4, 1, 2.5, 6, 2, 2.5],
  ] as const)(
    'schedules %s using the existing SM-2 intervals',
    (
      grade,
      _quality,
      repetitions,
      easeFactor,
      expectedInterval,
      expectedReps,
      expectedEase
    ) => {
      const now = 1_700_000_000_000;
      const schedule = calculateMistakeReplaySchedule(
        grade as MistakeReplayGrade,
        { repetitions, interval: repetitions > 0 ? 1 : 0, easeFactor },
        now
      );

      expect(schedule).toEqual({
        repetitions: expectedReps,
        interval: expectedInterval,
        easeFactor: expectedEase,
        reviewDueAt: now + expectedInterval * DAY,
      });
    }
  );
});
