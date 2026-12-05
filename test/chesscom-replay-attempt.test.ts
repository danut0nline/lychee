import { isCorrectReplayMove } from '@/src/chesscom/replay-attempt';

describe('mistake replay move attempts', () => {
  it('accepts only the exact engine best move', () => {
    expect(isCorrectReplayMove('e2e4', 'e2e4')).toBe(true);
    expect(isCorrectReplayMove('d2d4', 'e2e4')).toBe(false);
    expect(isCorrectReplayMove('a7a8q', 'a7a8r')).toBe(false);
  });
});
