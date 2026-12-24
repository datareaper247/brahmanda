import { formatDay } from '../shared/clock';

/** Day 0 of the slider: the date Mars stands opposite the Sun. */
const OPPOSITION_DAY = Date.UTC(2027, 1, 19);

export const FIRST_DAY = -150;
export const LAST_DAY = 150;

export const dateOf = (day: number) => new Date(OPPOSITION_DAY + day * 86_400_000);
export const dayOf = (date: Date) => (date.getTime() - OPPOSITION_DAY) / 86_400_000;
export const formatDate = (day: number) => formatDay(dateOf(day));
