import { SITE } from './site';

const WEEKDAY_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export interface ClockParts {
  /** 0 = Sunday … 6 = Saturday, in Laayoune local time. */
  day: number;
  minutes: number;
}

/** Language-neutral description of "what happens next"; the UI turns it into AR/FR copy. */
export type OpenState =
  | { kind: 'open'; until: string }
  | { kind: 'closing'; minutesLeft: number }
  | { kind: 'opens-today'; at: string }
  | { kind: 'opens-later'; day: number; tomorrow: boolean; at: string }
  | { kind: 'closed' };

export interface OpenStatus {
  isOpen: boolean;
  closingSoon: boolean;
  day: number;
  state: OpenState;
}

/** Current wall-clock time in Morocco (handles DST and Ramadan offsets via the tz database). */
export function getLocalClock(date = new Date()): ClockParts {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: SITE.hours.timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '0';
  const hour = Number(get('hour')) % 24;
  return { day: WEEKDAY_INDEX[get('weekday')] ?? 0, minutes: hour * 60 + Number(get('minute')) };
}

export const isOpenDay = (day: number) => !SITE.hours.closedDays.includes(day);

export function computeOpenStatus({ day, minutes }: ClockParts): OpenStatus {
  const { openMinutes, closeMinutes, openLabel, closeLabel } = SITE.hours;

  if (isOpenDay(day) && minutes >= openMinutes && minutes < closeMinutes) {
    const left = closeMinutes - minutes;
    const closingSoon = left <= 45;
    return {
      isOpen: true,
      closingSoon,
      day,
      state: closingSoon ? { kind: 'closing', minutesLeft: left } : { kind: 'open', until: closeLabel },
    };
  }

  if (isOpenDay(day) && minutes < openMinutes) {
    return { isOpen: false, closingSoon: false, day, state: { kind: 'opens-today', at: openLabel } };
  }

  for (let offset = 1; offset <= 7; offset++) {
    const next = (day + offset) % 7;
    if (isOpenDay(next)) {
      return { isOpen: false, closingSoon: false, day, state: { kind: 'opens-later', day: next, tomorrow: offset === 1, at: openLabel } };
    }
  }
  return { isOpen: false, closingSoon: false, day, state: { kind: 'closed' } };
}

/** Week laid out Monday → Sunday, the way it reads on a Moroccan menu board. `hours` is null on closed days. */
export const WEEK_SCHEDULE = [1, 2, 3, 4, 5, 6, 0].map((day) => ({
  day,
  hours: isOpenDay(day) ? `${SITE.hours.openLabel} – ${SITE.hours.closeLabel}` : null,
  open: isOpenDay(day),
}));
