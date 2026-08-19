'use client';

import React, { Suspense, useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { useRouter, useSearchParams } from 'next/navigation';
import api from '@/lib/api';
import { formatCurrency, getStatusColor } from '@/lib/utils';
import { CreditCard, CheckCircle, XCircle, Clock, Ban } from 'lucide-react';

function PaymentsContent() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Payment form state
  const [showPayForm, setShowPayForm] = useState(false);
  const [payForm, setPayForm] = useState({
    invoiceId: searchParams?.get('invoiceId') || '',
    amount: '',
    method: 'BKASH',
    phoneNumber: '',
  });
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace('/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) fetchPayments();
  }, [isAuthenticated]);

  useEffect(() => {
    if (searchParams?.get('invoiceId')) {
      setPayForm(f => ({ ...f, invoiceId: searchParams.get('invoiceId') || '' }));
      setShowPayForm(true);
    }
  }, [searchParams]);

  const fetchPayments = async () => {
    try {
      const { data } = await api.get('/payments?limit=50');
      setPayments(data.payments);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessing(true);
    try {
      const { data } = await api.post('/payments', payForm);
      alert(`Payment initiated! Transaction ID: ${data.payment.transactionId}`);
      setShowPayForm(false);
      setPayForm({ invoiceId: '', amount: '', method: 'BKASH', phoneNumber: '' });
      fetchPayments();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Payment failed');
    }
    setProcessing(false);
  };

  const handleSimulate = async (paymentId: number, outcome: string) => {
    try {
      await api.patch(`/payments/${paymentId}/simulate`, { outcome });
      fetchPayments();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Simulation failed');
    }
  };

  if (authLoading) return null;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Payments</h1>
            <p className="text-sm text-muted-foreground mt-1">Payment history and mock payment processing</p>
          </div>
          <button
            onClick={() => setShowPayForm(!showPayForm)}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-[#4F7C6A] transition-colors"
          >
            <CreditCard className="h-4 w-4" /> Make Payment
          </button>
        </div>

        {/* Pay Form */}
        {showPayForm && (
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5 animate-fade-in">
            <h3 className="text-sm font-semibold text-foreground mb-4">New Payment (Mock)</h3>
            <form onSubmit={handlePay} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Invoice ID</label>
                <input type="number" value={payForm.invoiceId} onChange={(e) => setPayForm({ ...payForm, invoiceId: e.target.value })} required
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Amount (৳)</label>
                <input type="number" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} required
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="e.g. 12500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Method</label>
                <select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary">
                  <option value="BKASH">bKash</option>
                  <option value="NAGAD">Nagad</option>
                  <option value="ROCKET">Rocket</option>
                  <option value="CASH">Cash</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Phone (Optional)</label>
                <div className="flex gap-2">
                  <input value={payForm.phoneNumber} onChange={(e) => setPayForm({ ...payForm, phoneNumber: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="01XXXXXXXXX" />
                  <button type="submit" disabled={processing}
                    className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-[#4F7C6A] disabled:opacity-50 shrink-0">
                    {processing ? '...' : 'Pay'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Payment Table */}
        <div className="rounded-xl border border-border bg-white dark:bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">TXN ID</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">Invoice</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">Tenant</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase">Amount</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase">Method</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase">Status</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase">Simulate</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">Loading...</td></tr>
                ) : payments.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">No payments found</td></tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 text-xs font-mono text-muted-foreground">{p.transactionId?.substring(0, 8)}...</td>
                      <td className="px-4 py-3 text-sm text-foreground">{p.invoice?.invoiceNumber}</td>
                      <td className="px-4 py-3 text-sm text-foreground">{p.tenant?.user?.name}</td>
                      <td className="px-4 py-3 text-sm font-medium text-foreground text-right">{formatCurrency(p.amount)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                          {p.method}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-medium ${getStatusColor(p.status)}`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {p.status === 'PENDING' && (
                          <div className="flex items-center justify-center gap-1">
                            <button onClick={() => handleSimulate(p.id, 'SUCCESS')} title="Simulate Success"
                              className="rounded-md bg-success/10 p-1.5 text-success hover:bg-success/20 transition-colors">
                              <CheckCircle className="h-3.5 w-3.5" />
                            </button>
                            <button onClick={() => handleSimulate(p.id, 'FAILED')} title="Simulate Failure"
                              className="rounded-md bg-danger/10 p-1.5 text-danger hover:bg-danger/20 transition-colors">
                              <XCircle className="h-3.5 w-3.5" />
                            </button>
                            <button onClick={() => handleSimulate(p.id, 'CANCELLED')} title="Simulate Cancel"
                              className="rounded-md bg-muted p-1.5 text-muted-foreground hover:bg-muted/80 transition-colors">
                              <Ban className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                        {p.status !== 'PENDING' && (
                          <span className="text-[10px] text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function PaymentsPage() {
  return (
    <Suspense fallback={
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </DashboardLayout>
    }>
      <PaymentsContent />
    </Suspense>
  );
}
