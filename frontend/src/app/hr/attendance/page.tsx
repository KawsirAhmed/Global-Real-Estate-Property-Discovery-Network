'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { CalendarCheck, ChevronLeft, ChevronRight, Check, X, Clock } from 'lucide-react';

export default function AttendancePage() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const [employees, setEmployees] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [saving, setSaving] = useState<number | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace('/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchEmployees();
      fetchAttendance();
    }
  }, [isAuthenticated, selectedDate]);

  const fetchEmployees = async () => {
    try {
      const { data } = await api.get('/employees?limit=50');
      setEmployees(data.employees);
    } catch (e) { console.error(e); }
  };

  const fetchAttendance = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/attendance?startDate=${selectedDate}&endDate=${selectedDate}&limit=50`);
      setAttendance(data.attendance);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const markAttendance = async (employeeId: number, status: string) => {
    setSaving(employeeId);
    try {
      await api.post('/attendance', { employeeId, date: selectedDate, status });
      fetchAttendance();
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to mark attendance');
    }
    finally { setSaving(null); }
  };

  const getEmployeeStatus = (employeeId: number) => {
    const record = attendance.find((a: any) => a.employeeId === employeeId);
    return record?.status || null;
  };

  const changeDate = (days: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  if (authLoading) return null;

  const presentCount = attendance.filter((a: any) => a.status === 'PRESENT').length;
  const absentCount = attendance.filter((a: any) => a.status === 'ABSENT').length;
  const leaveCount = attendance.filter((a: any) => a.status === 'LEAVE').length;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Attendance</h1>
          <p className="text-sm text-muted-foreground mt-1">Track employee daily attendance</p>
        </div>

        {/* Date Selector + Summary */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button onClick={() => changeDate(-1)} className="rounded-lg p-2 border border-border hover:bg-accent transition-colors">
              <ChevronLeft className="h-4 w-4 text-muted-foreground" />
            </button>
            <div className="flex items-center gap-2">
              <CalendarCheck className="h-5 w-5 text-primary" />
              <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)}
                className="rounded-lg border border-border bg-white dark:bg-card px-3 py-2 text-sm font-medium text-foreground outline-none focus:border-primary" />
            </div>
            <button onClick={() => changeDate(1)} className="rounded-lg p-2 border border-border hover:bg-accent transition-colors">
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>

          <div className="flex gap-3">
            <div className="rounded-lg border border-border bg-white dark:bg-card px-4 py-2 text-center">
              <p className="text-lg font-semibold text-success">{presentCount}</p>
              <p className="text-[10px] text-muted-foreground">Present</p>
            </div>
            <div className="rounded-lg border border-border bg-white dark:bg-card px-4 py-2 text-center">
              <p className="text-lg font-semibold text-danger">{absentCount}</p>
              <p className="text-[10px] text-muted-foreground">Absent</p>
            </div>
            <div className="rounded-lg border border-border bg-white dark:bg-card px-4 py-2 text-center">
              <p className="text-lg font-semibold text-warning">{leaveCount}</p>
              <p className="text-[10px] text-muted-foreground">On Leave</p>
            </div>
          </div>
        </div>

        {/* Attendance Grid */}
        {loading ? (
          <div className="flex h-32 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>
        ) : (
          <div className="rounded-xl border border-border bg-white dark:bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Employee</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground hidden md:table-cell">Position</th>
                    <th className="px-4 py-3 text-center font-medium text-muted-foreground">Status</th>
                    <th className="px-4 py-3 text-center font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp: any) => {
                    const status = getEmployeeStatus(emp.id);
                    return (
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
                        <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">{emp.position}</td>
                        <td className="px-4 py-3 text-center">
                          {status ? (
                            <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                              status === 'PRESENT' ? 'bg-success/10 text-success' :
                              status === 'ABSENT' ? 'bg-danger/10 text-danger' : 'bg-warning/10 text-warning'
                            }`}>{status}</span>
                          ) : (
                            <span className="text-xs text-muted-foreground">Not marked</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1.5">
                            {saving === emp.id ? (
                              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                            ) : (
                              <>
                                <button onClick={() => markAttendance(emp.id, 'PRESENT')}
                                  className={`rounded-lg p-1.5 transition-colors ${status === 'PRESENT' ? 'bg-success/20 text-success' : 'text-muted-foreground hover:bg-success/10 hover:text-success'}`}
                                  title="Present">
                                  <Check className="h-4 w-4" />
                                </button>
                                <button onClick={() => markAttendance(emp.id, 'ABSENT')}
                                  className={`rounded-lg p-1.5 transition-colors ${status === 'ABSENT' ? 'bg-danger/20 text-danger' : 'text-muted-foreground hover:bg-danger/10 hover:text-danger'}`}
                                  title="Absent">
                                  <X className="h-4 w-4" />
                                </button>
                                <button onClick={() => markAttendance(emp.id, 'LEAVE')}
                                  className={`rounded-lg p-1.5 transition-colors ${status === 'LEAVE' ? 'bg-warning/20 text-warning' : 'text-muted-foreground hover:bg-warning/10 hover:text-warning'}`}
                                  title="On Leave">
                                  <Clock className="h-4 w-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {employees.length === 0 && (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-sm text-muted-foreground">No employees found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
