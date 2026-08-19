'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Building2, Plus, Home } from 'lucide-react';

export default function BuildingsPage() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const [buildings, setBuildings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', address: '', totalFlats: '' });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace('/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) fetchBuildings();
  }, [isAuthenticated]);

  const fetchBuildings = async () => {
    try {
      const { data } = await api.get('/buildings');
      setBuildings(data.buildings);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/buildings', form);
      setForm({ name: '', address: '', totalFlats: '' });
      setShowForm(false);
      fetchBuildings();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to create building');
    }
  };

  if (authLoading) return null;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Buildings</h1>
            <p className="text-sm text-muted-foreground mt-1">Manage your residential properties</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-[#4F7C6A] transition-colors"
          >
            <Plus className="h-4 w-4" /> Add Building
          </button>
        </div>

        {/* Add Form */}
        {showForm && (
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5 animate-fade-in">
            <h3 className="text-sm font-semibold text-foreground mb-4">New Building</h3>
            <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="e.g. Al-Amin Tower" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Address</label>
                <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="Full address" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Total Flats</label>
                <div className="flex gap-2">
                  <input type="number" value={form.totalFlats} onChange={(e) => setForm({ ...form, totalFlats: e.target.value })} required
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="e.g. 30" />
                  <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-[#4F7C6A] shrink-0">Create</button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Building Cards */}
        {loading ? (
          <div className="flex h-32 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {buildings.map((b) => (
              <a
                key={b.id}
                href={`/buildings/${b.id}`}
                className="group rounded-xl border border-border bg-white dark:bg-card p-5 hover:border-primary/40 hover:shadow-sm transition-all"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
                    <Building2 className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors">{b.name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{b.address}</p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <div className="rounded-lg bg-muted/50 p-2 text-center">
                    <p className="text-lg font-semibold text-foreground">{b.totalFlats}</p>
                    <p className="text-[10px] text-muted-foreground">Total Flats</p>
                  </div>
                  <div className="rounded-lg bg-success/5 p-2 text-center">
                    <p className="text-lg font-semibold text-success">{b.occupiedFlats || 0}</p>
                    <p className="text-[10px] text-muted-foreground">Occupied</p>
                  </div>
                  <div className="rounded-lg bg-warning/5 p-2 text-center">
                    <p className="text-lg font-semibold text-warning">{b.totalFlats - (b.occupiedFlats || 0)}</p>
                    <p className="text-[10px] text-muted-foreground">Vacant</p>
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
