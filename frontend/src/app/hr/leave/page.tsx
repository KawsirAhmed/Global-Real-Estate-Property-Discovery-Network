'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { formatDate, getStatusColor } from '@/lib/utils';
import {
  ClipboardList, Plus, X, Check, XCircle,
  ChevronLeft, ChevronRight
} from 'lucide-react';

export default function LeavePage() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ type: 'CASUAL', startDate: '', endDate: '', reason: '' });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace('/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) fetchLeaves();
  }, [isAuthenticated, statusFilter, page]);

  const fetchLeaves = async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (statusFilter) params.append('status', statusFilter);
      const { data } = await api.get(`/leave?${params}`);
      setRequests(data.leaveRequests);
      setPagination(data.pagination);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/leave', form);
      setForm({ type: 'CASUAL', startDate: '', endDate: '', reason: '' });
      setShowForm(false);
      fetchLeaves();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to submit leave request');
    }
  };

  const handleAction = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    try {
      await api.patch(`/leave/${id}`, { status });
      fetchLeaves();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to update leave request');
    }
  };

  if (authLoading) return null;

  const canSubmitLeave = user?.role === 'WORKER' || user?.role === 'MANAGER';
  const canApprove = user?.role === 'OWNER' || user?.role === 'MANAGER';

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Leave Requests</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {canSubmitLeave ? 'Submit and track your leave requests' : 'Review and approve leave requests'}
            </p>
          </div>
          {canSubmitLeave && (
            <button onClick={() => setShowForm(!showForm)}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-[#4F7C6A] transition-colors">
              <Plus className="h-4 w-4" /> Request Leave
            </button>
          )}
        </div>

        {/* Status Filters */}
        <div className="flex gap-2 flex-wrap">
          {['', 'PENDING', 'APPROVED', 'REJECTED'].map((s) => (
            <button key={s} onClick={() => { setStatusFilter(s); setPage(1); }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === s ? 'bg-primary text-white' : 'bg-white dark:bg-card border border-border text-muted-foreground hover:text-foreground'
              }`}>
              {s || 'All'}
            </button>
          ))}
        </div>

        {/* Submit Form */}
        {showForm && (
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-foreground">New Leave Request</h3>
              <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Leave Type *</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary">
                  <option value="CASUAL">Casual Leave</option>
                  <option value="SICK">Sick Leave</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Start Date *</label>
                <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">End Date *</label>
                <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} required
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Reason</label>
                <div className="flex gap-2">
                  <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="Optional reason" />
                  <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-[#4F7C6A] shrink-0">Submit</button>
                </div>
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
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Employee</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Type</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Period</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground hidden md:table-cell">Reason</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                    {canApprove && <th className="px-4 py-3 text-right font-medium text-muted-foreground">Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {requests.map((req: any) => (
                    <tr key={req.id} className="border-b border-border/50 hover:bg-accent/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold">
                            {req.employee?.user?.name?.charAt(0)}
                          </div>
                          <p className="font-medium text-foreground">{req.employee?.user?.name}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          req.type === 'SICK' ? 'bg-danger/10 text-danger' : 'bg-primary/10 text-primary'
                        }`}>{req.type}</span>
                      </td>
                      <td className="px-4 py-3 text-foreground">
                        <span className="text-xs">{formatDate(req.startDate)} — {formatDate(req.endDate)}</span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">
                        <span className="text-xs line-clamp-1">{req.reason || '—'}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${getStatusColor(req.status)}`}>
                          {req.status}
                        </span>
                      </td>
                      {canApprove && (
                        <td className="px-4 py-3 text-right">
                          {req.status === 'PENDING' && (
                            <div className="flex justify-end gap-1">
                              <button onClick={() => handleAction(req.id, 'APPROVED')}
                                className="rounded-lg p-1.5 text-success hover:bg-success/10 transition-colors" title="Approve">
                                <Check className="h-4 w-4" />
                              </button>
                              <button onClick={() => handleAction(req.id, 'REJECTED')}
                                className="rounded-lg p-1.5 text-danger hover:bg-danger/10 transition-colors" title="Reject">
                                <XCircle className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                  {requests.length === 0 && (
                    <tr><td colSpan={canApprove ? 6 : 5} className="px-4 py-8 text-center text-sm text-muted-foreground">No leave requests found</td></tr>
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
