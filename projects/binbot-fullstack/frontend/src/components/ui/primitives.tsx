import React from 'react'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Card({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        'rounded-lg border border-[#232936] bg-[#12151B] shadow-sm',
        className
      )}
    >
      {children}
    </div>
  )
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#232936] px-4 py-3">
      <div>
        <h3 className="text-sm font-semibold tracking-wide text-slate-100">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

export function Badge({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px] font-medium',
        className
      )}
    >
      {children}
    </span>
  )
}

export function Button({
  children,
  variant = 'secondary',
  size = 'md',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'warning' | 'ghost'
  size?: 'sm' | 'md'
}) {
  const variants = {
    primary:
      'bg-lime-400 text-slate-950 hover:bg-lime-300 border border-lime-400 font-semibold',
    secondary:
      'bg-[#1B202B] text-slate-100 hover:bg-[#232936] border border-[#2E3647]',
    danger:
      'bg-red-600/90 text-white hover:bg-red-500 border border-red-500 font-medium',
    warning:
      'bg-orange-500/90 text-slate-950 hover:bg-orange-400 border border-orange-400 font-semibold',
    ghost: 'bg-transparent text-slate-300 hover:bg-[#1B202B] border border-transparent',
  }
  const sizes = {
    sm: 'px-2.5 py-1 text-xs',
    md: 'px-3.5 py-1.5 text-xs',
  }
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-md transition-colors disabled:cursor-not-allowed disabled:opacity-45',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </button>
  )
}

export function StatCard({
  label,
  value,
  subtext,
  accent = 'default',
  icon,
}: {
  label: string
  value: string | number
  subtext?: string
  accent?: 'default' | 'lime' | 'blue' | 'orange' | 'red'
  icon?: React.ReactNode
}) {
  const accentColors = {
    default: 'text-slate-100',
    lime: 'text-lime-400',
    blue: 'text-sky-400',
    orange: 'text-orange-400',
    red: 'text-red-400',
  }
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
          {label}
        </span>
        {icon && <span className="text-slate-500">{icon}</span>}
      </div>
      <div className={cn('mt-2 font-mono text-2xl font-bold tracking-tight', accentColors[accent])}>
        {value}
      </div>
      {subtext && <div className="mt-1 text-xs text-slate-400">{subtext}</div>}
    </Card>
  )
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  variant?: 'danger' | 'warning' | 'primary'
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-lg border border-[#2E3647] bg-[#12151B] p-5 shadow-2xl">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-orange-400" />
          <div>
            <h4 className="text-sm font-semibold text-slate-100">{title}</h4>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{description}</p>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
          <Button variant={variant} onClick={onConfirm} disabled={loading}>
            {loading ? 'Processing...' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: { type: 'success' | 'error' | 'info'; message: string } | null
  onDismiss: () => void
}) {
  if (!toast) return null
  const styles = {
    success: 'border-emerald-700 bg-emerald-950/90 text-emerald-200',
    error: 'border-red-700 bg-red-950/90 text-red-200',
    info: 'border-sky-700 bg-sky-950/90 text-sky-200',
  }
  const Icon = toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? AlertTriangle : Info
  return (
    <div
      className={cn(
        'fixed bottom-4 right-4 z-50 flex max-w-md items-center gap-2.5 rounded-lg border px-4 py-3 text-xs shadow-xl',
        styles[toast.type]
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="flex-1 leading-snug">{toast.message}</span>
      <button onClick={onDismiss} className="opacity-70 hover:opacity-100" aria-label="Dismiss notification">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
