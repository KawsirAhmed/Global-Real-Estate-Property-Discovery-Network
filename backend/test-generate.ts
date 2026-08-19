import prisma from './src/lib/prisma';
import billingService from './src/services/billing.service';

async function main() {
  console.log('Generating invoices...');
  const result = await billingService.generateMonthlyInvoices();
  console.log('Result:', result);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
