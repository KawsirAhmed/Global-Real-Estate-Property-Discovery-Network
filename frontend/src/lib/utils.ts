import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return `৳${amount.toLocaleString('en-BD')}`;
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-BD', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    PAID: 'bg-success/10 text-success',
    COMPLETED: 'bg-success/10 text-success',
    RESOLVED: 'bg-success/10 text-success',
    SUCCESS: 'bg-success/10 text-success',
    APPROVED: 'bg-success/10 text-success',
    PRESENT: 'bg-success/10 text-success',
    OCCUPIED: 'bg-success/10 text-success',
    PENDING: 'bg-warning/10 text-warning',
    PARTIAL: 'bg-warning/10 text-warning',
    IN_PROGRESS: 'bg-warning/10 text-warning',
    ASSIGNED: 'bg-primary/10 text-primary',
    INITIATED: 'bg-primary/10 text-primary',
    OPEN: 'bg-primary/10 text-primary',
    OVERDUE: 'bg-danger/10 text-danger',
    FAILED: 'bg-danger/10 text-danger',
    REJECTED: 'bg-danger/10 text-danger',
    ABSENT: 'bg-danger/10 text-danger',
    CANCELLED: 'bg-muted text-muted-foreground',
    CLOSED: 'bg-muted text-muted-foreground',
    VACANT: 'bg-muted text-muted-foreground',
    TO_LET: 'bg-warning/10 text-warning',
    LEAVE: 'bg-warning/10 text-warning',
    UNPAID: 'bg-danger/10 text-danger',
  };
  return colors[status] || 'bg-muted text-muted-foreground';
}

export function getMonthName(month: number): string {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return months[month - 1] || 'Unknown';
}
