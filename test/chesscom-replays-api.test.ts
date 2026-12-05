import { NextRequest } from 'next/server';
import { validateRequest } from '@/lib/auth';
import { dbConnect } from '@/lib/db';
import {
  findNextChesscomMistakeReplay,
  submitChesscomMistakeReplayReview,
} from '@/lib/store';
import { GET } from '@/app/api/chesscom/replays/next/route';
import { POST } from '@/app/api/chesscom/replays/review/route';

jest.mock('@/lib/auth', () => ({ validateRequest: jest.fn() }));
jest.mock('@/lib/db', () => ({ dbConnect: jest.fn() }));
jest.mock('@/lib/store', () => ({
  findNextChesscomMistakeReplay: jest.fn(),
  submitChesscomMistakeReplayReview: jest.fn(),
}));

const validateMock = jest.mocked(validateRequest);
const connectMock = jest.mocked(dbConnect);
const findNextMock = jest.mocked(findNextChesscomMistakeReplay);
const submitMock = jest.mocked(submitChesscomMistakeReplayReview);

describe('Chess.com mistake replay API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    connectMock.mockResolvedValue(undefined);
  });

  it('requires an authenticated user to load replays', async () => {
    validateMock.mockResolvedValue({ user: null, session: null });

    const response = await GET();

    expect(response.status).toBe(401);
    expect(findNextMock).not.toHaveBeenCalled();
  });

  it('loads the next replay for the authenticated account', async () => {
    validateMock.mockResolvedValue({
      user: { id: 'owner', username: 'owner' },
      session: {} as never,
    });
    findNextMock.mockResolvedValue({
      id: 'mistake-1',
      fen: 'start',
      solutionLine: 'e2e4',
      sourceGameUrl: 'https://www.chess.com/game/live/1',
      sourceUsername: 'owner',
      playedAt: 1,
      ply: 1,
      playedMove: 'd2d4',
      bestMove: 'e2e4',
      severity: 'mistake',
      lossCentipawns: 150,
      isMateLoss: false,
      isScheduled: false,
      reviewDueAt: null,
    });

    const response = await GET();

    expect(findNextMock).toHaveBeenCalledWith('owner');
    expect(await response.json()).toMatchObject({
      replay: { id: 'mistake-1', severity: 'mistake' },
    });
  });

  it('rejects invalid review grades without saving them', async () => {
    validateMock.mockResolvedValue({
      user: { id: 'owner', username: 'owner' },
      session: {} as never,
    });
    const request = new NextRequest(
      'http://localhost/api/chesscom/replays/review',
      {
        method: 'POST',
        body: JSON.stringify({ replayId: 'mistake-1', grade: 'Perfect' }),
      }
    );

    const response = await POST(request);

    expect(response.status).toBe(400);
    expect(submitMock).not.toHaveBeenCalled();
  });

  it('saves a grade under the authenticated account, not a client owner id', async () => {
    validateMock.mockResolvedValue({
      user: { id: 'owner', username: 'owner' },
      session: {} as never,
    });
    submitMock.mockResolvedValue({
      replayId: 'mistake-1',
      lastGrade: 'Good',
      repetitions: 1,
      interval: 1,
      easeFactor: 2.5,
      reviewDueAt: 86_400_000,
    });
    const request = new NextRequest(
      'http://localhost/api/chesscom/replays/review',
      {
        method: 'POST',
        body: JSON.stringify({
          replayId: 'mistake-1',
          grade: 'Good',
          userId: 'attacker',
        }),
      }
    );

    const response = await POST(request);

    expect(submitMock).toHaveBeenCalledWith('owner', 'mistake-1', 'Good');
    expect(response.status).toBe(200);
  });
});
