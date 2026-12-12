import { Pipe, PipeTransform } from '@angular/core';

/** 169 -> "2h 49m" */
@Pipe({ name: 'runtime' })
export class RuntimePipe implements PipeTransform {
  transform(minutes: number | null | undefined): string {
    if (!minutes || minutes <= 0) return '';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h ${m.toString().padStart(2, '0')}m` : `${m}m`;
  }
}

/** Seconds -> "1:02:03" / "4:05" */
@Pipe({ name: 'clock' })
export class ClockPipe implements PipeTransform {
  transform(seconds: number | null | undefined): string {
    return formatClock(seconds ?? 0);
  }
}

export function formatClock(total: number): string {
  if (!Number.isFinite(total) || total < 0) total = 0;
  const s = Math.floor(total % 60);
  const m = Math.floor((total / 60) % 60);
  const h = Math.floor(total / 3600);
  const mm = h > 0 ? m.toString().padStart(2, '0') : m.toString();
  return `${h > 0 ? h + ':' : ''}${mm}:${s.toString().padStart(2, '0')}`;
}

/** ISO date -> "3 hours ago" */
@Pipe({ name: 'timeAgo' })
export class TimeAgoPipe implements PipeTransform {
  transform(iso: string | null | undefined): string {
    if (!iso) return '';
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    const units: [number, string][] = [
      [60, 'second'], [60, 'minute'], [24, 'hour'], [7, 'day'], [4.35, 'week'], [12, 'month'], [Infinity, 'year'],
    ];
    let value = Math.max(diff, 0);
    for (const [size, name] of units) {
      if (value < size) {
        const n = Math.floor(value);
        return n <= 0 && name === 'second' ? 'just now' : `${n} ${name}${n === 1 ? '' : 's'} ago`;
      }
      value /= size;
    }
    return '';
  }
}
