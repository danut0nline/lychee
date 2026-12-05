import { claimChesscomAutoSyncSession } from '@/src/chesscom/auto-sync';

describe('Chess.com automatic sync session gate', () => {
  it('starts once per signed-in user and browser session', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };

    expect(claimChesscomAutoSyncSession(storage, 'user-1')).toBe(true);
    expect(claimChesscomAutoSyncSession(storage, 'user-1')).toBe(false);
    expect(claimChesscomAutoSyncSession(storage, 'user-2')).toBe(true);
  });
});
