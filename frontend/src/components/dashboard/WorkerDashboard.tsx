'use client';

import React, { useEffect, useState } from 'react';
import api from '@/lib/api';
import { getStatusColor } from '@/lib/utils';
import { Wrench, CheckCircle, Clock, ClipboardList } from 'lucide-react';

export default function WorkerDashboard() {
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
        <h1 className="text-2xl font-semibold text-foreground">My Tasks</h1>
        <p className="text-sm text-muted-foreground mt-1">Your assigned maintenance tasks</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-white dark:bg-card p-4 text-center">
          <Wrench className="h-6 w-6 text-primary mx-auto mb-1" />
          <p className="text-2xl font-semibold text-foreground">{data.assignedTasks?.length || 0}</p>
          <p className="text-xs text-muted-foreground">Assigned Tasks</p>
        </div>
        <div className="rounded-xl border border-border bg-white dark:bg-card p-4 text-center">
          <CheckCircle className="h-6 w-6 text-success mx-auto mb-1" />
          <p className="text-2xl font-semibold text-foreground">{data.completedToday || 0}</p>
          <p className="text-xs text-muted-foreground">Completed Today</p>
        </div>
        <div className="rounded-xl border border-border bg-white dark:bg-card p-4 text-center">
          <CheckCircle className="h-6 w-6 text-primary mx-auto mb-1" />
          <p className="text-2xl font-semibold text-foreground">{data.totalCompleted || 0}</p>
          <p className="text-xs text-muted-foreground">Total Completed</p>
        </div>
        <div className="rounded-xl border border-border bg-white dark:bg-card p-4 text-center">
          <ClipboardList className="h-6 w-6 text-warning mx-auto mb-1" />
          <p className="text-2xl font-semibold text-foreground">{data.todayLog?.length || 0}</p>
          <p className="text-xs text-muted-foreground">Work Logs Today</p>
        </div>
      </div>

      {/* Task List */}
      <div className="rounded-xl border border-border bg-white dark:bg-card p-5">
        <h3 className="text-sm font-semibold text-foreground mb-4">Active Tasks</h3>
        <div className="space-y-3">
          {(data.assignedTasks || []).length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">No assigned tasks right now 🎉</p>
          ) : (
            data.assignedTasks.map((task: any) => (
              <div key={task.id} className="rounded-lg border border-border p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-semibold text-foreground">{task.category}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${getStatusColor(task.status)}`}>
                        {task.status}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{task.description}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      📍 {task.flat?.building?.name} — {task.flat?.flatNumber}
                    </p>
                    {task.tenant?.user && (
                      <p className="text-xs text-muted-foreground">
                        👤 {task.tenant.user.name} {task.tenant.user.phone ? `• ${task.tenant.user.phone}` : ''}
                      </p>
                    )}
                  </div>
                  {/* <a
                    href={`/maintenance/${task.id}`}
                    className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-[#4F7C6A] transition-colors shrink-0"
                  >
                    Update
                  </a> */}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
