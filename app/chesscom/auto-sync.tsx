'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import AnalysisControls from './analysis-controls';
import { claimChesscomAutoSyncSession } from '@/src/chesscom/auto-sync';

type Job = {
  id: string;
  status: string;
  analysisStatus: string;
  totalPositions: number;
  processedPositions: number;
  importedGames: number;
  totalGames: number;
  candidateCount: number;
  skippedCount: number;
  failureCount: number;
};

type Props = {
  userId: string;
  username: string | null;
  initialJobs: Job[];
};

type JobStatus = Job & { candidateCount?: number };

async function getJobStatus(jobId: string): Promise<JobStatus | undefined> {
  const response = await fetch(`/api/chesscom/import/${jobId}`, {
    cache: 'no-store',
  });
  if (!response.ok) return undefined;
  return (await response.json()) as JobStatus;
}

export default function ChesscomAutoSync({
  userId,
  username,
  initialJobs,
}: Props) {
  const pathname = usePathname();
  const [analysisJobs, setAnalysisJobs] = useState<JobStatus[]>([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [started, setStarted] = useState(false);
  const initialJobIds = useMemo(
    () =>
      initialJobs
        .filter(
          (job) =>
            job.status !== 'completed' || job.analysisStatus !== 'completed'
        )
        .map((job) => job.id),
    [initialJobs]
  );

  const refreshJob = useCallback(async (jobId: string) => {
    const job = await getJobStatus(jobId);
    if (!job) return;
    setAnalysisJobs((current) => [
      job,
      ...current.filter((existing) => existing.id !== jobId),
    ]);
  }, []);

  useEffect(() => {
    if (!username && initialJobIds.length === 0) return;
    let shouldSync = false;
    if (username) {
      try {
        shouldSync = claimChesscomAutoSyncSession(
          window.sessionStorage,
          userId
        );
      } catch {
        shouldSync = false;
      }
    }

    let cancelled = false;
    const run = async () => {
      setStarted(true);
      setStatus(
        shouldSync && username
          ? 'Syncing recent Chess.com games…'
          : initialJobIds.length > 0
            ? 'Resuming saved Chess.com analysis…'
            : 'Game sync already ran this app session.'
      );
      setError('');
      const jobIds = [...initialJobIds];
      if (shouldSync && username) {
        try {
          const importResponse = await fetch('/api/chesscom/import', {
            method: 'POST',
          });
          const importResult = await importResponse.json();
          if (typeof importResult.jobId === 'string') {
            jobIds.unshift(importResult.jobId);
          }
          if (!importResponse.ok && !importResult.jobId) {
            throw new Error(importResult.error ?? 'Chess.com sync failed.');
          }
        } catch (cause) {
          setError(
            cause instanceof Error ? cause.message : 'Chess.com sync failed.'
          );
        }
      }

      const uniqueJobIds = Array.from(new Set(jobIds));
      for (const jobId of uniqueJobIds) {
        if (cancelled) return;
        try {
          let job = await getJobStatus(jobId);
          if (!job) continue;

          if (job.status !== 'completed') {
            const resumeResponse = await fetch(
              `/api/chesscom/import/${jobId}`,
              { method: 'POST' }
            );
            if (resumeResponse.ok) {
              job = (await getJobStatus(jobId)) ?? job;
            } else {
              const resumeResult = await resumeResponse.json();
              if (resumeResponse.status !== 409) {
                throw new Error(
                  resumeResult.error ?? 'Game import could not resume.'
                );
              }
            }
          }

          if (
            ['completed', 'partial', 'paused'].includes(job.status) &&
            (job.totalPositions === 0 || job.analysisStatus !== 'completed')
          ) {
            const prepareResponse = await fetch(
              `/api/chesscom/import/${jobId}/prepare`,
              { method: 'POST' }
            );
            if (prepareResponse.ok) {
              job = (await getJobStatus(jobId)) ?? job;
            } else if (prepareResponse.status !== 409) {
              const prepareResult = await prepareResponse.json();
              throw new Error(
                prepareResult.error ?? 'Game positions could not be prepared.'
              );
            }
          }

          if (!cancelled && job.totalPositions > 0) {
            setAnalysisJobs((current) => [
              job!,
              ...current.filter((existing) => existing.id !== jobId),
            ]);
          }
        } catch (cause) {
          setError(
            cause instanceof Error
              ? cause.message
              : 'Game analysis could not resume.'
          );
        }
      }

      if (!cancelled) {
        setStatus(
          shouldSync
            ? 'Automatic sync started for this app session.'
            : 'Saved game analysis is up to date.'
        );
      }
    };
    void run();

    return () => {
      cancelled = true;
    };
  }, [initialJobIds, username, userId]);

  if (!started) return null;

  return (
    <section
      aria-live='polite'
      hidden={pathname !== '/'}
      className='w-full space-y-3 rounded-lg border p-4'
    >
      <div>
        <p className='font-medium'>Chess.com games</p>
        <p className='text-sm text-muted-foreground'>
          Sync starts automatically once each app session. Browser analysis
          pauses when Lychee closes and resumes the next time you open it.
        </p>
        {status && <p className='mt-2 text-sm'>{status}</p>}
        {error && (
          <p role='alert' className='mt-2 text-sm text-destructive'>
            {error}
          </p>
        )}
      </div>
      {analysisJobs.map((job) => (
        <div key={job.id} className='space-y-2 border-t pt-3'>
          <p className='text-sm text-muted-foreground'>
            {job.importedGames}/{job.totalGames} games synced ·{' '}
            {job.processedPositions}/{job.totalPositions} positions analyzed ·{' '}
            {job.candidateCount} mistakes found · {job.skippedCount} skipped
          </p>
          <AnalysisControls
            jobId={job.id}
            totalPositions={job.totalPositions}
            analysisStatus={job.analysisStatus}
            failureCount={job.failureCount}
            onUpdated={() => refreshJob(job.id)}
            autoStart
          />
        </div>
      ))}
    </section>
  );
}
