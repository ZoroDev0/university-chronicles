'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { FurniRouteProvider } from '../context/FurniRouteContext';
import { AuthProvider } from '../lib/auth/session';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class SafeErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('SafeErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 max-w-lg mx-auto my-12 bg-white border-2 border-slate-900 shadow-[6px_6px_0px_rgba(0,0,0,1)] text-[#12151A] font-sans">
          <h2 className="text-xl font-black text-rose-600 mb-2">FurniRoute App Recovery</h2>
          <p className="text-sm text-slate-600 mb-4">
            A temporary client rendering error occurred: {this.state.error?.message}
          </p>
          <button
            onClick={() => {
              if (typeof window !== 'undefined') {
                localStorage.removeItem('furniroute_auth_user');
                window.location.reload();
              }
            }}
            className="px-4 py-2 bg-[#0E0F18] text-white text-xs font-bold uppercase tracking-wider"
          >
            Clear Cache & Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SafeErrorBoundary>
      <FurniRouteProvider>
        <AuthProvider>
          {children}
        </AuthProvider>
      </FurniRouteProvider>
    </SafeErrorBoundary>
  );
}

