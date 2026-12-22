'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Bell, CheckCircle2, AlertCircle, Truck, Package, DollarSign } from 'lucide-react';


export function NotificationsView() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/notifications')
      .then((res) => res.json())
      .then((data) => {
        if (data.notifications) {
          setNotifications(data.notifications.map((n: any) => ({
            ...n,
            category: n.type || 'SYSTEM',
            timestamp: n.createdAt || new Date().toISOString(),
          })));
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-12 py-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="border-b-2 border-[#0E0F18] pb-6 flex items-end justify-between">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-1">
            Real-Time Telemetry & Alerts
          </span>
          <h1 className="font-display font-black text-4xl text-[#0E0F18] tracking-tight">
            Notifications
          </h1>
          <p className="text-base text-slate-600 font-normal mt-1">
            System dispatch alerts, milestone arrivals, and POD verification notices.
          </p>
        </div>

        <span className="text-xs font-mono font-bold text-slate-500">
          {notifications.length} Events Logged
        </span>
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="p-12 text-center border-2 border-[#0E0F18] bg-white flex flex-col items-center justify-center gap-3 shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          <Loader2 className="w-6 h-6 animate-spin text-[#0E0F18]" />
          <span className="text-xs font-mono font-bold text-slate-500 uppercase">Loading Notifications from Database...</span>
        </div>
      ) : notifications.length === 0 ? (
        <div className="p-12 text-center border-2 border-[#0E0F18] bg-white text-slate-400 font-mono text-xs shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          Zero unread notifications.
        </div>
      ) : (
      <div className="border-2 border-[#0E0F18] bg-white divide-y-2 divide-[#0E0F18] shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
        {notifications.map((notif) => (
          <div key={notif.id} className="p-6 sm:p-8 flex items-start gap-5">
            <div className="w-10 h-10 rounded-xl bg-[#FAF9F5] border border-black/[0.1] text-[#0E0F18] flex items-center justify-center font-bold shrink-0">
              {notif.category === 'ROUTE' && <Truck className="w-5 h-5 text-[#0E0F18]" />}
              {notif.category === 'ORDER' && <Package className="w-5 h-5 text-amber-700" />}
              {notif.category === 'POD' && <CheckCircle2 className="w-5 h-5 text-emerald-700" />}
              {notif.category === 'FINANCE' && <DollarSign className="w-5 h-5 text-purple-700" />}
              {notif.category === 'EXCEPTION' && <AlertCircle className="w-5 h-5 text-rose-700" />}
            </div>

            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-extrabold text-lg text-[#0E0F18]">
                  {notif.title}
                </h3>
                <span className="text-xs font-mono text-slate-400">
                  {new Date(notif.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <p className="text-sm text-slate-600 font-normal leading-relaxed">
                {notif.message}
              </p>
            </div>
          </div>
        ))}
      </div>
      )}
    </div>
  );
}
