export function isCorrectReplayMove(
  attemptedMove: string,
  engineBestMove: string
): boolean {
  return Boolean(
    attemptedMove && engineBestMove && attemptedMove === engineBestMove
  );
}
