'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import {
  Users,
  ShieldCheck,
  Truck,
  Phone,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Search,
  Calendar,
} from 'lucide-react';

import { Driver } from '../../lib/db/schema';
import { formatDateIST } from '../../lib/services/time';

export function DriversManagementView() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'ON_DUTY' | 'IN_TRANSIT' | 'OFF_DUTY'>('ALL');
  const [search, setSearch] = useState('');
  const [attendance, setAttendance] = useState<Record<string, 'PRESENT' | 'ON_ROUTE' | 'LEAVE' | 'ABSENT'>>({});

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [driversRes, attRes] = await Promise.all([
          fetch('/api/drivers').then((r) => r.json()),
          fetch('/api/attendance').then((r) => r.json()),
        ]);

        if (driversRes.drivers) {
          setDrivers(driversRes.drivers.map((d: any) => ({
            ...d,
            rating: Number(d.rating || 4.9),
            deliveriesCompletedCount: Number(d.deliveriesCompletedCount || d.totalCompletedRoutes || 0),
          })));
        }

        if (attRes.attendance) {
          const map: Record<string, any> = {};
          attRes.attendance.forEach((a: any) => {
            map[a.driverId] = a.status;
          });
          setAttendance(map);
        }
      } catch (err) {
        console.error('Error loading drivers/attendance:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const toggleAttendance = async (driver: Driver, status: 'PRESENT' | 'ON_ROUTE' | 'LEAVE' | 'ABSENT') => {
    setAttendance((prev) => ({ ...prev, [driver.id]: status }));
    try {
      await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          driverId: driver.id,
          driverName: driver.name,
          status,
          vehicleId: driver.assignedVehicleId,
        }),
      });
    } catch (err) {
      console.error('Error saving attendance:', err);
    }
  };

  const filteredDrivers = drivers.filter((d) => {
    if (filter !== 'ALL' && d.status !== filter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        d.name.toLowerCase().includes(q) ||
        d.phone.includes(q) ||
        d.licenseNumber.toLowerCase().includes(q) ||
        (d.assignedVehicleCode && d.assignedVehicleCode.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const totalDrivers = drivers.length;
  const presentCount = Object.values(attendance).filter((s) => s === 'PRESENT' || s === 'ON_ROUTE').length;
  const onRouteCount = Object.values(attendance).filter((s) => s === 'ON_ROUTE').length;
  const absentCount = Object.values(attendance).filter((s) => s === 'ABSENT' || s === 'LEAVE').length;

  return (
    <div className="space-y-8 py-6">
      {/* 1. HEADER */}
      <div className="border-b-2 border-[#0E0F18] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-1">
            Certified Logistics Crew · White-Glove Handling
          </span>
          <h1 className="font-display font-black text-3xl sm:text-4xl text-[#0E0F18] tracking-tight">
            Drivers & Daily Attendance
          </h1>
          <p className="text-sm sm:text-base text-slate-600 font-normal mt-1">
            Manage certified two-man delivery crew, vehicle pairings, and shift presence.
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs">
          <div className="px-3 py-1.5 bg-white border border-black/[0.15] text-slate-700 flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>Shift Date: <strong>{formatDateIST(new Date())}</strong></span>
          </div>
        </div>
      </div>

      {/* 2. ATTENDANCE SUMMARY STATS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono">
        <div className="p-4 bg-white border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.06)] space-y-1">
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Roster</span>
          <span className="font-display font-black text-2xl text-[#0E0F18] block">{totalDrivers} Drivers</span>
          <span className="text-[10px] text-slate-500">Commercial Heavy-Vehicle</span>
        </div>

        <div className="p-4 bg-white border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.06)] space-y-1">
          <span className="text-[10px] uppercase font-bold text-emerald-700 block">Present Today</span>
          <span className="font-display font-black text-2xl text-emerald-800 block">{presentCount}</span>
          <span className="text-[10px] text-slate-500">{Math.round((presentCount / totalDrivers) * 100)}% shift reporting</span>
        </div>

        <div className="p-4 bg-white border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.06)] space-y-1">
          <span className="text-[10px] uppercase font-bold text-blue-700 block">On Highway Route</span>
          <span className="font-display font-black text-2xl text-blue-800 block">{onRouteCount}</span>
          <span className="text-[10px] text-slate-500">Active corridor milk-runs</span>
        </div>

        <div className="p-4 bg-white border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.06)] space-y-1">
          <span className="text-[10px] uppercase font-bold text-amber-700 block">Absent / Leave</span>
          <span className="font-display font-black text-2xl text-amber-800 block">{absentCount}</span>
          <span className="text-[10px] text-slate-500">Scheduled rest / relief</span>
        </div>
      </div>

      {/* 3. SEARCH & CONTROLS */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className="text-slate-400 font-bold uppercase text-[10px]">Filter:</span>
          {(['ALL', 'ON_DUTY', 'IN_TRANSIT', 'OFF_DUTY'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={`px-3 py-1.5 border font-bold ${
                filter === st
                  ? 'bg-[#0E0F18] text-white border-[#0E0F18]'
                  : 'bg-white text-slate-700 border-black/[0.1] hover:border-[#0E0F18]'
              }`}
            >
              {st.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search driver, phone, license..."
            className="w-full pl-9 pr-3 py-1.5 bg-white border border-black/[0.15] text-xs font-medium outline-none"
          />
        </div>
      </div>

      {/* 4. DRIVERS ROSTER TABLE */}
      {loading ? (
        <div className="p-12 text-center border-2 border-[#0E0F18] bg-white flex flex-col items-center justify-center gap-3 shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          <Loader2 className="w-6 h-6 animate-spin text-[#0E0F18]" />
          <span className="text-xs font-mono font-bold text-slate-500 uppercase">Loading Driver Roster from Neon Database...</span>
        </div>
      ) : filteredDrivers.length === 0 ? (
        <div className="p-12 text-center border-2 border-[#0E0F18] bg-white text-slate-400 font-mono text-xs shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          No drivers matched the active filters.
        </div>
      ) : (
      <div className="border-2 border-[#0E0F18] bg-white overflow-x-auto shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
        <table className="w-full text-left text-xs font-sans border-collapse">
          <thead>
            <tr className="border-b-2 border-[#0E0F18] bg-[#FAF9F5] font-mono text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="p-4">Driver Name & Roster</th>
              <th className="p-4">Contact Phone</th>
              <th className="p-4">Assigned Vehicle</th>
              <th className="p-4">Commercial License</th>
              <th className="p-4">Performance Rating</th>
              <th className="p-4">Total Deliveries</th>
              <th className="p-4">Duty Status</th>
              <th className="p-4">Today's Attendance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.08]">
            {filteredDrivers.map((driver) => {
              const driverAttendance = attendance[driver.id] || 'PRESENT';

              return (
                <tr key={driver.id} className="hover:bg-[#FAF9F5] transition-colors">
                  <td className="p-4 space-y-0.5">
                    <span className="font-display font-black text-sm text-[#0E0F18] block">
                      {driver.name}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 block">
                      {driver.id} · Two-man Crew Capable
                    </span>
                  </td>
                  <td className="p-4 font-mono font-medium text-slate-700">
                    <a href={`tel:${driver.phone}`} className="flex items-center gap-1.5 hover:underline">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <span>{driver.phone}</span>
                    </a>
                  </td>
                  <td className="p-4 font-mono">
                    {driver.assignedVehicleCode ? (
                      <span className="px-2 py-0.5 bg-[#0E0F18] text-white font-bold rounded text-[11px]">
                        {driver.assignedVehicleCode} (14 FT)
                      </span>
                    ) : (
                      <span className="text-slate-400 italic">Unassigned</span>
                    )}
                  </td>
                  <td className="p-4 font-mono text-xs text-slate-600">
                    {driver.licenseNumber}
                  </td>
                  <td className="p-4 font-mono font-bold text-[#0E0F18]">
                    ⭐ {driver.rating.toFixed(1)} / 5.0
                  </td>
                  <td className="p-4 font-mono font-bold text-[#0E0F18]">
                    {driver.deliveriesCompletedCount} deliveries
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-block px-2 py-0.5 text-[10px] font-mono font-bold uppercase rounded ${
                        driver.status === 'IN_TRANSIT'
                          ? 'bg-blue-100 text-blue-800'
                          : driver.status === 'ON_DUTY'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {driver.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="p-4">
                    <select
                      value={driverAttendance}
                      onChange={(e) =>
                        toggleAttendance(
                          driver,
                          e.target.value as 'PRESENT' | 'ON_ROUTE' | 'LEAVE' | 'ABSENT'
                        )
                      }
                      className={`px-2 py-1 text-xs font-mono font-bold border rounded outline-none ${
                        driverAttendance === 'ON_ROUTE'
                          ? 'bg-blue-50 text-blue-800 border-blue-300'
                          : driverAttendance === 'PRESENT'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : driverAttendance === 'LEAVE'
                          ? 'bg-amber-50 text-amber-800 border-amber-300'
                          : 'bg-rose-50 text-rose-800 border-rose-300'
                      }`}
                    >
                      <option value="PRESENT">✓ Present</option>
                      <option value="ON_ROUTE">🚚 On Route</option>
                      <option value="LEAVE">🌴 Leave</option>
                      <option value="ABSENT">✕ Absent</option>
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
    </div>
  );
}
