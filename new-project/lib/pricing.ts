import type { Course } from '@/lib/courses';

// A subject picked within a level (cart label "A2 Level — Physics") is priced
// at this share of that level's price.
export const SUBJECT_PRICE_RATIO = 0.4;

const SUBJECT_SEPARATOR = ' — ';

type Priced = Pick<Course, 'price' | 'originalPrice' | 'levelPrices'>;

// A level without its own price falls back to the course's default price.
export function levelPriceFor(course: Priced, level: string): { price: number; originalPrice: number } {
  const own = course.levelPrices?.[level];
  if (own && own.price > 0) return { price: own.price, originalPrice: own.originalPrice };
  return { price: course.price, originalPrice: course.originalPrice };
}

export function selectionPricePKR(course: Priced, selectedLevel: string): number {
  const [level] = selectedLevel.split(SUBJECT_SEPARATOR);
  const { price } = levelPriceFor(course, level);
  return selectedLevel.includes(SUBJECT_SEPARATOR) ? Math.round(price * SUBJECT_PRICE_RATIO) : price;
}
