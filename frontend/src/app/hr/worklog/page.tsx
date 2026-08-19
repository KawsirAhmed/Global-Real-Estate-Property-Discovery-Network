'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { formatDate } from '@/lib/utils';
import {
  ClipboardList, Plus, X, Wrench, Clock,
  ChevronLeft, ChevronRight
} from 'lucide-react';

export default function WorkLogPage() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ description: '', ticketId: '', date: new Date().toISOString().split('T')[0], hoursWorked: '' });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace('/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) fetchLogs();
  }, [isAuthenticated, page]);

  const fetchLogs = async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      const { data } = await api.get(`/work-logs?${params}`);
      setLogs(data.workLogs);
      setPagination(data.pagination);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/work-logs', {
        description: form.description,
        ticketId: form.ticketId || undefined,
        date: form.date,
        hoursWorked: form.hoursWorked || undefined,
      });
      setForm({ description: '', ticketId: '', date: new Date().toISOString().split('T')[0], hoursWorked: '' });
      setShowForm(false);
      fetchLogs();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to create work log');
    }
  };

  if (authLoading) return null;

  const totalHours = logs.reduce((s, l) => s + (l.hoursWorked || 0), 0);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Work Log</h1>
            <p className="text-sm text-muted-foreground mt-1">Record daily work activities and task completion</p>
          </div>
          <button onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-[#4F7C6A] transition-colors">
            <Plus className="h-4 w-4" /> Add Entry
          </button>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Entries</p>
                <p className="mt-1 text-2xl font-semibold text-foreground">{pagination.total}</p>
              </div>
              <div className="rounded-lg p-2.5 bg-primary/10"><ClipboardList className="h-5 w-5 text-primary" /></div>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Hours Logged (page)</p>
                <p className="mt-1 text-2xl font-semibold text-foreground">{totalHours.toFixed(1)}h</p>
              </div>
              <div className="rounded-lg p-2.5 bg-success/10"><Clock className="h-5 w-5 text-success" /></div>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Linked Tickets</p>
                <p className="mt-1 text-2xl font-semibold text-foreground">{logs.filter(l => l.ticket).length}</p>
              </div>
              <div className="rounded-lg p-2.5 bg-warning/10"><Wrench className="h-5 w-5 text-warning" /></div>
            </div>
          </div>
        </div>

        {/* Add Form */}
        {showForm && (
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-foreground">New Work Log Entry</h3>
              <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-foreground mb-1">Description *</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required rows={2}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary resize-none" placeholder="What did you work on today?" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Date</label>
                <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Hours</label>
                  <input type="number" step="0.5" value={form.hoursWorked} onChange={(e) => setForm({ ...form, hoursWorked: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="e.g. 4" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Ticket ID</label>
                  <input type="number" value={form.ticketId} onChange={(e) => setForm({ ...form, ticketId: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="Optional" />
                </div>
              </div>
              <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                <button type="submit" className="rounded-lg bg-primary px-6 py-2 text-sm font-medium text-white hover:bg-[#4F7C6A]">Save Entry</button>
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
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Date</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground hidden md:table-cell">Employee</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Description</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Hours</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground hidden lg:table-cell">Ticket</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log: any) => (
                    <tr key={log.id} className="border-b border-border/50 hover:bg-accent/30 transition-colors">
                      <td className="px-4 py-3 text-foreground text-xs font-medium">{formatDate(log.date)}</td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <p className="text-foreground">{log.employee?.user?.name}</p>
                      </td>
                      <td className="px-4 py-3 text-foreground">
                        <p className="line-clamp-2 text-sm">{log.description}</p>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-foreground">
                        {log.hoursWorked ? `${log.hoursWorked}h` : '—'}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        {log.ticket ? (
                          <span className="rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-primary/10 text-primary">
                            #{log.ticket.id} — {log.ticket.category}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {logs.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">No work log entries found</td></tr>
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
