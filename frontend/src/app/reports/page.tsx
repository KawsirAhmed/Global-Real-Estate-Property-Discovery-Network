'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { formatCurrency, getMonthName, getStatusColor, formatDate } from '@/lib/utils';
import {
  ChartNoAxesCombined, Building2, DollarSign, Home,
  Users, Wrench, TrendingUp, AlertTriangle, FileText
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line
} from 'recharts';

export default function ReportsPage() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const [dashData, setDashData] = useState<any>(null);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [settlements, setSettlements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace('/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) fetchData();
  }, [isAuthenticated]);

  const fetchData = async () => {
    try {
      const [dashRes, invRes, setRes] = await Promise.all([
        api.get('/dashboard'),
        api.get('/invoices?limit=100'),
        api.get('/settlements?limit=20'),
      ]);
      setDashData(dashRes.data);
      setInvoices(invRes.data.invoices);
      setSettlements(setRes.data.settlements);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  if (authLoading) return null;

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (!dashData) {
    return (
      <DashboardLayout>
        <div className="text-muted-foreground text-center py-12">Failed to load reports data</div>
      </DashboardLayout>
    );
  }

  const kpi = dashData.kpi;

  // Invoice status breakdown
  const statusBreakdown = invoices.reduce((acc: any, inv: any) => {
    acc[inv.status] = (acc[inv.status] || 0) + 1;
    return acc;
  }, {});

  const statusData = Object.entries(statusBreakdown).map(([name, value]) => ({
    name,
    value,
    color: name === 'PAID' ? '#4F8A68' : name === 'PARTIAL' ? '#C28A3D' : name === 'OVERDUE' ? '#C45C5C' : '#6B9A87',
  }));

  // Monthly revenue from invoices
  const monthlyRevenue: Record<string, { billed: number; collected: number }> = {};
  invoices.forEach((inv: any) => {
    const key = `${getMonthName(inv.month).slice(0, 3)} ${inv.year}`;
    if (!monthlyRevenue[key]) monthlyRevenue[key] = { billed: 0, collected: 0 };
    monthlyRevenue[key].billed += inv.totalAmount;
    monthlyRevenue[key].collected += inv.paidAmount;
  });
  const revenueChartData = Object.entries(monthlyRevenue).map(([month, d]) => ({
    month,
    billed: d.billed,
    collected: d.collected,
  }));

  // Building-wise collection (from invoice flat data)
  const buildingCollection: Record<string, { total: number; paid: number }> = {};
  invoices.forEach((inv: any) => {
    const bName = inv.flat?.building?.name || 'Unknown';
    if (!buildingCollection[bName]) buildingCollection[bName] = { total: 0, paid: 0 };
    buildingCollection[bName].total += inv.totalAmount;
    buildingCollection[bName].paid += inv.paidAmount;
  });
  const buildingChartData = Object.entries(buildingCollection).map(([name, d]) => ({
    name,
    total: d.total,
    paid: d.paid,
    rate: d.total > 0 ? Math.round((d.paid / d.total) * 100) : 0,
  }));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Reports & Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">Comprehensive financial and operational reporting</p>
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: 'Occupancy Rate', value: `${kpi.totalFlats > 0 ? Math.round((kpi.occupiedFlats / kpi.totalFlats) * 100) : 0}%`, icon: Home, color: 'text-primary', bg: 'bg-primary/10' },
            { label: 'Collection Rate', value: `${kpi.totalMonthlyBilled > 0 ? Math.round((kpi.monthlyIncome / kpi.totalMonthlyBilled) * 100) : 0}%`, icon: TrendingUp, color: 'text-success', bg: 'bg-success/10' },
            { label: 'Outstanding', value: formatCurrency(kpi.outstandingDues), icon: AlertTriangle, color: 'text-danger', bg: 'bg-danger/10' },
            { label: 'Active Tenants', value: kpi.activeTenants, icon: Users, color: 'text-primary', bg: 'bg-primary/10' },
          ].map((card) => (
            <div key={card.label} className="rounded-xl border border-border bg-white dark:bg-card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{card.label}</p>
                  <p className="mt-1 text-2xl font-semibold text-foreground">{card.value}</p>
                </div>
                <div className={`rounded-lg p-2.5 ${card.bg}`}><card.icon className={`h-5 w-5 ${card.color}`} /></div>
              </div>
            </div>
          ))}
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Revenue Chart */}
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5 lg:col-span-2">
            <h3 className="text-sm font-semibold text-foreground mb-4">Monthly Revenue vs Collection</h3>
            <div className="h-64">
              {revenueChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `৳${(v / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(value) => [`৳${Number(value).toLocaleString()}`, '']} />
                    <Bar dataKey="billed" fill="#6B9A87" name="Billed" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="collected" fill="#4F8A68" name="Collected" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No revenue data available</div>
              )}
            </div>
          </div>

          {/* Invoice Status Pie */}
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
            <h3 className="text-sm font-semibold text-foreground mb-4">Invoice Status Breakdown</h3>
            <div className="h-48">
              {statusData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={2} dataKey="value">
                      {statusData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No data</div>
              )}
            </div>
            <div className="flex flex-wrap justify-center gap-3 mt-2">
              {statusData.map((item: any) => (
                <div key={item.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  {item.name} ({item.value as number})
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Building-wise Collection */}
        <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">Building-wise Collection</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {buildingChartData.map((b) => (
              <div key={b.name} className="rounded-lg border border-border/50 p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="rounded-lg p-2 bg-primary/10"><Building2 className="h-5 w-5 text-primary" /></div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{b.name}</p>
                    <p className="text-xs text-muted-foreground">{b.rate}% collection rate</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Billed</span>
                    <span className="font-medium text-foreground">{formatCurrency(b.total)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Collected</span>
                    <span className="font-medium text-success">{formatCurrency(b.paid)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Outstanding</span>
                    <span className="font-medium text-danger">{formatCurrency(b.total - b.paid)}</span>
                  </div>
                  {/* Progress bar */}
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${b.rate}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Overdue Summary + Payroll */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Overdue Summary */}
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
            <h3 className="text-sm font-semibold text-foreground mb-4">Overdue Invoices</h3>
            <div className="space-y-2">
              {dashData.pendingDues?.filter((d: any) => d.status === 'OVERDUE').slice(0, 6).map((due: any) => (
                <div key={due.id} className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-danger/10 text-xs font-semibold text-danger">
                      {due.flat?.flatNumber}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{due.tenant?.user?.name}</p>
                      <p className="text-xs text-muted-foreground">{due.invoiceNumber}</p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-danger">{formatCurrency(due.totalAmount - due.paidAmount)}</span>
                </div>
              ))}
              {dashData.pendingDues?.filter((d: any) => d.status === 'OVERDUE').length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No overdue invoices 🎉</p>
              )}
            </div>
          </div>

          {/* Key Metrics */}
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
            <h3 className="text-sm font-semibold text-foreground mb-4">Operational Summary</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Total Buildings', value: kpi.totalBuildings, icon: Building2 },
                { label: 'Total Flats', value: kpi.totalFlats, icon: Home },
                { label: 'Occupied', value: kpi.occupiedFlats, icon: Users },
                { label: 'Vacant / To-Let', value: `${kpi.vacantFlats} / ${kpi.toLet}`, icon: Home },
                { label: 'Pending Tickets', value: kpi.pendingTickets, icon: Wrench },
                { label: 'Employees', value: kpi.totalEmployees, icon: Users },
                { label: 'Monthly Income', value: formatCurrency(kpi.monthlyIncome), icon: DollarSign },
                { label: 'Overdue Invoices', value: kpi.overdueInvoices, icon: AlertTriangle },
              ].map((metric) => (
                <div key={metric.label} className="rounded-lg border border-border/50 p-3 flex items-center gap-3">
                  <metric.icon className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground">{metric.label}</p>
                    <p className="text-sm font-semibold text-foreground">{metric.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
