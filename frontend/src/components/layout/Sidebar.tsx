'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, Building2, Users, Receipt, CreditCard,
  Wrench, UsersRound, ChartNoAxesCombined, Settings, X,
  ClipboardList, CalendarCheck, FileText
} from 'lucide-react';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  roles: string[];
}

const navSections: { title: string; items: NavItem[] }[] = [
  {
    title: 'MAIN',
    items: [
      { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, roles: ['OWNER', 'MANAGER', 'WORKER', 'TENANT'] },
      { label: 'Buildings', href: '/buildings', icon: Building2, roles: ['OWNER', 'MANAGER'] },
      { label: 'Tenants', href: '/tenants', icon: Users, roles: ['OWNER', 'MANAGER'] },
    ],
  },
  {
    title: 'OPERATIONS',
    items: [
      { label: 'Billing', href: '/billing', icon: Receipt, roles: ['OWNER', 'MANAGER'] },
      { label: 'Payments', href: '/payments', icon: CreditCard, roles: ['OWNER', 'MANAGER'] },
      { label: 'Maintenance', href: '/maintenance', icon: Wrench, roles: ['OWNER', 'MANAGER', 'WORKER', 'TENANT'] },
    ],
  },
  {
    title: 'MANAGEMENT',
    items: [
      { label: 'HR & Payroll', href: '/hr', icon: UsersRound, roles: ['OWNER', 'MANAGER'] },
      { label: 'Attendance', href: '/hr/attendance', icon: CalendarCheck, roles: ['OWNER', 'MANAGER'] },
      { label: 'Leave Requests', href: '/hr/leave', icon: ClipboardList, roles: ['OWNER', 'MANAGER', 'WORKER'] },
      { label: 'Settlements', href: '/settlements', icon: FileText, roles: ['OWNER', 'MANAGER'] },
      { label: 'Reports', href: '/reports', icon: ChartNoAxesCombined, roles: ['OWNER'] },
    ],
  },
  {
    title: '',
    items: [
      { label: 'Settings', href: '/settings', icon: Settings, roles: ['OWNER', 'MANAGER', 'WORKER', 'TENANT'] },
    ],
  },
];

// Tenant-specific nav
const tenantNav: { title: string; items: NavItem[] }[] = [
  {
    title: 'MAIN',
    items: [
      { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, roles: ['TENANT'] },
      { label: 'My Invoices', href: '/billing', icon: Receipt, roles: ['TENANT'] },
      { label: 'Payments', href: '/payments', icon: CreditCard, roles: ['TENANT'] },
      { label: 'Maintenance', href: '/maintenance', icon: Wrench, roles: ['TENANT'] },
    ],
  },
  {
    title: '',
    items: [
      { label: 'Settings', href: '/settings', icon: Settings, roles: ['TENANT'] },
    ],
  },
];

// Worker-specific nav
const workerNav: { title: string; items: NavItem[] }[] = [
  {
    title: 'MAIN',
    items: [
      { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, roles: ['WORKER'] },
      { label: 'My Tasks', href: '/maintenance', icon: Wrench, roles: ['WORKER'] },
      { label: 'Work Log', href: '/hr/worklog', icon: ClipboardList, roles: ['WORKER'] },
      { label: 'Leave Requests', href: '/hr/leave', icon: CalendarCheck, roles: ['WORKER'] },
    ],
  },
  {
    title: '',
    items: [
      { label: 'Settings', href: '/settings', icon: Settings, roles: ['WORKER'] },
    ],
  },
];

export default function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  if (!user) return null;

  const sections = user.role === 'TENANT' ? tenantNav :
                   user.role === 'WORKER' ? workerNav : navSections;

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed left-0 top-0 z-50 flex h-full w-64 flex-col border-r border-border bg-white dark:bg-card transition-transform duration-200 lg:static lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Logo */}
        <div className="flex h-16 items-center justify-between border-b border-border px-6">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Building2 className="h-4 w-4 text-white" />
            </div>
            <span className="text-sm font-semibold text-foreground">My Property</span>
          </Link>
          <button onClick={onClose} className="lg:hidden text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {sections.map((section, idx) => (
            <div key={idx} className="mb-4">
              {section.title && (
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {section.title}
                </p>
              )}
              {section.items
                .filter((item) => item.roles.includes(user.role))
                .map((item) => {
                  const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      className={cn(
                        'mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
                        isActive
                          ? 'bg-accent text-accent-foreground'
                          : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                      )}
                    >
                      <item.icon className={cn('h-[18px] w-[18px]', isActive && 'text-primary')} />
                      {item.label}
                    </Link>
                  );
                })}
            </div>
          ))}
        </nav>

        {/* User info */}
        <div className="border-t border-border p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-semibold">
              {user.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{user.name}</p>
              <p className="text-xs text-muted-foreground capitalize">{user.role.toLowerCase()}</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
