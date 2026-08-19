'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { formatDate, getStatusColor } from '@/lib/utils';
import {
  Users, Plus, Search, X, Eye, Phone, Mail,
  Building2, ChevronLeft, ChevronRight, Trash2
} from 'lucide-react';

export default function TenantsPage() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const [tenants, setTenants] = useState<any[]>([]);
  const [buildings, setBuildings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [buildingFilter, setBuildingFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState<any>(null);
  const [form, setForm] = useState({
    email: '', password: 'password123', name: '', phone: '', nid: '',
    dob: '', occupation: '', role: 'TENANT',
    buildingId: '', flatId: '', leaseStart: '', leaseEnd: '',
  });
  const [vacantFlats, setVacantFlats] = useState<any[]>([]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace('/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchTenants();
      fetchBuildings();
    }
  }, [isAuthenticated, search, buildingFilter, page]);

  // Fetch vacant flats when form building changes
  useEffect(() => {
    if (form.buildingId) {
      fetchVacantFlats(form.buildingId);
    } else {
      setVacantFlats([]);
      setForm(f => ({ ...f, flatId: '' }));
    }
  }, [form.buildingId]);

  const fetchTenants = async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (search) params.append('search', search);
      if (buildingFilter) params.append('buildingId', buildingFilter);
      const { data } = await api.get(`/tenants?${params}`);
      setTenants(data.tenants);
      setPagination(data.pagination);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const fetchBuildings = async () => {
    try {
      const { data } = await api.get('/buildings');
      setBuildings(data.buildings);
    } catch (e) { console.error(e); }
  };

  const fetchVacantFlats = async (bId: string) => {
    try {
      const { data } = await api.get(`/flats?buildingId=${bId}&status=VACANT&limit=100`);
      setVacantFlats(data.flats || []);
    } catch (e) { console.error(e); }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/users', form);
      setForm({ email: '', password: 'password123', name: '', phone: '', nid: '', dob: '', occupation: '', role: 'TENANT', buildingId: '', flatId: '', leaseStart: '', leaseEnd: '' });
      setShowForm(false);
      fetchTenants();
      fetchBuildings();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to create tenant');
    }
  };

  const viewDetail = async (tenantId: number) => {
    try {
      const { data } = await api.get(`/tenants/${tenantId}`);
      setShowDetail(data.tenant);
    } catch (e) { console.error(e); }
  };

  const deleteTenant = async (tenantId: number, tenantName: string) => {
    if (!confirm(`Are you sure you want to delete tenant "${tenantName}"? Their flat will be set to To-Let mode. This action cannot be undone.`)) return;
    try {
      await api.delete(`/tenants/${tenantId}`);
      fetchTenants();
      fetchBuildings();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to delete tenant');
    }
  };

  if (authLoading) return null;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Tenants</h1>
            <p className="text-sm text-muted-foreground mt-1">Manage tenant profiles and flat assignments</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-[#4F7C6A] transition-colors"
          >
            <Plus className="h-4 w-4" /> Add Tenant
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-border bg-white dark:bg-card px-3 py-2 flex-1 max-w-md">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by name, email, phone..."
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <select
            value={buildingFilter}
            onChange={(e) => { setBuildingFilter(e.target.value); setPage(1); }}
            className="rounded-lg border border-border bg-white dark:bg-card px-3 py-2 text-sm outline-none"
          >
            <option value="">All Buildings</option>
            {buildings.map((b: any) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>

        {/* Add Tenant Form */}
        {showForm && (
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-foreground">Register New Tenant</h3>
              <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              {/* Personal Info Row */}
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Personal Information</p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Full Name *</label>
                    <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="e.g. Aminul Islam" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Email *</label>
                    <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="tenant@email.com" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Phone</label>
                    <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="01XXXXXXXXX" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">NID</label>
                    <input value={form.nid} onChange={(e) => setForm({ ...form, nid: e.target.value })}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="National ID" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Date of Birth</label>
                    <input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Occupation</label>
                    <input value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="e.g. Engineer" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Password</label>
                    <input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
                  </div>
                </div>
              </div>

              {/* Flat & Lease Row */}
              <div className="border-t border-border pt-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Flat & Lease Assignment</p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Building *</label>
                    <select value={form.buildingId} onChange={(e) => setForm({ ...form, buildingId: e.target.value, flatId: '' })} required
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary">
                      <option value="">Select Building</option>
                      {buildings.map((b: any) => (
                        <option key={b.id} value={b.id}>{b.name} ({b.vacantFlats || 0} vacant)</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Flat *</label>
                    <select value={form.flatId} onChange={(e) => setForm({ ...form, flatId: e.target.value })} required
                      disabled={!form.buildingId}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed">
                      <option value="">{form.buildingId ? (vacantFlats.length > 0 ? 'Select Flat' : 'No vacant flats') : 'Select building first'}</option>
                      {vacantFlats.map((f: any) => (
                        <option key={f.id} value={f.id}>Flat {f.flatNumber} — Floor {f.floor} — ৳{f.baseRent?.toLocaleString()}/mo</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Lease Start *</label>
                    <input type="date" value={form.leaseStart} onChange={(e) => setForm({ ...form, leaseStart: e.target.value })} required
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Lease End *</label>
                    <input type="date" value={form.leaseEnd} onChange={(e) => setForm({ ...form, leaseEnd: e.target.value })} required
                      min={form.leaseStart || undefined}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button type="submit" className="rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-white hover:bg-[#4F7C6A] transition-colors">
                  Register Tenant
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Tenants Table */}
        {loading ? (
          <div className="flex h-32 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>
        ) : (
          <div className="rounded-xl border border-border bg-white dark:bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Tenant</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground hidden md:table-cell">Contact</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Flat</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground hidden lg:table-cell">Building</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground hidden lg:table-cell">Lease</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {tenants.map((t: any) => (
                    <tr key={t.id} className="border-b border-border/50 hover:bg-accent/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold">
                            {t.user?.name?.charAt(0) || 'T'}
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{t.user?.name}</p>
                            <p className="text-xs text-muted-foreground">{t.user?.occupation || '—'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <div className="space-y-0.5">
                          <p className="text-xs text-muted-foreground flex items-center gap-1"><Mail className="h-3 w-3" />{t.user?.email}</p>
                          {t.user?.phone && <p className="text-xs text-muted-foreground flex items-center gap-1"><Phone className="h-3 w-3" />{t.user.phone}</p>}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-foreground font-medium">{t.flat?.flatNumber || '—'}</span>
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        <span className="text-muted-foreground">{t.flat?.building?.name || '—'}</span>
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        <span className="text-xs text-muted-foreground">
                          {t.leaseStart ? `${formatDate(t.leaseStart)} — ${t.leaseEnd ? formatDate(t.leaseEnd) : 'ongoing'}` : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${t.isActive ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'}`}>
                          {t.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => viewDetail(t.id)}
                            className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">
                            <Eye className="h-4 w-4" />
                          </button>
                          <button onClick={() => deleteTenant(t.id, t.user?.name || 'Unknown')}
                            className="rounded-lg p-1.5 text-muted-foreground hover:bg-danger/10 hover:text-danger transition-colors">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {tenants.length === 0 && (
                    <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-muted-foreground">No tenants found</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-border px-4 py-3">
                <p className="text-xs text-muted-foreground">
                  Showing page {page} of {pagination.totalPages} ({pagination.total} total)
                </p>
                <div className="flex gap-1">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent disabled:opacity-40">
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))} disabled={page === pagination.totalPages}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent disabled:opacity-40">
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tenant Detail Modal */}
        {showDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm" onClick={() => setShowDetail(null)}>
            <div className="w-full max-w-2xl mx-4 max-h-[80vh] overflow-y-auto rounded-2xl border border-border bg-white dark:bg-card p-6 shadow-xl animate-fade-in" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-foreground">Tenant Details</h2>
                <button onClick={() => setShowDetail(null)} className="text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
              </div>

              {/* Profile */}
              <div className="flex items-center gap-4 mb-6">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary text-lg font-semibold">
                  {showDetail.user?.name?.charAt(0)}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{showDetail.user?.name}</h3>
                  <p className="text-sm text-muted-foreground">{showDetail.user?.email} • {showDetail.user?.phone || 'No phone'}</p>
                  <p className="text-xs text-muted-foreground">{showDetail.user?.occupation || 'No occupation'} {showDetail.user?.nid ? ` • NID: ${showDetail.user.nid}` : ''}</p>
                </div>
              </div>

              {/* Flat Info */}
              {showDetail.flat && (
                <div className="rounded-lg border border-border p-4 mb-4">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Flat Information</h4>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-muted-foreground">Flat:</span> <span className="font-medium text-foreground">{showDetail.flat.flatNumber}</span></div>
                    <div><span className="text-muted-foreground">Building:</span> <span className="font-medium text-foreground">{showDetail.flat.building?.name}</span></div>
                    <div><span className="text-muted-foreground">Floor:</span> <span className="font-medium text-foreground">{showDetail.flat.floor}</span></div>
                    <div><span className="text-muted-foreground">Rent:</span> <span className="font-medium text-foreground">৳{showDetail.flat.baseRent?.toLocaleString()}</span></div>
                  </div>
                </div>
              )}

              {/* Recent Invoices */}
              {showDetail.invoices?.length > 0 && (
                <div className="mb-4">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Recent Invoices</h4>
                  <div className="space-y-1.5">
                    {showDetail.invoices.slice(0, 5).map((inv: any) => (
                      <div key={inv.id} className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2">
                        <span className="text-sm text-foreground">{inv.invoiceNumber}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-foreground">৳{inv.totalAmount?.toLocaleString()}</span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${getStatusColor(inv.status)}`}>{inv.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Emergency Contact */}
              {showDetail.emergencyContact && (
                <div className="rounded-lg border border-border p-4">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Emergency Contact</h4>
                  <p className="text-sm text-foreground">{showDetail.emergencyContact} — {showDetail.emergencyPhone}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
