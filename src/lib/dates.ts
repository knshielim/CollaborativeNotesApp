import { differenceInCalendarDays, format, formatDistanceToNowStrict, parseISO } from 'date-fns';

export function relativeTime(iso: string, now: Date = new Date()): string {
  const d = parseISO(iso);
  const diffMs = now.getTime() - d.getTime();
  if (diffMs < 45_000) return 'just now';
  if (diffMs < 60 * 60_000) return `${Math.max(1, Math.round(diffMs / 60_000))}m ago`;
  const days = differenceInCalendarDays(now, d);
  if (days === 0) return `Today, ${format(d, 'h:mm a')}`;
  if (days === 1) return 'Yesterday';
  if (days < 7) return format(d, 'EEEE');
  if (d.getFullYear() === now.getFullYear()) return format(d, 'MMM d');
  return format(d, 'MMM d, yyyy');
}

export function updatedLabel(iso: string, now: Date = new Date()) {
  const r = relativeTime(iso, now);
  return /ago|just now/.test(r) ? `Updated ${r}` : r;
}

export function fromNow(iso: string) {
  return formatDistanceToNowStrict(parseISO(iso), { addSuffix: true });
}

export function greeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 5) return 'Burning the midnight oil';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function dayKey(date: Date = new Date()) {
  return format(date, 'yyyy-MM-dd');
}

export function friendlyDate(date: Date = new Date()) {
  return new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(date);
}

export function dailyTitle(key: string) {
  const d = parseISO(key);
  return new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(d);
}
