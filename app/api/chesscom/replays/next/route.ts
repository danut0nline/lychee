import { NextResponse } from 'next/server';
import { validateRequest } from '@/lib/auth';
import { dbConnect } from '@/lib/db';
import { findNextChesscomMistakeReplay } from '@/lib/store';

export async function GET() {
  await dbConnect();
  const { user } = await validateRequest();
  if (!user) {
    return NextResponse.json(
      { error: 'Sign in to review game mistakes.' },
      { status: 401 }
    );
  }

  const replay = await findNextChesscomMistakeReplay(user.id);
  return NextResponse.json(
    { replay: replay ?? null },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
