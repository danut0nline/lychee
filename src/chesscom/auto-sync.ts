export type SessionStorageLike = Pick<Storage, 'getItem' | 'setItem'>;

const SESSION_KEY_PREFIX = 'lychee:chesscom-auto-sync:';

export function claimChesscomAutoSyncSession(
  storage: SessionStorageLike,
  userId: string
): boolean {
  const key = `${SESSION_KEY_PREFIX}${userId}`;
  if (storage.getItem(key)) return false;
  storage.setItem(key, 'started');
  return true;
}
