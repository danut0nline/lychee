import type { Metadata } from 'next';
import { Azeret_Mono, Inter } from 'next/font/google';
import './globals.css';
import './(styles)/chessground.css';
import './(styles)/cg-board.css';
import './(styles)/cg-pieces.css';
import { ThemeProvider } from '@/components/ui/theme-provider';
import NavbarWrapper from '@/components/ui/navbar-wrapper';
import { redirect } from 'next/navigation';
import { Analytics } from '@vercel/analytics/next';
import { validateRequest } from '@/lib/auth';
import {
  getChesscomJobAnalysisStats,
  getChesscomUsername,
  listChesscomImportJobs,
} from '@/lib/store';
import ChesscomAutoSync from '@/app/chesscom/auto-sync';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const azeret_mono = Azeret_Mono({
  subsets: ['latin'],
  variable: '--font-azeret-mono',
});

export const metadata: Metadata = {
  title: 'Lychee',
  description: 'Your chess puzzle trainer',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  if (process.env.REDIRECT) return redirect(process.env.REDIRECT);
  const { user } = await validateRequest();
  const [chesscomUsername, importJobs] = user
    ? await Promise.all([
        getChesscomUsername(user.id),
        listChesscomImportJobs(user.id),
      ])
    : [null, []];
  const autoSyncJobs = user
    ? await Promise.all(
        importJobs
          .filter(
            (job) =>
              job.status !== 'completed' || job.analysisStatus !== 'completed'
          )
          .map(async (job) => {
            const stats = await getChesscomJobAnalysisStats(user.id, job.id);
            return {
              id: job.id,
              status: job.status,
              analysisStatus:
                stats.totalPositions > 0 &&
                stats.processedPositions === stats.totalPositions &&
                stats.failureCount === 0
                  ? 'completed'
                  : stats.failureCount > 0
                    ? 'paused'
                    : job.analysisStatus,
              totalPositions: stats.totalPositions,
              processedPositions: stats.processedPositions,
              importedGames: job.importedGames,
              totalGames: job.totalGames,
              candidateCount: stats.candidateCount,
              skippedCount: job.skippedCount,
              failureCount: stats.failureCount,
            };
          })
      )
    : [];
  return (
    <html lang='en'>
      <body className={`${inter.variable} ${azeret_mono.variable} font-sans`}>
        <ThemeProvider
          attribute='class'
          defaultTheme='system'
          enableSystem
          disableTransitionOnChange
        >
          <NavbarWrapper />
          {user && (
            <ChesscomAutoSync
              userId={user.id}
              username={chesscomUsername ?? null}
              initialJobs={autoSyncJobs}
            />
          )}
          {children}
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
