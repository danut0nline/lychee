'use client';

import { Chess, type Square } from 'chess.js';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import ChessboardWrapped from '@/components/puzzle-ui/chessboard-wrapped';
import { Button } from '@/components/ui/button';
import {
  MISTAKE_REPLAY_GRADES,
  type MistakeReplayGrade,
} from '@/src/chesscom/replay-schedule';
import { isCorrectReplayMove } from '@/src/chesscom/replay-attempt';
import type { ChesscomMistakeReplay } from '@/lib/store';

type Replay = ChesscomMistakeReplay;

const uciToSan = (fen: string, moves: string): string => {
  const game = new Chess(fen);
  const sans: string[] = [];
  for (const move of moves.split(/\s+/).filter(Boolean)) {
    try {
      const applied = game.move({
        from: move.slice(0, 2) as Square,
        to: move.slice(2, 4) as Square,
        ...(move[4] ? { promotion: move[4] } : {}),
      });
      if (!applied) break;
      sans.push(applied.san);
    } catch {
      break;
    }
  }
  return sans.join(' ');
};

function moveToUci(move: { from: string; to: string; promotion?: string }) {
  return `${move.from}${move.to}${move.promotion ?? ''}`;
}

export default function MistakeReplayMode() {
  const [replay, setReplay] = useState<Replay>();
  const [fen, setFen] = useState('');
  const [attemptedMove, setAttemptedMove] = useState('');
  const [attemptFeedback, setAttemptFeedback] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadNextReplay = useCallback(async () => {
    setLoading(true);
    setError('');
    setMessage('');
    setAttemptedMove('');
    setAttemptFeedback('');
    setRevealed(false);
    try {
      const response = await fetch('/api/chesscom/replays/next', {
        cache: 'no-store',
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? 'Could not load a mistake replay.');
      }
      const next = (result.replay as Replay | null) ?? undefined;
      setReplay(next);
      setFen(next?.fen ?? '');
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not load a mistake replay.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNextReplay();
  }, [loadNextReplay]);

  const engineLine = useMemo(
    () => (replay ? uciToSan(replay.fen, replay.solutionLine) : ''),
    [replay]
  );
  const playedMoveSan = useMemo(
    () => (replay ? uciToSan(replay.fen, replay.playedMove) : ''),
    [replay]
  );
  const engineMoveSan = useMemo(
    () => (replay ? uciToSan(replay.fen, replay.bestMove) : ''),
    [replay]
  );
  const makeAttempt = (from: Square, to: Square, promotion?: string) => {
    if (!replay || revealed) return;
    const game = new Chess(fen);
    try {
      const move = game.move({ from, to, promotion });
      if (!move) return;
      const attempt = moveToUci(move);
      if (!isCorrectReplayMove(attempt, replay.bestMove)) {
        setFen(replay.fen);
        setAttemptFeedback('Not quite—try another move.');
        return;
      }
      setAttemptedMove(attempt);
      setFen(game.fen());
      setAttemptFeedback('Correct. Now review the game move and engine line.');
      setRevealed(true);
    } catch {
      // Illegal moves are ignored by chess.js and the board remains unchanged.
    }
  };

  const submitGrade = async (grade: MistakeReplayGrade) => {
    if (!replay || !revealed) return;
    setSubmitting(true);
    setError('');
    try {
      const response = await fetch('/api/chesscom/replays/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ replayId: replay.id, grade }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? 'Replay rating could not be saved.');
      }
      await loadNextReplay();
      setMessage(
        `Scheduled again in ${result.interval} day${result.interval === 1 ? '' : 's'}.`
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Replay rating could not be saved.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !replay) {
    return (
      <p className='py-12 text-center text-muted-foreground'>
        Loading mistake replays…
      </p>
    );
  }

  if (!replay) {
    return (
      <section className='mx-auto max-w-xl space-y-4 rounded-lg border p-8 text-center'>
        <h2 className='text-xl font-semibold'>
          {error ? 'Could not load mistake replays' : 'No replays ready'}
        </h2>
        <p className='text-muted-foreground'>
          {error ||
            'There are no unseen mistakes or scheduled replays due right now. New game mistakes will appear after automatic game analysis.'}
        </p>
        {message && (
          <p role='status' className='text-sm text-muted-foreground'>
            {message}
          </p>
        )}
        {error ? (
          <Button type='button' onClick={() => void loadNextReplay()}>
            Try again
          </Button>
        ) : (
          <Link href='/chesscom'>
            <Button variant='outline'>View game sync progress</Button>
          </Link>
        )}
      </section>
    );
  }

  return (
    <section className='space-y-6'>
      {message && (
        <p role='status' className='text-center text-sm text-muted-foreground'>
          {message}
        </p>
      )}
      {error && (
        <p role='alert' className='text-center text-sm text-destructive'>
          {error}
        </p>
      )}
      <div className='flex flex-wrap items-center justify-center gap-2'>
        <span className='rounded-md border px-3 py-1 text-sm font-semibold'>
          {replay.severity === 'blunder' ? 'Blunder' : 'Mistake'}
        </span>
        <span className='text-sm text-muted-foreground'>
          {replay.isMateLoss ? 'Mate loss' : `${replay.lossCentipawns} cp loss`}
        </span>
        {replay.isScheduled && (
          <span className='text-sm text-muted-foreground'>
            Scheduled replay
          </span>
        )}
      </div>
      <div className='flex flex-col items-center gap-4 md:flex-row md:items-start md:justify-center'>
        <div className='w-full max-w-xl'>
          <ChessboardWrapped
            side={replay.fen.split(' ')[1] === 'w' ? 'w' : 'b'}
            fen={fen}
            interactive={!revealed}
            updateGame={makeAttempt}
          />
        </div>
        <div className='w-full max-w-sm space-y-4 rounded-lg border p-5'>
          <h2 className='text-xl font-semibold'>
            {revealed ? 'Review the move' : 'Find a better move'}
          </h2>
          <p className='text-sm text-muted-foreground'>
            Replay the position before your move. Try the move you would play
            now; then compare it with your game and Stockfish’s line.
          </p>
          {!revealed ? (
            attemptFeedback && (
              <p role='status' className='text-sm font-medium'>
                {attemptFeedback}
              </p>
            )
          ) : (
            <div className='space-y-3 rounded-md bg-muted p-3 text-sm'>
              {attemptFeedback && (
                <p role='status' className='font-medium'>
                  {attemptFeedback}
                </p>
              )}
              {attemptedMove && (
                <p>
                  Your move:{' '}
                  <strong>{uciToSan(replay.fen, attemptedMove)}</strong>
                </p>
              )}
              <p>
                You played:{' '}
                <strong>{playedMoveSan || replay.playedMove}</strong>
              </p>
              <p>
                Engine move: <strong>{engineMoveSan || replay.bestMove}</strong>
              </p>
              <p>
                Engine line: <strong>{engineLine || 'Unavailable'}</strong>
              </p>
            </div>
          )}
          {revealed && (
            <div className='space-y-2'>
              <p className='text-sm font-medium'>How well did you recall it?</p>
              <div className='grid grid-cols-2 gap-2'>
                {MISTAKE_REPLAY_GRADES.map((grade) => (
                  <Button
                    key={grade}
                    type='button'
                    variant='outline'
                    disabled={submitting}
                    onClick={() => void submitGrade(grade)}
                  >
                    {grade}
                  </Button>
                ))}
              </div>
            </div>
          )}
          <Link
            href={replay.sourceGameUrl}
            target='_blank'
            rel='noreferrer'
            className='block text-sm underline underline-offset-4'
          >
            View game on Chess.com
          </Link>
        </div>
      </div>
    </section>
  );
}
