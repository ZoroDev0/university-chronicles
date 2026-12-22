'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import {
  Users,
  Search,
  Mail,
  Phone,
  CheckCircle2,
} from 'lucide-react';

import { User, UserRole } from '../../lib/db/schema';

export function UsersManagementView() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/users')
      .then((res) => res.json())
      .then((data) => {
        if (data.users) setUsers(data.users);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'OWNER':
        return 'bg-purple-100 text-purple-900 border-purple-300';
      case 'OPERATIONS':
        return 'bg-blue-100 text-blue-900 border-blue-300';
      case 'SHOP_ADMIN':
      case 'SHOP_STAFF':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      case 'DRIVER':
        return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'FINANCE':
        return 'bg-slate-100 text-slate-800 border-slate-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  return (
    <div className="space-y-8 py-6">
      {/* 1. HEADER */}
      <div className="border-b-2 border-[#0E0F18] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-1">
            Access Control & Personnel
          </span>
          <h1 className="font-display font-black text-3xl sm:text-4xl text-[#0E0F18] tracking-tight">
            User Management & RBAC
          </h1>
          <p className="text-sm sm:text-base text-slate-600 font-normal mt-1">
            Role-based authorization across Executive, Operations Dispatch, Retail Showrooms, Driver Run-Sheet, and Finance.
          </p>
        </div>

        <div className="text-xs font-mono text-slate-500 font-bold">
          Strict Least-Privilege Scope Enforcement
        </div>
      </div>

      {/* 2. STATS */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 font-mono">
        <div className="p-4 bg-white border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.06)] space-y-1">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Users</span>
          <span className="font-display font-black text-2xl text-[#0E0F18] block">{users.length}</span>
          <span className="text-[10px] text-slate-500">Across 6 RBAC roles</span>
        </div>

        <div className="p-4 bg-white border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.06)] space-y-1">
          <span className="text-[10px] text-purple-700 uppercase font-bold block">Executive & Ops</span>
          <span className="font-display font-black text-2xl text-purple-900 block">
            {users.filter((u) => ['OWNER', 'OPERATIONS'].includes(u.role)).length}
          </span>
          <span className="text-[10px] text-slate-500">Full platform control</span>
        </div>

        <div className="p-4 bg-white border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.06)] space-y-1">
          <span className="text-[10px] text-emerald-700 uppercase font-bold block">Retail Partners</span>
          <span className="font-display font-black text-2xl text-emerald-900 block">
            {users.filter((u) => ['SHOP_ADMIN', 'SHOP_STAFF'].includes(u.role)).length}
          </span>
          <span className="text-[10px] text-slate-500">Shop-isolated portal</span>
        </div>

        <div className="p-4 bg-white border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.06)] space-y-1">
          <span className="text-[10px] text-amber-700 uppercase font-bold block">Delivery Drivers</span>
          <span className="font-display font-black text-2xl text-amber-900 block">
            {users.filter((u) => u.role === 'DRIVER').length}
          </span>
          <span className="text-[10px] text-slate-500">Mobile run-sheet crew</span>
        </div>

        <div className="p-4 bg-white border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.06)] space-y-1">
          <span className="text-[10px] text-slate-700 uppercase font-bold block">Finance & Audit</span>
          <span className="font-display font-black text-2xl text-slate-900 block">
            {users.filter((u) => u.role === 'FINANCE').length}
          </span>
          <span className="text-[10px] text-slate-500">Billing ledger access</span>
        </div>
      </div>

      {/* 3. FILTERS & SEARCH */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center text-xs font-mono">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-400 font-bold uppercase text-[10px] mr-1">ROLE:</span>
          {['ALL', 'OWNER', 'OPERATIONS', 'SHOP_ADMIN', 'DRIVER', 'FINANCE'].map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-2.5 py-1 text-[11px] font-bold border ${
                roleFilter === r
                  ? 'bg-[#0E0F18] text-white border-[#0E0F18]'
                  : 'bg-white text-slate-700 border-black/[0.1] hover:border-[#0E0F18]'
              }`}
            >
              {r.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search user, email, phone..."
            className="w-full pl-9 pr-3 py-1.5 bg-white border border-black/[0.15] text-xs font-medium outline-none"
          />
        </div>
      </div>

      {/* 4. USERS TABLE */}
      {loading ? (
        <div className="p-12 text-center border-2 border-[#0E0F18] bg-white flex flex-col items-center justify-center gap-3 shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          <Loader2 className="w-6 h-6 animate-spin text-[#0E0F18]" />
          <span className="text-xs font-mono font-bold text-slate-500 uppercase">Loading User Directory from Database...</span>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="p-12 text-center border-2 border-[#0E0F18] bg-white text-slate-400 font-mono text-xs shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          No users matched the active filters.
        </div>
      ) : (
      <div className="border-2 border-[#0E0F18] bg-white overflow-x-auto shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
        <table className="w-full text-left text-xs font-sans border-collapse">
          <thead>
            <tr className="border-b-2 border-[#0E0F18] bg-[#FAF9F5] font-mono text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="p-4">User Name</th>
              <th className="p-4">Email Address</th>
              <th className="p-4">Contact Phone</th>
              <th className="p-4">Assigned Role</th>
              <th className="p-4">Associated Entity</th>
              <th className="p-4">Access Status</th>
              <th className="p-4">Created Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.08]">
            {filteredUsers.map((u) => (
              <tr key={u.id} className="hover:bg-[#FAF9F5] transition-colors">
                <td className="p-4 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-[#0E0F18] text-white flex items-center justify-center font-bold text-xs shrink-0">
                      {u.name.slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <span className="font-bold text-[#0E0F18] block">{u.name}</span>
                      <span className="text-[10px] font-mono text-slate-400 block">{u.id}</span>
                    </div>
                  </div>
                </td>
                <td className="p-4 font-mono text-slate-700">
                  <a href={`mailto:${u.email}`} className="hover:underline flex items-center gap-1.5">
                    <Mail className="w-3 h-3 text-slate-400" />
                    <span>{u.email}</span>
                  </a>
                </td>
                <td className="p-4 font-mono text-slate-700">
                  <a href={`tel:${u.phone}`} className="hover:underline flex items-center gap-1.5">
                    <Phone className="w-3 h-3 text-slate-400" />
                    <span>{u.phone}</span>
                  </a>
                </td>
                <td className="p-4">
                  <span
                    className={`inline-block px-2.5 py-1 text-[10px] font-mono font-bold uppercase rounded border ${getRoleBadge(
                      u.role
                    )}`}
                  >
                    {u.role.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="p-4 font-mono text-slate-600">
                  {u.shopId ? (
                    <span className="font-semibold text-emerald-800">{u.shopId}</span>
                  ) : u.role === 'DRIVER' ? (
                    <span className="font-semibold text-amber-800">14-ft Container Fleet</span>
                  ) : (
                    <span className="text-slate-400">Central Hub</span>
                  )}
                </td>
                <td className="p-4">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold uppercase rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>ACTIVE</span>
                  </span>
                </td>
                <td className="p-4 font-mono text-slate-500">
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
    </div>
  );
}
