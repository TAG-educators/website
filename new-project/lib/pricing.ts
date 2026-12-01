import type { Course } from '@/lib/courses';

// A sub-level without its own price (cart label "A2 Level — Math P3") is
// charged at this share of its level's price.
export const SUBJECT_PRICE_RATIO = 0.4;

export const SUBJECT_SEPARATOR = ' — ';

type Price = { price: number; originalPrice: number };
type Priced = Pick<Course, 'price' | 'originalPrice' | 'levelPrices' | 'subLevelPrices'>;

// A level without its own price falls back to the course's default price.
export function levelPriceFor(course: Priced, level: string): Price {
  const own = course.levelPrices?.[level];
  if (own && own.price > 0) return { price: own.price, originalPrice: own.originalPrice };
  return { price: course.price, originalPrice: course.originalPrice };
}

export function subLevelPriceFor(course: Priced, level: string, subLevel: string): Price {
  const own = course.subLevelPrices?.[level]?.[subLevel];
  if (own && own.price > 0) return { price: own.price, originalPrice: own.originalPrice };
  const lp = levelPriceFor(course, level);
  return {
    price: Math.round(lp.price * SUBJECT_PRICE_RATIO),
    originalPrice: Math.round(lp.originalPrice * SUBJECT_PRICE_RATIO),
  };
}

export function selectionPricePKR(course: Priced, selectedLevel: string): number {
  const [level, ...rest] = selectedLevel.split(SUBJECT_SEPARATOR);
  return rest.length > 0
    ? subLevelPriceFor(course, level, rest.join(SUBJECT_SEPARATOR)).price
    : levelPriceFor(course, level).price;
}
