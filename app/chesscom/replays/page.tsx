import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { validateRequest } from '@/lib/auth';
import MistakeReplayMode from './replay-mode';

export const dynamic = 'force-dynamic';

export default async function ChesscomMistakeReplaysPage() {
  const { user } = await validateRequest();
  if (!user) redirect('/unauthorized');

  return (
    <main className='mx-auto min-h-svh w-full max-w-5xl px-4 py-8'>
      <header className='mb-4 flex flex-wrap items-center justify-between gap-3'>
        <div>
          <h1 className='text-3xl font-extrabold tracking-tight'>
            Mistake Replays
          </h1>
          <p className='text-sm text-muted-foreground'>
            Review mistakes from your Chess.com games with spaced repetition.
          </p>
        </div>
        <Link href='/chesscom'>
          <Button variant='outline'>My Games</Button>
        </Link>
      </header>
      <MistakeReplayMode />
    </main>
  );
}
