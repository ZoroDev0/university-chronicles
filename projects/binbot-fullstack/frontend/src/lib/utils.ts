import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { Robot } from '@/types/binbot'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Visual conventions required by Section 5.B:
 * - Green: idle
 * - Blue: moving
 * - Purple: lifting or transporting (and delivering)
 * - Yellow: waiting for a reservation
 * - Red: fault or emergency stop
 * - Grey: offline
 */
export function getRobotVisualColor(robot: Robot): {
  hex: string
  badgeClass: string
  label: string
} {
  if (!robot.is_online) {
    return {
      hex: '#64748B',
      badgeClass: 'bg-slate-800 text-slate-300 border-slate-600',
      label: 'Offline',
    }
  }
  if (
    robot.status === 'Fault' ||
    robot.safety_interlock === 'STOPPED' ||
    robot.safety_interlock === 'STOP_REQUESTED'
  ) {
    return {
      hex: '#EF4444',
      badgeClass: 'bg-red-950/80 text-red-300 border-red-700',
      label: robot.status === 'Fault' ? 'Fault' : 'E-Stop',
    }
  }
  if (robot.waiting_for_segment_id) {
    return {
      hex: '#EAB308',
      badgeClass: 'bg-yellow-950/80 text-yellow-300 border-yellow-700',
      label: `Waiting (${robot.waiting_for_segment_id})`,
    }
  }
  if (robot.status === 'Moving' || robot.status === 'Assigned') {
    return {
      hex: '#38BDF8',
      badgeClass: 'bg-sky-950/80 text-sky-300 border-sky-700',
      label: robot.status,
    }
  }
  if (
    robot.status === 'Lifting' ||
    robot.status === 'Transporting' ||
    robot.status === 'Delivering'
  ) {
    return {
      hex: '#A855F7',
      badgeClass: 'bg-purple-950/80 text-purple-300 border-purple-700',
      label: robot.status,
    }
  }
  if (robot.status === 'Recovery') {
    return {
      hex: '#F97316',
      badgeClass: 'bg-orange-950/80 text-orange-300 border-orange-700',
      label: 'Recovery',
    }
  }
  return {
    hex: '#22C55E',
    badgeClass: 'bg-emerald-950/80 text-emerald-300 border-emerald-700',
    label: 'Idle',
  }
}

export function formatSimTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const hrs = Math.floor(s / 3600)
  const mins = Math.floor((s % 3600) / 60)
  const secs = s % 60
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function formatTimestamp(iso: string | null | undefined): string {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  } catch {
    return iso
  }
}
