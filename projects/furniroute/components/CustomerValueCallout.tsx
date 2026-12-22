import React from 'react';
import { Sparkles, TrendingUp, ShieldCheck, Zap } from 'lucide-react';

interface CustomerValueCalloutProps {
  headline: string;
  subtext: string;
  metric?: string;
  badge?: string;
  variant?: 'emerald' | 'blue' | 'amber' | 'purple';
}

export function CustomerValueCallout({
  headline,
  subtext,
  metric,
  badge = 'CUSTOMER & BUSINESS IMPACT',
  variant = 'emerald',
}: CustomerValueCalloutProps) {
  const styles = {
    emerald: {
      bg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200',
      badge: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
      icon: <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
      metricBg: 'bg-emerald-600 text-white',
    },
    blue: {
      bg: 'bg-blue-500/10 border-blue-500/30 text-blue-900 dark:text-blue-200',
      badge: 'bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-500/30',
      icon: <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
      metricBg: 'bg-blue-600 text-white',
    },
    amber: {
      bg: 'bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200',
      badge: 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30',
      icon: <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
      metricBg: 'bg-amber-600 text-white',
    },
    purple: {
      bg: 'bg-purple-500/10 border-purple-500/30 text-purple-900 dark:text-purple-200',
      badge: 'bg-purple-500/20 text-purple-700 dark:text-purple-300 border-purple-500/30',
      icon: <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-purple-400" />,
      metricBg: 'bg-purple-600 text-white',
    },
  }[variant];

  return (
    <div
      className={`rounded-xl border p-4 mb-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4 ${styles.bg}`}
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          {styles.icon}
          <span className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${styles.badge}`}>
            {badge}
          </span>
        </div>
        <h4 className="text-base font-bold tracking-tight">{headline}</h4>
        <p className="text-sm opacity-90 leading-relaxed max-w-3xl">{subtext}</p>
      </div>

      {metric && (
        <div className="shrink-0 flex items-center md:flex-col justify-between md:justify-center p-3 rounded-lg bg-white/70 dark:bg-slate-900/80 border border-black/5 dark:border-white/10 shadow-sm min-w-[140px]">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Economics</span>
          <span className="text-lg font-extrabold text-slate-900 dark:text-white">{metric}</span>
        </div>
      )}
    </div>
  );
}

