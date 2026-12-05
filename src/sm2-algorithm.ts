export type Sm2Response = {
  interval: number;
  repetitions: number;
  easeFactor: number;
};

export const calculateSm2 = (
  quality: number,
  repetitionsOriginal: number,
  previousInterval: number,
  previousEaseFactor: number
): Sm2Response => {
  let interval: number = 0;
  let easeFactor: number = 0;
  let repetitions: number = repetitionsOriginal;

  if (quality >= 3) {
    switch (repetitions) {
      case 0:
        interval = 1;
        break;
      case 1:
        interval = 6;
        break;
      default:
        interval = Math.round(previousInterval * previousEaseFactor);
    }

    repetitions += 1;
    easeFactor =
      previousEaseFactor +
      (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  } else {
    repetitions = 0;
    interval = 1;
    easeFactor = previousEaseFactor;
  }

  if (easeFactor < 1.3) {
    easeFactor = 1.3;
  }

  return { interval, repetitions, easeFactor };
};
