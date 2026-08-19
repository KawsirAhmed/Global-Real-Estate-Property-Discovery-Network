'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { formatCurrency, getStatusColor, getMonthName } from '@/lib/utils';
import { Receipt, Plus, Search, Download, FileText } from 'lucide-react';

export default function BillingPage() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace('/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) fetchInvoices();
  }, [isAuthenticated, search, statusFilter, pagination.page]);

  const fetchInvoices = async () => {
    try {
      const params = new URLSearchParams();
      params.set('page', String(pagination.page));
      params.set('limit', '15');
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);

      const { data } = await api.get(`/invoices?${params}`);
      setInvoices(data.invoices);
      setPagination(p => ({ ...p, totalPages: data.pagination.totalPages, total: data.pagination.total }));
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleGenerate = async () => {
    const defaultMonth = new Date().getMonth() + 1;
    const defaultYear = new Date().getFullYear();
    
    const input = prompt(
      'Enter the month and year to generate invoices for (MM/YYYY):', 
      `${String(defaultMonth).padStart(2, '0')}/${defaultYear}`
    );
    
    if (!input) return; // User cancelled
    
    const [month, year] = input.split('/');
    if (!month || !year || isNaN(Number(month)) || isNaN(Number(year))) {
      return alert('Invalid format. Please use MM/YYYY (e.g., 09/2026).');
    }

    setGenerating(true);
    try {
      const { data } = await api.post('/invoices/generate', { 
        month: parseInt(month, 10), 
        year: parseInt(year, 10) 
      });
      alert(`Generated ${data.generated} invoices (${data.skipped} skipped, ${data.errors} errors)`);
      fetchInvoices();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to generate');
    }
    setGenerating(false);
  };

  const handleReceipt = async (id: number) => {
    try {
      const { data } = await api.post(`/invoices/${id}/receipt`);
      window.open(`http://localhost:5001${data.pdfUrl}`, '_blank');
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to generate receipt');
    }
  };

  if (authLoading) return null;

  const isAdmin = ['OWNER', 'MANAGER'].includes(user?.role || '');

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">{isAdmin ? 'Billing' : 'My Invoices'}</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {isAdmin ? `${pagination.total} invoices` : 'View and pay your invoices'}
            </p>
          </div>
          {isAdmin && (
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-[#4F7C6A] disabled:opacity-50 transition-colors"
            >
              <Plus className="h-4 w-4" />
              {generating ? 'Generating...' : 'Generate Monthly Invoices'}
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPagination(p => ({ ...p, page: 1 })); }}
              placeholder="Search invoices..."
              className="w-full rounded-lg border border-border bg-background pl-9 pr-3 py-2.5 text-sm outline-none focus:border-primary"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPagination(p => ({ ...p, page: 1 })); }}
            className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
          >
            <option value="">All Status</option>
            <option value="UNPAID">Unpaid</option>
            <option value="PARTIAL">Partial</option>
            <option value="PAID">Paid</option>
            <option value="OVERDUE">Overdue</option>
          </select>
        </div>

        {/* Invoice Table */}
        <div className="rounded-xl border border-border bg-white dark:bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">Invoice</th>
                  {isAdmin && <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">Tenant</th>}
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">Flat</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">Month</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase">Amount</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase">Paid</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase">Status</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">Loading...</td></tr>
                ) : invoices.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">No invoices found</td></tr>
                ) : (
                  invoices.map((inv) => (
                    <tr key={inv.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-foreground">{inv.invoiceNumber}</td>
                      {isAdmin && <td className="px-4 py-3 text-sm text-foreground">{inv.tenant?.user?.name}</td>}
                      <td className="px-4 py-3 text-sm text-muted-foreground">{inv.flat?.building?.name} — {inv.flat?.flatNumber}</td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">{getMonthName(inv.month)} {inv.year}</td>
                      <td className="px-4 py-3 text-sm font-medium text-foreground text-right">{formatCurrency(inv.totalAmount)}</td>
                      <td className="px-4 py-3 text-sm text-right">{formatCurrency(inv.paidAmount)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-medium ${getStatusColor(inv.status)}`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {user?.role === 'TENANT' && inv.status !== 'PAID' && (
                            <a href={`/payments?invoiceId=${inv.id}`}
                              className="rounded-md bg-primary px-2.5 py-1 text-[10px] font-medium text-white hover:bg-[#4F7C6A] transition-colors">
                              Pay
                            </a>
                          )}
                          {(inv.status === 'PAID' || inv.status === 'PARTIAL') && (
                            <button
                              onClick={() => handleReceipt(inv.id)}
                              className="rounded-md border border-border px-2 py-1 text-[10px] text-muted-foreground hover:bg-muted transition-colors"
                              title="Download Receipt"
                            >
                              <Download className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3">
              <p className="text-xs text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </p>
              <div className="flex gap-1">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
                  className="rounded-md border border-border px-3 py-1 text-xs text-muted-foreground hover:bg-muted disabled:opacity-50"
                >Previous</button>
                <button
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
                  className="rounded-md border border-border px-3 py-1 text-xs text-muted-foreground hover:bg-muted disabled:opacity-50"
                >Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
