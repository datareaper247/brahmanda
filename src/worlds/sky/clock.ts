/** Kept apart from the model so that the page can show dates without loading an ephemeris. */
const DAY = 86_400_000;
const opened = Date.now();

export const daysFromNow = (days: number) => new Date(opened + days * DAY);

const day = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const time = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
});

export const formatDay = (date: Date) => day.format(date);
export const formatMoment = (date: Date) => `${day.format(date)}, ${time.format(date)} UTC`;
