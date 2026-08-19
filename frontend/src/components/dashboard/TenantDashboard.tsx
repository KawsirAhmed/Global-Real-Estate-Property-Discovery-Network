'use client';

import React, { useEffect, useState } from 'react';
import api from '@/lib/api';
import { formatCurrency, getStatusColor, formatDate } from '@/lib/utils';
import { Receipt, CreditCard, Wrench, Building2, DollarSign } from 'lucide-react';

export default function TenantDashboard() {
  const [data, setData] = useState<any>(null);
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

  if (loading) return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  if (!data) return <div className="text-muted-foreground">Failed to load dashboard</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Welcome, {data.tenant?.user?.name || 'Tenant'}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {data.tenant?.flat ? `${data.tenant.flat.building?.name} — Flat ${data.tenant.flat.flatNumber}` : 'No flat assigned'}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Current Due</p>
              <p className="mt-1 text-2xl font-semibold text-foreground">
                {data.currentInvoice ? formatCurrency(data.currentInvoice.totalAmount - data.currentInvoice.paidAmount) : '৳0'}
              </p>
              <span className={`inline-block mt-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${getStatusColor(data.currentInvoice?.status || 'UNPAID')}`}>
                {data.currentInvoice?.status || 'N/A'}
              </span>
            </div>
            <div className="rounded-lg p-2.5 bg-primary/10"><Receipt className="h-5 w-5 text-primary" /></div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Outstanding Dues</p>
              <p className="mt-1 text-2xl font-semibold text-danger">{formatCurrency(data.outstandingDues || 0)}</p>
            </div>
            <div className="rounded-lg p-2.5 bg-danger/10"><DollarSign className="h-5 w-5 text-danger" /></div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Paid</p>
              <p className="mt-1 text-2xl font-semibold text-success">{formatCurrency(data.totalPaid || 0)}</p>
            </div>
            <div className="rounded-lg p-2.5 bg-success/10"><CreditCard className="h-5 w-5 text-success" /></div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Active Tickets</p>
              <p className="mt-1 text-2xl font-semibold text-foreground">{data.activeTickets?.length || 0}</p>
            </div>
            <div className="rounded-lg p-2.5 bg-warning/10"><Wrench className="h-5 w-5 text-warning" /></div>
          </div>
        </div>
      </div>

      {/* Recent Payments + Active Tickets */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">Recent Payments</h3>
          <div className="space-y-2">
            {(data.recentPayments || []).length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No payment history</p>
            ) : (
              data.recentPayments.map((p: any) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2.5">
                  <div>
                    <p className="text-sm font-medium text-foreground">{p.invoice?.invoiceNumber}</p>
                    <p className="text-xs text-muted-foreground">{p.paidAt ? formatDate(p.paidAt) : ''} via {p.method}</p>
                  </div>
                  <p className="text-sm font-semibold text-success">{formatCurrency(p.amount)}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-foreground">Active Issues</h3>
            <a href="/maintenance" className="text-xs text-primary hover:text-primary/80 font-medium">Report new →</a>
          </div>
          <div className="space-y-2">
            {(data.activeTickets || []).length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No active issues 🎉</p>
            ) : (
              data.activeTickets.map((t: any) => (
                <div key={t.id} className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2.5">
                  <div>
                    <p className="text-sm font-medium text-foreground">{t.category}</p>
                    <p className="text-xs text-muted-foreground line-clamp-1">{t.description}</p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${getStatusColor(t.status)}`}>
                    {t.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
