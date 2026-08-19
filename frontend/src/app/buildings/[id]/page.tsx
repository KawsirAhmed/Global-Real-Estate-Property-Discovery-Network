'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/api';
import { getStatusColor } from '@/lib/utils';
import {
  Building2, ArrowLeft, Home, User, Phone, MapPin, ChevronDown, Trash2, Edit2, Check, X
} from 'lucide-react';

export default function BuildingDetailPage() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const params = useParams();
  const buildingId = params?.id;

  const [building, setBuilding] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editingRentId, setEditingRentId] = useState<number | null>(null);
  const [rentValue, setRentValue] = useState<string>('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace('/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated && buildingId) {
      fetchBuilding();
    }
  }, [isAuthenticated, buildingId]);

  const fetchBuilding = async () => {
    try {
      const { data } = await api.get(`/buildings/${buildingId}`);
      setBuilding(data.building);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (flatId: number, newStatus: string) => {
    try {
      await api.patch(`/flats/${flatId}`, { status: newStatus });
      fetchBuilding();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to update flat status');
    }
  };

  const handleRentUpdate = async (flatId: number) => {
    try {
      await api.patch(`/flats/${flatId}`, { baseRent: parseInt(rentValue) || 0 });
      setEditingRentId(null);
      fetchBuilding();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to update rent');
    }
  };

  const deleteBuilding = async () => {
    if (!confirm(`Are you sure you want to delete "${building?.name}"? This will permanently delete ALL flats and tenants in this building. This action cannot be undone.`)) return;
    try {
      await api.delete(`/buildings/${buildingId}`);
      router.push('/buildings');
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to delete building');
    }
  };

  if (authLoading) return null;

  const flats = building?.flats || [];
  const occupiedCount = flats.filter((f: any) => f.status === 'OCCUPIED').length;
  const vacantCount = flats.filter((f: any) => f.status === 'VACANT').length;
  const toLet = flats.filter((f: any) => f.status === 'TO_LET').length;

  // Group flats by floor
  const floors = flats.reduce((acc: any, flat: any) => {
    const floor = flat.floor;
    if (!acc[floor]) acc[floor] = [];
    acc[floor].push(flat);
    return acc;
  }, {});
  const sortedFloors = Object.keys(floors).sort((a, b) => Number(a) - Number(b));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/buildings')}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-white dark:bg-card hover:bg-accent transition-colors"
            >
              <ArrowLeft className="h-4 w-4 text-muted-foreground" />
            </button>
            <div>
              <h1 className="text-2xl font-semibold text-foreground">
                {loading ? 'Loading...' : building?.name || 'Building'}
              </h1>
              {building && (
                <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                  <MapPin className="h-3.5 w-3.5" /> {building.address}
                </p>
              )}
            </div>
          </div>
          {building && (
            <button
              onClick={deleteBuilding}
              className="flex items-center gap-2 rounded-lg border border-danger/30 px-3 py-2 text-sm font-medium text-danger hover:bg-danger/10 transition-colors"
            >
              <Trash2 className="h-4 w-4" /> Delete Building
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : building ? (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="rounded-xl border border-border bg-white dark:bg-card p-4 text-center">
                <p className="text-2xl font-bold text-foreground">{flats.length}</p>
                <p className="text-xs text-muted-foreground mt-1">Total Flats</p>
              </div>
              <div className="rounded-xl border border-border bg-white dark:bg-card p-4 text-center">
                <p className="text-2xl font-bold text-success">{occupiedCount}</p>
                <p className="text-xs text-muted-foreground mt-1">Occupied</p>
              </div>
              <div className="rounded-xl border border-border bg-white dark:bg-card p-4 text-center">
                <p className="text-2xl font-bold text-muted-foreground">{vacantCount}</p>
                <p className="text-xs text-muted-foreground mt-1">Vacant</p>
              </div>
              <div className="rounded-xl border border-border bg-white dark:bg-card p-4 text-center">
                <p className="text-2xl font-bold text-warning">{toLet}</p>
                <p className="text-xs text-muted-foreground mt-1">To-Let</p>
              </div>
            </div>

            {/* Flats by Floor */}
            {sortedFloors.length > 0 ? (
              <div className="space-y-6">
                {sortedFloors.map((floor) => (
                  <div key={floor}>
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                      Floor {floor}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                      {floors[floor].map((flat: any) => {
                        const isOccupied = flat.status === 'OCCUPIED';
                        const activeTenant = flat.tenants?.find((t: any) => t.isActive);
                        return (
                          <div
                            key={flat.id}
                            className={`rounded-xl border p-4 transition-all ${
                              isOccupied
                                ? 'border-success/30 bg-success/5'
                                : flat.status === 'TO_LET'
                                ? 'border-warning/30 bg-warning/5'
                                : 'border-border bg-white dark:bg-card'
                            }`}
                          >
                            {/* Flat header */}
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2">
                                <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                                  isOccupied ? 'bg-success/10' : flat.status === 'TO_LET' ? 'bg-warning/10' : 'bg-muted/50'
                                }`}>
                                  <Home className={`h-4 w-4 ${
                                    isOccupied ? 'text-success' : flat.status === 'TO_LET' ? 'text-warning' : 'text-muted-foreground'
                                  }`} />
                                </div>
                                <div>
                                  <p className="text-sm font-semibold text-foreground">Flat {flat.flatNumber}</p>
                                  {editingRentId === flat.id ? (
                                    <div className="flex items-center gap-1 mt-0.5">
                                      <input
                                        type="number"
                                        value={rentValue}
                                        onChange={(e) => setRentValue(e.target.value)}
                                        className="w-16 rounded border border-border bg-background px-1 py-0.5 text-[11px] outline-none focus:border-primary"
                                        autoFocus
                                      />
                                      <button onClick={() => handleRentUpdate(flat.id)} className="text-success hover:bg-success/10 rounded p-0.5">
                                        <Check className="h-3 w-3" />
                                      </button>
                                      <button onClick={() => setEditingRentId(null)} className="text-danger hover:bg-danger/10 rounded p-0.5">
                                        <X className="h-3 w-3" />
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1 group/rent">
                                      <p className="text-[11px] text-muted-foreground">৳{flat.baseRent?.toLocaleString() || 0}/mo</p>
                                      <button
                                        onClick={() => {
                                          setEditingRentId(flat.id);
                                          setRentValue(flat.baseRent?.toString() || '');
                                        }}
                                        className="opacity-0 group-hover/rent:opacity-100 text-muted-foreground hover:text-primary transition-opacity"
                                      >
                                        <Edit2 className="h-3 w-3" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                              {/* Status dropdown — disabled for occupied flats with active tenant */}
                              {isOccupied && activeTenant ? (
                                <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${getStatusColor(flat.status)}`}>
                                  {flat.status}
                                </span>
                              ) : (
                                <div className="relative">
                                  <select
                                    value={flat.status}
                                    onChange={(e) => handleStatusChange(flat.id, e.target.value)}
                                    className={`appearance-none rounded-full pl-2.5 pr-6 py-0.5 text-[10px] font-semibold border-0 outline-none cursor-pointer ${getStatusColor(flat.status)}`}
                                  >
                                    <option value="VACANT">VACANT</option>
                                    <option value="TO_LET">TO_LET</option>
                                  </select>
                                  <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 h-3 w-3 pointer-events-none opacity-60" />
                                </div>
                              )}
                            </div>

                            {/* Tenant info or available */}
                            {isOccupied && activeTenant ? (
                              <div className="rounded-lg bg-white/60 dark:bg-card/60 border border-success/10 p-2.5">
                                <div className="flex items-center gap-2">
                                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary text-[11px] font-semibold shrink-0">
                                    {activeTenant.user?.name?.charAt(0) || 'T'}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-sm font-medium text-foreground truncate">{activeTenant.user?.name}</p>
                                    {activeTenant.user?.phone && (
                                      <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                                        <Phone className="h-3 w-3 shrink-0" />{activeTenant.user.phone}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="rounded-lg border border-dashed border-border p-2.5 text-center">
                                <p className="text-xs text-muted-foreground">
                                  {flat.status === 'TO_LET' ? '🏷️ Listed for rent' : '✅ Available'}
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-white dark:bg-card p-8 text-center">
                <Home className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No flats have been added to this building yet.</p>
                <p className="text-xs text-muted-foreground mt-1">Go to the Flats section to add flats.</p>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-xl border border-border bg-white dark:bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">Building not found.</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
