import { toMinutes } from './text.js';

export const WEEKDAYS = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];

export const WEEKDAYS_AR = [
  'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت',
];

/** The opening_hours row for a given weekday (0 = Sunday). */
export function hoursForDay(hours, weekday) {
  return hours.find((row) => Number(row.weekday) === Number(weekday)) || null;
}

/** "08:00 - 23:00" or "Closed". */
export function describeDay(row) {
  if (!row || row.closed) return 'Closed';
  return `${row.opens} - ${row.closes}`;
}

/**
 * Is the restaurant open at `now`?
 * Handles closing times after midnight, e.g. 18:00 - 02:00.
 */
export function isOpenNow(hours, now = new Date()) {
  const weekday = now.getDay();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const today = hoursForDay(hours, weekday);
  const yesterday = hoursForDay(hours, (weekday + 6) % 7);

  if (today && !today.closed) {
    const opens = toMinutes(today.opens);
    const closes = toMinutes(today.closes);
    if (opens !== null && closes !== null) {
      if (closes > opens && minutes >= opens && minutes < closes) return true;
      if (closes <= opens && minutes >= opens) return true; // runs past midnight
    }
  }

  // A shift that started yesterday and is still running.
  if (yesterday && !yesterday.closed) {
    const opens = toMinutes(yesterday.opens);
    const closes = toMinutes(yesterday.closes);
    if (opens !== null && closes !== null && closes <= opens && minutes < closes) return true;
  }

  return false;
}

/** Everything the API and the assistant need to talk about today. */
export function todaySummary(hours, now = new Date()) {
  const weekday = now.getDay();
  const row = hoursForDay(hours, weekday);
  return {
    weekday,
    dayName: WEEKDAYS[weekday],
    dayNameAr: WEEKDAYS_AR[weekday],
    opens: row && !row.closed ? row.opens : null,
    closes: row && !row.closed ? row.closes : null,
    closed: !row || Boolean(row.closed),
    openNow: isOpenNow(hours, now),
  };
}
