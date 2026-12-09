import { jsPDF } from 'jspdf';
import { env } from '../config/env';
import type { QuotationModel } from '../types/models';
import { formatDateMedium, formatNum0, formatNum2 } from '../utils/formatters';

function fmtRs(val: number): string {
  return `Rs. ${formatNum0(val)}`;
}

async function loadLogoBase64(): Promise<string | null> {
  try {
    const res = await fetch(env.branding.logoPath);
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.type.startsWith('image/')) return null;
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function downloadQuotationPdf(q: QuotationModel): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth(); // 595.28
  const margin = 28;
  const contentW = pageW - margin * 2;

  const primary: [number, number, number] = [21, 101, 192]; // #1565C0
  const accent: [number, number, number] = [13, 71, 161]; // #0D47A1
  const lightBlue: [number, number, number] = [227, 242, 253]; // #E3F2FD
  const lightGrey: [number, number, number] = [248, 249, 250];
  const green: [number, number, number] = [46, 125, 50]; // #2E7D32
  const lightGreen: [number, number, number] = [232, 245, 233];
  const amberDark: [number, number, number] = [245, 127, 23];
  const lightAmber: [number, number, number] = [255, 248, 225];
  const borderCol: [number, number, number] = [187, 222, 251];

  let y = 24;

  // ── HEADER ──
  doc.setFillColor(...primary);
  doc.roundedRect(margin, y, contentW, 68, 8, 8, 'F');

  const logoData = await loadLogoBase64();
  let titleX = margin + 16;
  if (logoData) {
    try {
      const format = logoData.startsWith('data:image/png') ? 'PNG' : 'JPEG';
      doc.addImage(logoData, format, margin + 14, y + 8, 52, 52);
      titleX = margin + 76;
    } catch {
      // fallback without logo
    }
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(
    q.projectName ? q.projectName.toUpperCase() : 'REAL ESTATE',
    titleX,
    y + 30,
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Real Estate Quotation', titleX, y + 46);

  // Right badge
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(pageW - margin - 108, y + 12, 92, 20, 10, 10, 'F');
  doc.setTextColor(...primary);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('QUOTATION', pageW - margin - 62, y + 26, { align: 'center' });

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `Date: ${formatDateMedium(q.quotationDate)}`,
    pageW - margin - 16,
    y + 46,
    { align: 'right' },
  );
  if (q.id) {
    doc.setFontSize(7.5);
    doc.text(
      `Ref: ${q.id.slice(0, 8).toUpperCase()}`,
      pageW - margin - 16,
      y + 58,
      { align: 'right' },
    );
  }

  y += 80;

  // ── CUSTOMER + PROJECT BOXES ──
  const halfW = (contentW - 10) / 2;

  // Left: Customer Details
  doc.setFillColor(...lightBlue);
  doc.setDrawColor(...borderCol);
  doc.roundedRect(margin, y, halfW, 92, 6, 6, 'FD');
  doc.setFillColor(...primary);
  doc.roundedRect(margin, y, halfW, 20, 6, 6, 'F');
  doc.rect(margin, y + 12, halfW, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Customer Details', margin + 8, y + 13);

  const drawKv = (x: number, w: number, rowY: number, k: string, v: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(90, 90, 90);
    doc.text(`${k}:`, x + 8, rowY);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    const clipped = doc.splitTextToSize(v || '—', w - 80);
    doc.text(clipped[0] ?? '—', x + w - 8, rowY, { align: 'right' });
  };

  drawKv(margin, halfW, y + 36, 'Name', q.customerName);
  drawKv(margin, halfW, y + 54, 'Mobile', q.mobileNumber);
  drawKv(margin, halfW, y + 72, 'Address', q.address);

  // Right: Project Details
  const rightX = margin + halfW + 10;
  doc.setFillColor(...lightGrey);
  doc.setDrawColor(...borderCol);
  doc.roundedRect(rightX, y, halfW, 92, 6, 6, 'FD');
  doc.setFillColor(...accent);
  doc.roundedRect(rightX, y, halfW, 20, 6, 6, 'F');
  doc.rect(rightX, y + 12, halfW, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Project Details', rightX + 8, y + 13);

  drawKv(rightX, halfW, y + 34, 'Project', q.projectName);
  drawKv(rightX, halfW, y + 48, 'Plot No.', q.plotNumber);
  drawKv(rightX, halfW, y + 62, 'Plot Size', `${formatNum2(q.plotSize)} sq ft`);
  drawKv(rightX, halfW, y + 76, 'Rate', `${fmtRs(q.ratePerSqFt)} / sq ft`);
  drawKv(rightX, halfW, y + 88, 'Prepared by', q.createdByName);

  y += 106;

  // ── TWO-COLUMN TABLES ──
  const leftColW = contentW * 0.56;
  const rightColX = margin + leftColW + 10;
  const rightColW = contentW - leftColW - 10;

  let leftY = y;
  const drawTableSection = (
    title: string,
    rows: Array<{ label: string; value: string; isTotal?: boolean; alt?: boolean; sub?: string }>,
  ) => {
    doc.setFillColor(...primary);
    doc.roundedRect(margin, leftY, leftColW, 18, 4, 4, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(title, margin + 8, leftY + 12);
    leftY += 22;

    // Header row
    doc.setFillColor(...primary);
    doc.rect(margin, leftY, leftColW, 16, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.text('Description', margin + 8, leftY + 11);
    doc.text('Amount', margin + leftColW - 8, leftY + 11, { align: 'right' });
    leftY += 16;

    for (const r of rows) {
      const rowH = r.sub ? 24 : 18;
      if (r.isTotal) {
        doc.setFillColor(...accent);
        doc.rect(margin, leftY, leftColW, rowH, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
      } else {
        if (r.alt) {
          doc.setFillColor(...lightBlue);
        } else {
          doc.setFillColor(255, 255, 255);
        }
        doc.rect(margin, leftY, leftColW, rowH, 'FD');
        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'normal');
      }
      doc.setFontSize(8);
      doc.text(r.label, margin + 8, leftY + 11);
      if (r.sub) {
        doc.setFontSize(6.5);
        doc.setTextColor(100, 116, 139);
        doc.text(r.sub, margin + 8, leftY + 20);
        doc.setTextColor(15, 23, 42);
      }
      doc.setFontSize(8.5);
      doc.setFont('helvetica', r.isTotal ? 'bold' : 'normal');
      doc.text(r.value, margin + leftColW - 8, leftY + 12, { align: 'right' });
      leftY += rowH;
    }
    leftY += 12;
  };

  drawTableSection('1. Plot Amount', [
    {
      label: 'Total Plot Amount',
      value: fmtRs(q.totalPlotAmount),
      sub: `${formatNum2(q.plotSize)} sq ft x ${fmtRs(q.ratePerSqFt)}`,
    },
    { label: 'Booking Amount', value: fmtRs(q.bookingAmount), alt: true },
    { label: 'Down Payment', value: fmtRs(q.downPayment) },
    { label: 'Loan Amount', value: fmtRs(q.loanAmount), alt: true },
  ]);

  drawTableSection('2. Stamp Duty & Registration', [
    {
      label: `Stamp Duty (${q.stampDutyPercent.toFixed(0)}%)`,
      value: fmtRs(q.stampDutyAmount),
    },
    { label: 'Registration', value: fmtRs(q.registrationAmount), alt: true },
    { label: 'DSC', value: fmtRs(q.dsc) },
    {
      label: 'Stamp + Reg + DSC Total',
      value: fmtRs(q.stampDutyAmount + q.registrationAmount + q.dsc),
      isTotal: true,
    },
  ]);

  drawTableSection('3. Administrative Charges', [
    { label: 'Legal Fees', value: fmtRs(q.legalFees) },
    { label: 'Maintenance', value: fmtRs(q.maintenance), alt: true },
    { label: 'Admin Total', value: fmtRs(q.adminTotal), isTotal: true },
  ]);

  // Right column cards
  let rightY = y;

  // Payment Summary
  doc.setFillColor(...lightGreen);
  doc.setDrawColor(165, 214, 167);
  doc.roundedRect(rightColX, rightY, rightColW, 102, 6, 6, 'FD');
  doc.setFillColor(...green);
  doc.roundedRect(rightColX, rightY, rightColW, 20, 6, 6, 'F');
  doc.rect(rightColX, rightY + 12, rightColW, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Payment Summary', rightColX + 8, rightY + 13);

  const summaryKv = (sy: number, lbl: string, val: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(lbl, rightColX + 8, sy);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text(val, rightColX + rightColW - 8, sy, { align: 'right' });
  };

  summaryKv(rightY + 34, 'Plot Amount', fmtRs(q.totalPlotAmount));
  summaryKv(
    rightY + 50,
    'Stamp + Reg + DSC',
    fmtRs(q.stampDutyAmount + q.registrationAmount + q.dsc),
  );
  summaryKv(rightY + 66, 'Admin Charges', fmtRs(q.adminTotal));

  doc.setFillColor(...green);
  doc.rect(rightColX, rightY + 78, rightColW, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('GRAND TOTAL', rightColX + 8, rightY + 93);
  doc.text(fmtRs(q.finalTotalAmount), rightColX + rightColW - 8, rightY + 93, {
    align: 'right',
  });

  rightY += 116;

  // Loan Breakdown
  doc.setFillColor(...lightAmber);
  doc.setDrawColor(255, 224, 130);
  doc.roundedRect(rightColX, rightY, rightColW, 102, 6, 6, 'FD');
  doc.setFillColor(...amberDark);
  doc.roundedRect(rightColX, rightY, rightColW, 20, 6, 6, 'F');
  doc.rect(rightColX, rightY + 12, rightColW, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Loan Breakdown', rightColX + 8, rightY + 13);

  summaryKv(rightY + 34, 'Total Plot Amount', fmtRs(q.totalPlotAmount));
  summaryKv(rightY + 50, '- Booking Amount', fmtRs(q.bookingAmount));
  summaryKv(rightY + 66, '- Down Payment', fmtRs(q.downPayment));

  doc.setFillColor(...amberDark);
  doc.rect(rightColX, rightY + 78, rightColW, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('= Loan Amount', rightColX + 8, rightY + 93);
  doc.text(fmtRs(q.loanAmount), rightColX + rightColW - 8, rightY + 93, {
    align: 'right',
  });

  rightY += 116;

  // Terms & Notes
  doc.setFillColor(...lightGrey);
  doc.setDrawColor(...borderCol);
  doc.roundedRect(rightColX, rightY, rightColW, 56, 5, 5, 'FD');
  doc.setTextColor(...primary);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('Terms & Notes', rightColX + 8, rightY + 14);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('• Quotation valid for 30 days.', rightColX + 8, rightY + 28);
  doc.text('• Prices subject to change.', rightColX + 8, rightY + 39);
  doc.text('• All charges are in INR (Rs.).', rightColX + 8, rightY + 50);

  // ── GRAND TOTAL BANNER ──
  const bannerY = Math.max(leftY, rightY + 70) + 8;
  doc.setFillColor(...accent);
  doc.roundedRect(margin, bannerY, contentW, 34, 7, 7, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('FINAL TOTAL AMOUNT', margin + 16, bannerY + 21);
  doc.setFontSize(15);
  doc.text(fmtRs(q.finalTotalAmount), pageW - margin - 16, bannerY + 22, {
    align: 'right',
  });

  // ── SIGNATURES ──
  const sigY = bannerY + 60;
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('Customer Signature', margin, sigY);
  doc.line(margin, sigY + 22, margin + 110, sigY + 22);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text(
    'This is a computer-generated quotation. All amounts are in INR.',
    pageW / 2,
    sigY + 12,
    { align: 'center' },
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('Authorized Signature', pageW - margin, sigY, { align: 'right' });
  doc.line(pageW - margin - 110, sigY + 22, pageW - margin, sigY + 22);

  const safeName = (q.customerName || 'quotation').replace(/[^a-z0-9_-]/gi, '_');
  const safePlot = (q.plotNumber || 'plot').replace(/[^a-z0-9_-]/gi, '_');
  doc.save(`Quotation_${safeName}_${safePlot}.pdf`);
}
