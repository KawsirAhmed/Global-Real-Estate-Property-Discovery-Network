'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { formatCurrency, getMonthName } from '@/lib/utils';
import {
  FileText, Plus, X, DollarSign, Upload,
  ChevronLeft, ChevronRight
} from 'lucide-react';

export default function SettlementsPage() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const [settlements, setSettlements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [showForm, setShowForm] = useState(false);
  const now = new Date();
  const [form, setForm] = useState({
    month: String(now.getMonth() + 1),
    year: String(now.getFullYear()),
    totalCollected: '',
    totalRemitted: '',
    utilityPayments: '',
    notes: '',
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace('/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) fetchSettlements();
  }, [isAuthenticated, page]);

  const fetchSettlements = async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      const { data } = await api.get(`/settlements?${params}`);
      setSettlements(data.settlements);
      setPagination(data.pagination);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/settlements', form);
      setForm({
        month: String(now.getMonth() + 1), year: String(now.getFullYear()),
        totalCollected: '', totalRemitted: '', utilityPayments: '', notes: '',
      });
      setShowForm(false);
      fetchSettlements();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to create settlement');
    }
  };

  if (authLoading) return null;

  const totalCollected = settlements.reduce((s, st) => s + (st.totalCollected || 0), 0);
  const totalRemitted = settlements.reduce((s, st) => s + (st.totalRemitted || 0), 0);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Settlements</h1>
            <p className="text-sm text-muted-foreground mt-1">Head Office bill settlement records (11th–15th monthly)</p>
          </div>
          <button onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-[#4F7C6A] transition-colors">
            <Plus className="h-4 w-4" /> New Settlement
          </button>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Records</p>
                <p className="mt-1 text-2xl font-semibold text-foreground">{pagination.total}</p>
              </div>
              <div className="rounded-lg p-2.5 bg-primary/10"><FileText className="h-5 w-5 text-primary" /></div>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Collected (page)</p>
                <p className="mt-1 text-2xl font-semibold text-foreground">{formatCurrency(totalCollected)}</p>
              </div>
              <div className="rounded-lg p-2.5 bg-success/10"><DollarSign className="h-5 w-5 text-success" /></div>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Remitted (page)</p>
                <p className="mt-1 text-2xl font-semibold text-foreground">{formatCurrency(totalRemitted)}</p>
              </div>
              <div className="rounded-lg p-2.5 bg-warning/10"><Upload className="h-5 w-5 text-warning" /></div>
            </div>
          </div>
        </div>

        {/* Create Form */}
        {showForm && (
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-foreground">Create Monthly Settlement</h3>
              <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Month *</label>
                <select value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary">
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>{getMonthName(i + 1)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Year *</label>
                <input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} required
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Total Collected (৳)</label>
                <input type="number" value={form.totalCollected} onChange={(e) => setForm({ ...form, totalCollected: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="0" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Total Remitted (৳)</label>
                <input type="number" value={form.totalRemitted} onChange={(e) => setForm({ ...form, totalRemitted: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="0" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Utility Payments (৳)</label>
                <input type="number" value={form.utilityPayments} onChange={(e) => setForm({ ...form, utilityPayments: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="0" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Notes</label>
                <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="Optional notes" />
              </div>
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                <button type="submit" className="rounded-lg bg-primary px-6 py-2 text-sm font-medium text-white hover:bg-[#4F7C6A]">Create Settlement</button>
              </div>
            </form>
          </div>
        )}

        {/* Table */}
        {loading ? (
          <div className="flex h-32 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>
        ) : (
          <div className="rounded-xl border border-border bg-white dark:bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Period</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Collected</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Remitted</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground hidden md:table-cell">Utility Payments</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground hidden md:table-cell">Balance</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground hidden lg:table-cell">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {settlements.map((s: any) => (
                    <tr key={s.id} className="border-b border-border/50 hover:bg-accent/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-foreground">{getMonthName(s.month)} {s.year}</td>
                      <td className="px-4 py-3 text-right font-medium text-success">{formatCurrency(s.totalCollected)}</td>
                      <td className="px-4 py-3 text-right font-medium text-foreground">{formatCurrency(s.totalRemitted)}</td>
                      <td className="px-4 py-3 text-right text-muted-foreground hidden md:table-cell">{formatCurrency(s.utilityPayments)}</td>
                      <td className="px-4 py-3 text-right font-medium hidden md:table-cell">
                        <span className={s.totalCollected - s.totalRemitted - s.utilityPayments >= 0 ? 'text-success' : 'text-danger'}>
                          {formatCurrency(s.totalCollected - s.totalRemitted - s.utilityPayments)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell">
                        <span className="text-xs line-clamp-1">{s.notes || '—'}</span>
                      </td>
                    </tr>
                  ))}
                  {settlements.length === 0 && (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-muted-foreground">No settlements found</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-border px-4 py-3">
                <p className="text-xs text-muted-foreground">Page {page} of {pagination.totalPages}</p>
                <div className="flex gap-1">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
                  <button onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))} disabled={page === pagination.totalPages}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
