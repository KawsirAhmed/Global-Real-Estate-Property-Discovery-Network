'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { getStatusColor, formatDate } from '@/lib/utils';
import { Wrench, Plus, Search } from 'lucide-react';

export default function MaintenancePage() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const [tickets, setTickets] = useState<any[]>([]);
  const [workers, setWorkers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ category: 'PLUMBING', description: '', priority: 'MEDIUM' });
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace('/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchTickets();
      if (['OWNER', 'MANAGER'].includes(user?.role || '')) fetchWorkers();
    }
  }, [isAuthenticated, statusFilter]);

  const fetchTickets = async () => {
    try {
      const params = statusFilter ? `?status=${statusFilter}` : '';
      const { data } = await api.get(`/maintenance${params}`);
      setTickets(data.tickets);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const fetchWorkers = async () => {
    try {
      const { data } = await api.get('/users?role=WORKER');
      setWorkers(data.users);
    } catch (e) { console.error(e); }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/maintenance', form);
      setForm({ category: 'PLUMBING', description: '', priority: 'MEDIUM' });
      setShowForm(false);
      fetchTickets();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to create ticket');
    }
  };

  const handleAssign = async (ticketId: number, workerId: string) => {
    try {
      await api.patch(`/maintenance/${ticketId}/assign`, { workerId });
      fetchTickets();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to assign');
    }
  };

  const handleStatusUpdate = async (ticketId: number, status: string, notes?: string) => {
    try {
      await api.patch(`/maintenance/${ticketId}/status`, { status, completionNotes: notes });
      fetchTickets();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to update');
    }
  };

  if (authLoading) return null;

  const canCreate = ['TENANT'].includes(user?.role || '');
  const isAdmin = ['OWNER', 'MANAGER'].includes(user?.role || '');
  const isWorker = user?.role === 'WORKER';

  const categories = ['PLUMBING', 'ELECTRICAL', 'CLEANING', 'CARPENTRY', 'PAINTING', 'AC_REPAIR', 'OTHER'];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">
              {isWorker ? 'My Tasks' : 'Maintenance'}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {canCreate ? 'Report issues and track repairs' : 'Manage maintenance requests'}
            </p>
          </div>
          {canCreate && (
            <button onClick={() => setShowForm(!showForm)}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-[#4F7C6A] transition-colors">
              <Plus className="h-4 w-4" /> Report Issue
            </button>
          )}
        </div>

        {/* Create Form (Tenant) */}
        {showForm && (
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5 animate-fade-in">
            <h3 className="text-sm font-semibold text-foreground mb-4">Report Maintenance Issue</h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary">
                    {categories.map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Priority</label>
                  <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary">
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required
                  rows={3} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary resize-none"
                  placeholder="Describe the issue in detail..." />
              </div>
              <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-[#4F7C6A]">
                Submit Report
              </button>
            </form>
          </div>
        )}

        {/* Status Filter */}
        <div className="flex gap-2 flex-wrap">
          {['', 'OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${statusFilter === s ? 'bg-primary text-white' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}>
              {s || 'All'}
            </button>
          ))}
        </div>

        {/* Tickets */}
        <div className="space-y-3">
          {loading ? (
            <div className="flex h-32 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>
          ) : tickets.length === 0 ? (
            <div className="rounded-xl border border-border bg-white dark:bg-card p-8 text-center text-muted-foreground">No tickets found</div>
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="rounded-xl border border-border bg-white dark:bg-card p-4 hover:border-primary/30 transition-colors">
                <div className="flex flex-col sm:flex-row items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-sm font-semibold text-foreground">{t.category.replace('_', ' ')}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${getStatusColor(t.status)}`}>{t.status}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${t.priority === 'URGENT' ? 'bg-danger/10 text-danger' : t.priority === 'HIGH' ? 'bg-warning/10 text-warning' : 'bg-muted text-muted-foreground'}`}>
                        {t.priority}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{t.description}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground flex-wrap">
                      <span>📍 {t.flat?.building?.name} — {t.flat?.flatNumber}</span>
                      {t.tenant?.user && <span>👤 {t.tenant.user.name}</span>}
                      {t.assignedWorker && <span>🔧 {t.assignedWorker.name}</span>}
                      <span>📅 {formatDate(t.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Manager: Assign worker */}
                    {isAdmin && t.status === 'OPEN' && (
                      <select
                        onChange={(e) => { if (e.target.value) handleAssign(t.id, e.target.value); }}
                        className="rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none"
                        defaultValue=""
                      >
                        <option value="" disabled>Assign worker</option>
                        {workers.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
                      </select>
                    )}

                    {/* Worker: Update status */}
                    {isWorker && ['ASSIGNED', 'IN_PROGRESS'].includes(t.status) && (
                      <div className="flex gap-1">
                        {t.status === 'ASSIGNED' && (
                          <button onClick={() => handleStatusUpdate(t.id, 'IN_PROGRESS')}
                            className="rounded-md bg-primary px-2.5 py-1.5 text-[10px] font-medium text-white hover:bg-[#4F7C6A]">
                            Start
                          </button>
                        )}
                        <button onClick={() => {
                          const notes = prompt('Completion notes:');
                          if (notes) handleStatusUpdate(t.id, 'RESOLVED', notes);
                        }}
                          className="rounded-md bg-success px-2.5 py-1.5 text-[10px] font-medium text-white hover:bg-success/90">
                          Resolve
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
