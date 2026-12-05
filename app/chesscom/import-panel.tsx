'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import DeleteGameDataButton from './delete-game-data-button';

type ImportJobSummary = {
  id: string;
  sourceUsername: string;
  status: string;
  analysisStatus: string;
  importedGames: number;
  totalGames: number;
  totalPositions: number;
  processedPositions: number;
  candidateCount: number;
  skippedCount: number;
  failureCount: number;
  error: string | null;
  createdAt: number;
};

type Props = {
  username: string | null;
  initialJobs: ImportJobSummary[];
};

export default function ChesscomImportPanel({ username, initialJobs }: Props) {
  const [jobs, setJobs] = useState(initialJobs);

  return (
    <section className='space-y-6 rounded-lg border p-6'>
      <div className='space-y-1'>
        <h2 className='text-xl font-semibold'>Configured public account</h2>
        {username ? (
          <p className='text-sm text-muted-foreground'>{username}</p>
        ) : (
          <p className='text-sm text-muted-foreground'>
            No Chess.com username is configured.
          </p>
        )}
      </div>
      {username ? (
        <>
          <Link href='/chesscom/puzzles'>
            <Button type='button' variant='outline'>
              Practice user games puzzles
            </Button>
          </Link>
          <Link href='/chesscom/replays'>
            <Button type='button'>Review game mistakes</Button>
          </Link>
          <p className='text-sm text-muted-foreground'>
            Recent games sync and analysis start automatically once per app
            session.
          </p>
        </>
      ) : (
        <Link href='/settings'>
          <Button type='button' variant='outline'>
            Configure a username
          </Button>
        </Link>
      )}
      <div className='space-y-3'>
        <h2 className='font-semibold'>Import history</h2>
        {jobs.length === 0 ? (
          <p className='text-sm text-muted-foreground'>No imports yet.</p>
        ) : (
          <ul className='space-y-3'>
            {jobs.map((job) => (
              <li key={job.id} className='space-y-2 rounded-md border p-4'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <p className='font-medium'>
                    {job.sourceUsername} · {job.status}
                  </p>
                  <p className='text-sm text-muted-foreground'>
                    {new Date(job.createdAt).toLocaleString()}
                  </p>
                </div>
                <p className='text-sm'>
                  Imported {job.importedGames} game(s)
                  {job.totalPositions > 0 &&
                    ` · ${job.processedPositions}/${job.totalPositions} positions analyzed`}
                  {` · ${job.candidateCount} candidate(s)`}
                  {` · ${job.skippedCount} skipped game(s)`}
                  {` · ${job.failureCount} failed position(s)`}
                </p>
                {job.error && (
                  <p className='text-sm text-destructive'>{job.error}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      {jobs.length > 0 && (
        <DeleteGameDataButton onDeleted={() => setJobs([])} />
      )}
    </section>
  );
}
