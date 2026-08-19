import cron from 'node-cron';
import billingService from './billing.service';

export function initCronJobs() {
  // Generate monthly invoices on the 1st of every month at 00:01 AM
  cron.schedule('1 0 1 * *', async () => {
    console.log('[CRON] Starting monthly invoice generation...');
    try {
      const result = await billingService.generateMonthlyInvoices();
      console.log(`[CRON] Invoice generation complete:`, result);
    } catch (error) {
      console.error('[CRON] Invoice generation failed:', error);
    }
  });

  // Mark overdue invoices daily at 8:00 AM
  cron.schedule('0 8 * * *', async () => {
    console.log('[CRON] Checking for overdue invoices...');
    try {
      const result = await billingService.markOverdueInvoices();
      console.log(`[CRON] Overdue check complete:`, result);
    } catch (error) {
      console.error('[CRON] Overdue check failed:', error);
    }
  });

  console.log('[CRON] Scheduled jobs initialized:');
  console.log('  - Monthly invoice generation: 1st of every month at 00:01');
  console.log('  - Overdue invoice check: Daily at 08:00');
}
