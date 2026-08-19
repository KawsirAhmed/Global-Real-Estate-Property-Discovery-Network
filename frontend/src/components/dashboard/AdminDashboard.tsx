'use client';

import React, { useEffect, useState } from 'react';
import api from '@/lib/api';
import { formatCurrency, getStatusColor, formatDate } from '@/lib/utils';
import {
  Building2, Home, DollarSign, AlertTriangle,
  Users, Wrench, TrendingUp, Clock
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';

interface DashboardData {
  kpi: {
    totalFlats: number;
    occupiedFlats: number;
    vacantFlats: number;
    toLet: number;
    totalBuildings: number;
    totalTenants: number;
    activeTenants: number;
    monthlyIncome: number;
    outstandingDues: number;
    totalMonthlyBilled: number;
    overdueInvoices: number;
    pendingTickets: number;
    totalEmployees: number;
  };
  recentPayments: any[];
  pendingDues: any[];
}

export default function AdminDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const { data: result } = await api.get('/dashboard');
        setData(result);
      } catch (error) {
        console.error('Failed to fetch dashboard:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!data) return <div className="text-muted-foreground">Failed to load dashboard</div>;

  const kpi = data.kpi;

  const kpiCards = [
    {
      label: 'Total Flats',
      value: kpi.totalFlats,
      subtitle: `${kpi.totalBuildings} buildings`,
      icon: Home,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      label: 'Occupied / Vacant',
      value: `${kpi.occupiedFlats} / ${kpi.vacantFlats + kpi.toLet}`,
      subtitle: `${Math.round((kpi.occupiedFlats / kpi.totalFlats) * 100)}% occupancy`,
      icon: Building2,
      color: 'text-success',
      bgColor: 'bg-success/10',
    },
    {
      label: 'Monthly Income',
      value: formatCurrency(kpi.monthlyIncome),
      subtitle: `of ${formatCurrency(kpi.totalMonthlyBilled)} billed`,
      icon: DollarSign,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      label: 'Outstanding Dues',
      value: formatCurrency(kpi.outstandingDues),
      subtitle: `${kpi.overdueInvoices} overdue invoices`,
      icon: AlertTriangle,
      color: 'text-danger',
      bgColor: 'bg-danger/10',
    },
  ];

  const occupancyData = [
    { name: 'Occupied', value: kpi.occupiedFlats, color: '#6B9A87' },
    { name: 'Vacant', value: kpi.vacantFlats, color: '#E5EAE7' },
    { name: 'To-Let', value: kpi.toLet, color: '#C28A3D' },
  ];

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Overview of your property operations</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-border bg-white dark:bg-card p-5 transition-all hover:shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{card.label}</p>
                <p className="mt-1 text-2xl font-semibold text-foreground">{card.value}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{card.subtitle}</p>
              </div>
              <div className={`rounded-lg p-2.5 ${card.bgColor}`}>
                <card.icon className={`h-5 w-5 ${card.color}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Occupancy Chart */}
        <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">Flat Occupancy</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={occupancyData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {occupancyData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 mt-2">
            {occupancyData.map((item) => (
              <div key={item.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                {item.name} ({item.value})
              </div>
            ))}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="rounded-xl border border-border bg-white dark:bg-card p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold text-foreground mb-4">Quick Statistics</h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: 'Active Tenants', value: kpi.activeTenants, icon: Users, color: 'text-primary' },
              { label: 'Pending Tickets', value: kpi.pendingTickets, icon: Wrench, color: 'text-warning' },
              { label: 'Employees', value: kpi.totalEmployees, icon: Users, color: 'text-primary' },
              { label: 'Collection Rate', value: kpi.totalMonthlyBilled > 0 ? `${Math.round((kpi.monthlyIncome / kpi.totalMonthlyBilled) * 100)}%` : '0%', icon: TrendingUp, color: 'text-success' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-lg border border-border/50 p-3 text-center">
                <stat.icon className={`h-5 w-5 mx-auto ${stat.color} mb-1`} />
                <p className="text-lg font-semibold text-foreground">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Pending Dues + Recent Payments */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Pending Dues */}
        <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-foreground">Pending Dues</h3>
            <a href="/billing" className="text-xs text-primary hover:text-primary/80 font-medium">View all →</a>
          </div>
          <div className="space-y-2">
            {data.pendingDues.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No pending dues 🎉</p>
            ) : (
              data.pendingDues.slice(0, 5).map((due: any) => (
                <div key={due.id} className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-xs font-semibold text-muted-foreground">
                      {due.flat?.flatNumber}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{due.tenant?.user?.name}</p>
                      <p className="text-xs text-muted-foreground">{due.flat?.building?.name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-foreground">
                      {formatCurrency(due.totalAmount - due.paidAmount)}
                    </p>
                    <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${getStatusColor(due.status)}`}>
                      {due.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Payments */}
        <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-foreground">Recent Payments</h3>
            <a href="/payments" className="text-xs text-primary hover:text-primary/80 font-medium">View all →</a>
          </div>
          <div className="space-y-2">
            {data.recentPayments.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No recent payments</p>
            ) : (
              data.recentPayments.slice(0, 5).map((payment: any) => (
                <div key={payment.id} className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-success/10">
                      <DollarSign className="h-4 w-4 text-success" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{payment.tenant?.user?.name}</p>
                      <p className="text-xs text-muted-foreground">{payment.invoice?.invoiceNumber}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-success">{formatCurrency(payment.amount)}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {payment.paidAt ? formatDate(payment.paidAt) : ''}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
