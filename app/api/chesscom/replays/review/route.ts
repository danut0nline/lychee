import { NextRequest, NextResponse } from 'next/server';
import { validateRequest } from '@/lib/auth';
import { dbConnect } from '@/lib/db';
import { submitChesscomMistakeReplayReview } from '@/lib/store';
import { MISTAKE_REPLAY_GRADES } from '@/src/chesscom/replay-schedule';

export async function POST(request: NextRequest) {
  await dbConnect();
  const { user } = await validateRequest();
  if (!user) {
    return NextResponse.json(
      { error: 'Sign in to save replay progress.' },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Send a valid replay review.' },
      { status: 400 }
    );
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json(
      { error: 'Send a valid replay review.' },
      { status: 400 }
    );
  }

  const { replayId, grade } = body as {
    replayId?: unknown;
    grade?: unknown;
  };
  if (
    typeof replayId !== 'string' ||
    !MISTAKE_REPLAY_GRADES.includes(
      grade as (typeof MISTAKE_REPLAY_GRADES)[number]
    )
  ) {
    return NextResponse.json(
      { error: 'Choose a replay and a valid review rating.' },
      { status: 400 }
    );
  }

  const result = await submitChesscomMistakeReplayReview(
    user.id,
    replayId,
    grade as (typeof MISTAKE_REPLAY_GRADES)[number]
  );
  if (!result) {
    return NextResponse.json(
      { error: 'This replay is not due or could not be found.' },
      { status: 409 }
    );
  }
  return NextResponse.json(result, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
