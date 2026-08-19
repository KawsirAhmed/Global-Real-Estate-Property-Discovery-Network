'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import {
  UsersRound, Plus, Search, X, Edit2, DollarSign,
  Gift, Briefcase, ChevronLeft, ChevronRight
} from 'lucide-react';

export default function HRPage() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [editEmployee, setEditEmployee] = useState<any>(null);
  const [editForm, setEditForm] = useState({ salary: '', eidBonus: '', position: '', department: '' });
  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState({
    email: '', password: 'password123', name: '', phone: '', role: 'WORKER',
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace('/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) fetchEmployees();
  }, [isAuthenticated, search, page]);

  const fetchEmployees = async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (search) params.append('search', search);
      const { data } = await api.get(`/employees?${params}`);
      setEmployees(data.employees);
      setPagination(data.pagination);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleEdit = (emp: any) => {
    setEditEmployee(emp);
    setEditForm({
      salary: String(emp.salary),
      eidBonus: String(emp.eidBonus),
      position: emp.position,
      department: emp.department || '',
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.patch(`/employees/${editEmployee.id}`, editForm);
      setEditEmployee(null);
      fetchEmployees();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to update');
    }
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/users', addForm);
      setAddForm({ email: '', password: 'password123', name: '', phone: '', role: 'WORKER' });
      setShowAddForm(false);
      fetchEmployees();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to create employee');
    }
  };

  if (authLoading) return null;

  // Payroll summary
  const totalSalary = employees.reduce((s, e) => s + (e.salary || 0), 0);
  const totalBonus = employees.reduce((s, e) => s + (e.eidBonus || 0), 0);
  const activeCount = employees.filter((e) => e.isActive).length;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">HR & Payroll</h1>
            <p className="text-sm text-muted-foreground mt-1">Manage employees, salaries, and Eid bonuses</p>
          </div>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-[#4F7C6A] transition-colors"
          >
            <Plus className="h-4 w-4" /> Add Employee
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Employees</p>
                <p className="mt-1 text-2xl font-semibold text-foreground">{pagination.total}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{activeCount} active</p>
              </div>
              <div className="rounded-lg p-2.5 bg-primary/10"><UsersRound className="h-5 w-5 text-primary" /></div>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Monthly Payroll</p>
                <p className="mt-1 text-2xl font-semibold text-foreground">{formatCurrency(totalSalary)}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Total salaries</p>
              </div>
              <div className="rounded-lg p-2.5 bg-success/10"><DollarSign className="h-5 w-5 text-success" /></div>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Eid Bonuses</p>
                <p className="mt-1 text-2xl font-semibold text-foreground">{formatCurrency(totalBonus)}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Total allocated</p>
              </div>
              <div className="rounded-lg p-2.5 bg-warning/10"><Gift className="h-5 w-5 text-warning" /></div>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Cost</p>
                <p className="mt-1 text-2xl font-semibold text-foreground">{formatCurrency(totalSalary + totalBonus)}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Salary + bonus</p>
              </div>
              <div className="rounded-lg p-2.5 bg-primary/10"><Briefcase className="h-5 w-5 text-primary" /></div>
            </div>
          </div>
        </div>

        {/* Add Employee Form */}
        {showAddForm && (
          <div className="rounded-xl border border-border bg-white dark:bg-card p-5 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-foreground">Register New Employee</h3>
              <button onClick={() => setShowAddForm(false)} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleAddEmployee} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Name *</label>
                <input value={addForm.name} onChange={(e) => setAddForm({ ...addForm, name: e.target.value })} required
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="Full name" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Email *</label>
                <input type="email" value={addForm.email} onChange={(e) => setAddForm({ ...addForm, email: e.target.value })} required
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="employee@email.com" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Phone</label>
                <input value={addForm.phone} onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" placeholder="01XXXXXXXXX" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Role *</label>
                <select value={addForm.role} onChange={(e) => setAddForm({ ...addForm, role: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary">
                  <option value="WORKER">Worker</option>
                  <option value="MANAGER">Manager</option>
                </select>
              </div>
              <div className="flex items-end">
                <button type="submit" className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-[#4F7C6A]">Register</button>
              </div>
            </form>
          </div>
        )}

        {/* Search */}
        <div className="flex items-center gap-2 rounded-lg border border-border bg-white dark:bg-card px-3 py-2 max-w-md">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input type="text" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search employees..." className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
        </div>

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
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Position</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground hidden md:table-cell">Department</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Salary</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground hidden md:table-cell">Eid Bonus</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp: any) => (
                    <tr key={emp.id} className="border-b border-border/50 hover:bg-accent/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold">
                            {emp.user?.name?.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{emp.user?.name}</p>
                            <p className="text-xs text-muted-foreground">{emp.user?.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-foreground">{emp.position}</td>
                      <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">{emp.department || '—'}</td>
                      <td className="px-4 py-3 text-right font-medium text-foreground">{formatCurrency(emp.salary)}</td>
                      <td className="px-4 py-3 text-right font-medium text-foreground hidden md:table-cell">{formatCurrency(emp.eidBonus)}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${emp.isActive ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'}`}>
                          {emp.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {user?.role === 'OWNER' && (
                          <button onClick={() => handleEdit(emp)}
                            className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">
                            <Edit2 className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {employees.length === 0 && (
                    <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-muted-foreground">No employees found</td></tr>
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

        {/* Edit Modal */}
        {editEmployee && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm" onClick={() => setEditEmployee(null)}>
            <div className="w-full max-w-md mx-4 rounded-2xl border border-border bg-white dark:bg-card p-6 shadow-xl animate-fade-in" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-semibold text-foreground">Edit Employee</h2>
                <button onClick={() => setEditEmployee(null)} className="text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
              </div>
              <p className="text-sm text-muted-foreground mb-4">{editEmployee.user?.name} — {editEmployee.user?.email}</p>
              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Position</label>
                  <input value={editForm.position} onChange={(e) => setEditForm({ ...editForm, position: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Department</label>
                  <input value={editForm.department} onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Salary (৳)</label>
                    <input type="number" value={editForm.salary} onChange={(e) => setEditForm({ ...editForm, salary: e.target.value })}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Eid Bonus (৳)</label>
                    <input type="number" value={editForm.eidBonus} onChange={(e) => setEditForm({ ...editForm, eidBonus: e.target.value })}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setEditEmployee(null)}
                    className="flex-1 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-accent">Cancel</button>
                  <button type="submit" className="flex-1 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-[#4F7C6A]">Save Changes</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
