import { Rating } from './rating/getRating';
import { getThemeTime } from '@/lib/store';
import { calculateSm2 } from '@/src/sm2-algorithm';

export { calculateSm2 } from '@/src/sm2-algorithm';

const MAX_CORRECT_TIME: number = 45;
const DELTA_SCALE_FACTOR: number = 6;
const DEFAULT_TIME: number = 60;

const scaleGlickoByTime = (r: number, t: number): number =>
  (1 + (DEFAULT_TIME - t) / MAX_CORRECT_TIME / DELTA_SCALE_FACTOR) * r;

const applySm2 = (elos: Map<string, Rating>): Map<string, number> => {
  const ratings = Array.from(elos.values(), (r) => r.rating);
  const min = Math.min(...ratings);
  const max = Math.max(...ratings);

  const result = new Map<string, number>();
  elos.forEach((v, k) => {
    const r = v.rating;
    const nb = v.numberOfResults;
    const normalised =
      max === min ? 3 : Math.round(((r - min) / (max - min)) * 5);
    result.set(k, 9 - calculateSm2(normalised, nb, 3, 2.5).interval);
  });
  return result;
};

const proportionallyRandomTheme = (elos: Map<string, number>): string => {
  const total = Array.from(elos.values()).reduce((acc, curr) => acc + curr, 0);
  const random = Math.floor(Math.random() * total);
  let sum = 0;
  let ans: string | undefined = undefined;
  elos.forEach((v, k) => {
    if (ans) {
      return;
    }
    sum += v;
    if (sum > random) {
      ans = k;
    }
  });
  if (!ans) {
    throw new Error('No theme found');
  }
  return ans!;
};

const sm2RandomThemeFromRatingMap = async (
  usernname: string,
  oldElos: Map<string, Rating>
): Promise<string> => {
  const result = new Map<string, Rating>();
  for (const [theme, v] of oldElos) {
    const time = await getThemeTime(usernname, theme);
    if (time !== undefined) {
      v.rating = scaleGlickoByTime(v.rating, Math.min(time, MAX_CORRECT_TIME));
    }
    result.set(theme, v);
  }
  return proportionallyRandomTheme(applySm2(result));
};

export default sm2RandomThemeFromRatingMap;
