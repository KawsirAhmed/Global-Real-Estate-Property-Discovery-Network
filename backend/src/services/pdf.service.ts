import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import prisma from '../lib/prisma';

export class PdfService {
  private receiptsDir: string;

  constructor() {
    this.receiptsDir = path.join(__dirname, '..', '..', 'uploads', 'receipts');
    if (!fs.existsSync(this.receiptsDir)) {
      fs.mkdirSync(this.receiptsDir, { recursive: true });
    }
  }

  /**
   * Generate a PDF receipt for a paid invoice.
   */
  async generateReceipt(invoiceId: number): Promise<string> {
    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: {
        tenant: { include: { user: { select: { name: true, phone: true, email: true } } } },
        flat: { include: { building: { select: { name: true, address: true } } } },
        payments: { where: { status: 'SUCCESS' }, orderBy: { paidAt: 'desc' } },
      },
    });

    if (!invoice) throw new Error('Invoice not found');

    const fileName = `receipt-${invoice.invoiceNumber}.pdf`;
    const filePath = path.join(this.receiptsDir, fileName);

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // Header
      doc.fontSize(22).font('Helvetica-Bold').text('Property Handling System', { align: 'center' });
      doc.fontSize(10).font('Helvetica').text('Rent & Utility Payment Receipt', { align: 'center' });
      doc.moveDown(0.5);

      // Divider
      doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke('#6B9A87');
      doc.moveDown(1);

      // Receipt Info
      doc.fontSize(12).font('Helvetica-Bold').text(`Receipt #${invoice.invoiceNumber}`);
      doc.fontSize(10).font('Helvetica');
      doc.text(`Date: ${new Date().toLocaleDateString('en-BD')}`);
      doc.text(`Month: ${this.getMonthName(invoice.month)} ${invoice.year}`);
      doc.moveDown(1);

      // Tenant Info
      doc.fontSize(11).font('Helvetica-Bold').text('Tenant Information');
      doc.fontSize(10).font('Helvetica');
      doc.text(`Name: ${invoice.tenant.user.name}`);
      doc.text(`Building: ${invoice.flat.building.name}`);
      doc.text(`Flat: ${invoice.flat.flatNumber} (Floor ${invoice.flat.floor})`);
      if (invoice.tenant.user.phone) doc.text(`Phone: ${invoice.tenant.user.phone}`);
      doc.moveDown(1);

      // Divider
      doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke('#E5EAE7');
      doc.moveDown(0.5);

      // Fee breakdown table
      doc.fontSize(11).font('Helvetica-Bold').text('Fee Breakdown', { align: 'center' });
      doc.moveDown(0.5);

      const fees = [
        ['Base House Rent', invoice.baseRent],
        ['Electricity Bill', invoice.electricityBill],
        ['Water Bill', invoice.waterBill],
        ['Gas Bill', invoice.gasBill],
        ['Garbage Fee', invoice.garbageFee],
        ['Service Charge', invoice.serviceCharge],
        ['Garage Fee', invoice.garageFee],
        ['Previous Outstanding Dues', invoice.previousDues],
      ];

      const tableTop = doc.y;
      const col1X = 80;
      const col2X = 430;

      fees.forEach(([label, amount], i) => {
        const y = tableTop + i * 22;
        const bg = i % 2 === 0 ? '#F8FAF9' : '#FFFFFF';
        doc.rect(col1X - 10, y - 3, 470, 20).fill(bg);
        doc.fillColor('#29332F').fontSize(10).font('Helvetica');
        doc.text(label as string, col1X, y, { width: 300 });
        doc.text(`৳${(amount as number).toLocaleString()}`, col2X, y, { width: 100, align: 'right' });
      });

      const totalY = tableTop + fees.length * 22 + 5;
      doc.moveTo(col1X - 10, totalY).lineTo(col1X + 460, totalY).stroke('#6B9A87');
      doc.moveDown(0.5);

      doc.fontSize(12).font('Helvetica-Bold').fillColor('#29332F');
      doc.text('Total Amount:', col1X, totalY + 8, { width: 300 });
      doc.text(`৳${invoice.totalAmount.toLocaleString()}`, col2X, totalY + 8, { width: 100, align: 'right' });

      doc.text('Paid Amount:', col1X, totalY + 28, { width: 300 });
      doc.fillColor('#4F8A68').text(`৳${invoice.paidAmount.toLocaleString()}`, col2X, totalY + 28, { width: 100, align: 'right' });

      const balance = invoice.totalAmount - invoice.paidAmount;
      if (balance > 0) {
        doc.fillColor('#C45C5C').text('Outstanding:', col1X, totalY + 48, { width: 300 });
        doc.text(`৳${balance.toLocaleString()}`, col2X, totalY + 48, { width: 100, align: 'right' });
      }

      doc.fillColor('#29332F');
      doc.moveDown(4);

      // Payment Info
      if (invoice.payments.length > 0) {
        doc.fontSize(11).font('Helvetica-Bold').text('Payment Details');
        doc.fontSize(10).font('Helvetica');
        invoice.payments.forEach((p) => {
          doc.text(`• ৳${p.amount.toLocaleString()} via ${p.method} on ${p.paidAt?.toLocaleDateString('en-BD') || 'N/A'} (TXN: ${p.transactionId.substring(0, 8)}...)`);
        });
        doc.moveDown(1);
      }

      // Status badge
      const statusColor = invoice.status === 'PAID' ? '#4F8A68' : invoice.status === 'PARTIAL' ? '#C28A3D' : '#C45C5C';
      doc.fontSize(14).font('Helvetica-Bold').fillColor(statusColor).text(`Status: ${invoice.status}`, { align: 'center' });
      doc.moveDown(2);

      // Digital signature
      doc.fillColor('#7B8580').fontSize(9).font('Helvetica');
      doc.moveTo(350, doc.y).lineTo(530, doc.y).stroke('#29332F');
      doc.text('Authorized Manager Signature', 350, doc.y + 5, { width: 180, align: 'center' });
      doc.moveDown(1);

      // Footer
      doc.fontSize(8).fillColor('#7B8580');
      doc.text('This is a computer-generated receipt. No physical signature required.', 50, doc.y, { align: 'center' });
      doc.text(`Generated on ${new Date().toISOString()}`, { align: 'center' });

      doc.end();

      stream.on('finish', () => {
        // Update invoice with PDF path
        prisma.invoice.update({
          where: { id: invoiceId },
          data: { pdfUrl: `/uploads/receipts/${fileName}` },
        }).then(() => resolve(`/uploads/receipts/${fileName}`))
          .catch(reject);
      });

      stream.on('error', reject);
    });
  }

  private getMonthName(month: number): string {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    return months[month - 1] || 'Unknown';
  }
}

export const pdfService = new PdfService();
export default pdfService;
