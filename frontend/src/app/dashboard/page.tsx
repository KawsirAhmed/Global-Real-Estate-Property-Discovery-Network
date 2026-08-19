'use client';

import React from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import AdminDashboard from '@/components/dashboard/AdminDashboard';
import TenantDashboard from '@/components/dashboard/TenantDashboard';
import WorkerDashboard from '@/components/dashboard/WorkerDashboard';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
  const { user, loading, isAuthenticated } = useAuth();
  const router = useRouter();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    router.replace('/login');
    return null;
  }

  const DashboardContent = () => {
    switch (user?.role) {
      case 'OWNER':
      case 'MANAGER':
        return <AdminDashboard />;
      case 'TENANT':
        return <TenantDashboard />;
      case 'WORKER':
        return <WorkerDashboard />;
      default:
        return <div>Unknown role</div>;
    }
  };

  return (
    <DashboardLayout>
      <DashboardContent />
    </DashboardLayout>
  );
}
