'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Truck, ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from '../../lib/auth/session';
import { UserRole } from '../../lib/db/schema';

export default function LoginPage() {
  const router = useRouter();
  const { login, loginAsRole } = useAuth();
  const [identifier, setIdentifier] = useState('ops@furniroute.local');
  const [password, setPassword] = useState('Furni@2026Ops');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const success = await login(identifier, password);
      if (success) {
        router.push('/app');
      } else {
        setError('Invalid username/email or password. Please verify credentials.');
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication error.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickRoleSelect = async (role: UserRole) => {
    setError(null);
    setIsSubmitting(true);
    try {
      const success = await loginAsRole(role);
      if (success) {
        router.push('/app');
      } else {
        setError('Could not authenticate role session.');
      }
    } catch (err: any) {
      setError('Role authentication error.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#12151A] flex flex-col justify-between selection:bg-[#0E0F18] selection:text-white font-sans">
      <header className="px-6 sm:px-12 py-8 flex items-center justify-between border-b border-black/[0.08]">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#0E0F18] text-white flex items-center justify-center font-bold text-sm">
            <Truck className="w-5 h-5 text-white" />
          </div>
          <span className="font-display font-black text-2xl tracking-tight text-[#0E0F18]">
            FurniRoute
          </span>
        </Link>
        <Link
          href="/"
          className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500 hover:text-[#0E0F18] transition-colors"
        >
          ← Return to Website
        </Link>
      </header>

      <main className="max-w-xl w-full mx-auto px-6 py-12 sm:py-16">
        <div className="bg-white border-2 border-[#0E0F18] p-8 sm:p-12 shadow-[8px_8px_0px_rgba(14,15,24,0.08)] space-y-8">
          <div className="space-y-2">
            <span className="text-[11px] font-mono uppercase tracking-widest text-slate-400 font-bold block">
              Authorized Dispatch Platform
            </span>
            <h1 className="font-display font-black text-3xl sm:text-4xl text-[#0E0F18] tracking-tight">
              Sign In to FurniRoute
            </h1>
            <p className="text-sm text-slate-600 font-normal">
              Enter your credentials or choose a pre-configured role to access the operational dispatch suite.
            </p>
          </div>

          {error && (
            <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500 block">
                Work Email / Username
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="ops@furniroute.local or operations"
                className="w-full px-4 py-3 bg-[#FAF9F5] border-2 border-black/[0.15] focus:border-[#0E0F18] outline-none text-sm font-medium text-[#12151A]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500">
                  Password
                </label>
                <span className="text-xs text-slate-400">Database Hashed (bcrypt)</span>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-4 py-3 bg-[#FAF9F5] border-2 border-black/[0.15] focus:border-[#0E0F18] outline-none text-sm font-medium text-[#12151A]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-[#0E0F18] text-white font-extrabold text-sm border-2 border-[#0E0F18] shadow-[4px_4px_0px_rgba(14,15,24,0.2)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                  <span>Verifying Session...</span>
                </>
              ) : (
                <>
                  <span>Authenticate Session</span>
                  <ArrowRight className="w-4 h-4 text-emerald-400" />
                </>
              )}
            </button>
          </form>

          <div className="pt-6 border-t-2 border-[#0E0F18] space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500">
                Quick Role-Based Evaluation
              </span>
              <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 border border-emerald-200 font-bold rounded">
                Database Verified
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { role: 'OPERATIONS', name: 'Priya (Operations Lead)', color: 'bg-emerald-50 hover:bg-emerald-100' },
                { role: 'OWNER', name: 'Vikram (Founder / CEO)', color: 'bg-slate-100 hover:bg-slate-200' },
                { role: 'SHOP_ADMIN', name: 'Rajesh (Royal Furniture)', color: 'bg-amber-50 hover:bg-amber-100' },
                { role: 'DRIVER', name: 'Sanjay (Lead Route Driver)', color: 'bg-blue-50 hover:bg-blue-100' },
                { role: 'FINANCE', name: 'Ananya (Finance Controller)', color: 'bg-purple-50 hover:bg-purple-100' },
              ].map((item) => (
                <button
                  key={item.role}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleQuickRoleSelect(item.role as UserRole)}
                  className={"p-3 text-left border border-black/[0.12] rounded transition-all hover:border-[#0E0F18] disabled:opacity-50 " + item.color}
                >
                  <span className="text-[10px] font-mono font-bold text-slate-500 block uppercase">
                    {item.role}
                  </span>
                  <span className="text-xs font-bold text-[#0E0F18] block truncate">
                    {item.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>

      <footer className="px-6 py-6 border-t border-black/[0.08] text-center text-xs text-slate-400 font-mono">
        FurniRoute Logistics Technologies · Neon PostgreSQL Authenticated Session Gateway
      </footer>
    </div>
  );
}
