import { jsPDF } from 'jspdf';
import { env } from '../config/env';
import {
  type QuotationModel,
  getQuotationAdminTotal,
  getQuotationDownPaymentPercent,
  getQuotationFinalTotal,
  getQuotationStampRegDscTotal,
} from '../types/models';
import { formatDateMedium, formatNum0, formatNum2 } from '../utils/formatters';

function fmtRs(val: number): string {
  return `Rs. ${formatNum0(val)}`;
}

interface LoadedLogo {
  dataUrl: string;
  format: 'PNG' | 'JPEG';
  width: number;
  height: number;
}

async function loadLogo(): Promise<LoadedLogo | null> {
  try {
    const res = await fetch(env.branding.logoPath);
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.type.startsWith('image/')) return null;

    const dataUrl = await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
    if (!dataUrl) return null;

    const dims = await new Promise<{ width: number; height: number }>((resolve) => {
      const img = new Image();
      img.onload = () =>
        resolve({
          width: img.naturalWidth || 1,
          height: img.naturalHeight || 1,
        });
      img.onerror = () => resolve({ width: 1, height: 1 });
      img.src = dataUrl;
    });

    return {
      dataUrl,
      format: dataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG',
      width: dims.width,
      height: dims.height,
    };
  } catch {
    return null;
  }
}

export async function downloadQuotationPdf(q: QuotationModel): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth(); // 595.28
  const margin = 28;
  const contentW = pageW - margin * 2;

  const primaryBlue: [number, number, number] = [21, 101, 192]; // #1565C0
  const deepNavy: [number, number, number] = [13, 59, 142]; // #0D3B8E
  const softBlueCard: [number, number, number] = [238, 245, 253]; // #EEF5FD
  const softBlueRow: [number, number, number] = [232, 241, 252]; // #E8F1FC
  const softSlateCard: [number, number, number] = [242, 246, 251]; // #F2F6FB
  const borderBlue: [number, number, number] = [210, 224, 242];
  const goldAccent: [number, number, number] = [181, 148, 91]; // #B5945B
  const green: [number, number, number] = [46, 125, 50]; // #2E7D32
  const lightGreen: [number, number, number] = [238, 248, 239]; // #EEF8EF
  const borderGreen: [number, number, number] = [183, 223, 186];
  const orange: [number, number, number] = [245, 124, 0]; // #F57C00
  const lightOrange: [number, number, number] = [255, 248, 235]; // #FFF8EB
  const borderOrange: [number, number, number] = [255, 224, 178];
  const darkText: [number, number, number] = [15, 23, 42];
  const mutedText: [number, number, number] = [100, 116, 139];

  const stampRegDscTotal = getQuotationStampRegDscTotal(q);
  const adminTotal = getQuotationAdminTotal(q);
  const finalTotal = getQuotationFinalTotal(q);
  const downPct = getQuotationDownPaymentPercent(q);

  // ── WHITE HEADER + GOLD ACCENT LINE ──
  const logo = await loadLogo();
  let titleX = margin;
  if (logo) {
    try {
      const maxW = 58;
      const maxH = 52;
      const ratio = Math.min(maxW / logo.width, maxH / logo.height);
      const drawW = logo.width * ratio;
      const drawH = logo.height * ratio;
      const logoX = margin + (maxW - drawW) / 2;
      const logoY = 20 + (maxH - drawH) / 2;
      doc.addImage(logo.dataUrl, logo.format, logoX, logoY, drawW, drawH);

      doc.setDrawColor(215, 222, 232);
      doc.setLineWidth(0.8);
      doc.line(margin + 66, 22, margin + 66, 74);
      titleX = margin + 78;
    } catch {
      titleX = margin;
    }
  }

  doc.setTextColor(...goldAccent);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('PLOT PRICE QUOTATION', titleX, 39);

  doc.setTextColor(...deepNavy);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(
    (q.projectName || env.branding.companyName || 'OASIS GROUP').toUpperCase(),
    titleX,
    62,
  );

  // Top-right Quotation meta
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Q U O T A T I O N', pageW - margin, 32, { align: 'right' });

  const metaLabelX = pageW - margin - 110;
  const drawHeaderMeta = (rowY: number, label: string, val: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...mutedText);
    doc.text(label, metaLabelX, rowY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...darkText);
    doc.text(val, pageW - margin, rowY, { align: 'right' });
  };

  drawHeaderMeta(48, 'DATE', formatDateMedium(q.quotationDate));
  drawHeaderMeta(60, 'REF NO.', q.id ? q.id.slice(0, 8).toUpperCase() : 'DRAFT');
  drawHeaderMeta(72, 'PLOT NO.', q.plotNumber || '—');

  // Gold horizontal line
  doc.setDrawColor(...goldAccent);
  doc.setLineWidth(1.1);
  doc.line(margin, 86, pageW - margin, 86);
  doc.setLineWidth(0.5);

  // ── CUSTOMER DETAILS + PROJECT DETAILS CARDS ──
  const cardsY = 100;
  const cardGap = 14;
  const halfW = (contentW - cardGap) / 2;
  const cardH = 132;
  const rightCardX = margin + halfW + cardGap;

  // Left: CUSTOMER DETAILS
  doc.setFillColor(...softBlueCard);
  doc.setDrawColor(...borderBlue);
  doc.roundedRect(margin, cardsY, halfW, cardH, 6, 6, 'FD');
  doc.setFillColor(...primaryBlue);
  doc.roundedRect(margin, cardsY, halfW, 24, 6, 6, 'F');
  doc.rect(margin, cardsY + 14, halfW, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('CUSTOMER DETAILS', margin + 12, cardsY + 15.5);

  const drawCardKv = (x: number, w: number, rowY: number, label: string, val: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...mutedText);
    doc.text(`${label}:`, x + 12, rowY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...darkText);
    const lines = doc.splitTextToSize(val || '—', w - 90);
    doc.text(lines[0] ?? '—', x + w - 12, rowY, { align: 'right' });
  };

  drawCardKv(margin, halfW, cardsY + 42, 'Name', q.customerName);
  drawCardKv(margin, halfW, cardsY + 62, 'Mobile', q.mobileNumber);
  drawCardKv(margin, halfW, cardsY + 82, 'Email', q.customerEmail ?? '');
  drawCardKv(margin, halfW, cardsY + 102, 'Address', q.address);

  // Right: PROJECT DETAILS
  doc.setFillColor(...softSlateCard);
  doc.setDrawColor(...borderBlue);
  doc.roundedRect(rightCardX, cardsY, halfW, cardH, 6, 6, 'FD');
  doc.setFillColor(...deepNavy);
  doc.roundedRect(rightCardX, cardsY, halfW, 24, 6, 6, 'F');
  doc.rect(rightCardX, cardsY + 14, halfW, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('PROJECT DETAILS', rightCardX + 12, cardsY + 15.5);

  drawCardKv(rightCardX, halfW, cardsY + 39, 'Project', q.projectName);
  drawCardKv(rightCardX, halfW, cardsY + 53, 'Plot No.', q.plotNumber);
  drawCardKv(rightCardX, halfW, cardsY + 67, 'Plot Size', `${formatNum2(q.plotSize)} sq ft`);
  drawCardKv(rightCardX, halfW, cardsY + 81, 'Dimensions', q.dimensions || '—');
  drawCardKv(rightCardX, halfW, cardsY + 95, 'Facing', q.facing || '—');
  drawCardKv(rightCardX, halfW, cardsY + 109, 'Rate', `${fmtRs(q.ratePerSqFt)} / sq ft`);
  drawCardKv(rightCardX, halfW, cardsY + 123, 'Prepared by', q.createdByName);

  // ── TWO-COLUMN TABLES & SUMMARY CARDS ──
  const bodyY = cardsY + cardH + 16; // 248
  const colGap = 14;
  const leftColW = contentW * 0.525;
  const rightColX = margin + leftColW + colGap;
  const rightColW = contentW - leftColW - colGap;

  let leftY = bodyY;
  const drawTableSection = (
    title: string,
    rows: Array<{ label: string; value: string; isTotal?: boolean; alt?: boolean; sub?: string }>,
  ) => {
    // Section Pill Header
    doc.setFillColor(...primaryBlue);
    doc.roundedRect(margin, leftY, leftColW, 19, 4, 4, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(title.toUpperCase(), margin + 10, leftY + 12.5);
    leftY += 22;

    // Column Header Row
    doc.setFillColor(...primaryBlue);
    doc.rect(margin, leftY, leftColW, 19, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('DESCRIPTION', margin + 10, leftY + 12);
    doc.text('AMOUNT', margin + leftColW - 10, leftY + 12, { align: 'right' });
    leftY += 19;

    for (const r of rows) {
      const rowH = r.sub ? 28 : r.isTotal ? 23 : 21;
      if (r.isTotal) {
        doc.setFillColor(...deepNavy);
        doc.rect(margin, leftY, leftColW, rowH, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.text(r.label, margin + 10, leftY + 14.5);
        doc.text(r.value, margin + leftColW - 10, leftY + 14.5, { align: 'right' });
      } else {
        doc.setDrawColor(...borderBlue);
        if (r.alt) {
          doc.setFillColor(...softBlueRow);
        } else {
          doc.setFillColor(255, 255, 255);
        }
        doc.rect(margin, leftY, leftColW, rowH, 'FD');

        doc.setTextColor(...darkText);
        doc.setFont('helvetica', r.sub ? 'bold' : 'normal');
        doc.setFontSize(8);
        doc.text(r.label, margin + 10, leftY + (r.sub ? 11.5 : 13.5));

        if (r.sub) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(6.5);
          doc.setTextColor(...mutedText);
          doc.text(r.sub, margin + 10, leftY + 21.5);
        }

        doc.setTextColor(...darkText);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.text(r.value, margin + leftColW - 10, leftY + (r.sub ? 15.5 : 13.5), {
          align: 'right',
        });
      }
      leftY += rowH;
    }
    leftY += 14;
  };

  drawTableSection('1. Plot Amount', [
    {
      label: 'Total Plot Amount',
      value: fmtRs(q.totalPlotAmount),
      sub: `${formatNum2(q.plotSize)} sq ft x ${fmtRs(q.ratePerSqFt)}`,
    },
    { label: 'Booking Amount', value: fmtRs(q.bookingAmount), alt: true },
    { label: `Down Payment (${downPct}%)`, value: fmtRs(q.downPayment) },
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
      value: fmtRs(stampRegDscTotal),
      isTotal: true,
    },
  ]);

  drawTableSection('3. Administrative Charges', [
    { label: 'Legal Fees', value: fmtRs(q.legalFees) },
    { label: 'Maintenance', value: fmtRs(q.maintenance), alt: true },
    { label: 'Admin Total', value: fmtRs(adminTotal), isTotal: true },
  ]);

  // Right Column Cards
  let rightY = bodyY;

  const drawSummaryCard = (opts: {
    title: string;
    headerColor: [number, number, number];
    bgColor: [number, number, number];
    borderColor: [number, number, number];
    rows: Array<[string, string]>;
    footerLabel: string;
    footerValue: string;
  }) => {
    const h = 114;
    doc.setFillColor(...opts.bgColor);
    doc.setDrawColor(...opts.borderColor);
    doc.roundedRect(rightColX, rightY, rightColW, h, 6, 6, 'FD');

    doc.setFillColor(...opts.headerColor);
    doc.roundedRect(rightColX, rightY, rightColW, 24, 6, 6, 'F');
    doc.rect(rightColX, rightY + 14, rightColW, 10, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(opts.title.toUpperCase(), rightColX + 12, rightY + 15.5);

    opts.rows.forEach(([lbl, val], idx) => {
      const rowY = rightY + 41 + idx * 17;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text(lbl, rightColX + 12, rowY);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...darkText);
      doc.text(val, rightColX + rightColW - 12, rowY, { align: 'right' });
    });

    const footY = rightY + h - 26;
    doc.setFillColor(...opts.headerColor);
    doc.rect(rightColX, footY, rightColW, 16, 'F');
    doc.roundedRect(rightColX, footY, rightColW, 26, 6, 6, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(opts.footerLabel, rightColX + 12, footY + 16.5);
    doc.text(opts.footerValue, rightColX + rightColW - 12, footY + 16.5, { align: 'right' });

    rightY += h + 14;
  };

  drawSummaryCard({
    title: 'Payment Summary',
    headerColor: green,
    bgColor: lightGreen,
    borderColor: borderGreen,
    rows: [
      ['Plot Amount', fmtRs(q.totalPlotAmount)],
      ['Stamp + Reg + DSC', fmtRs(stampRegDscTotal)],
      ['Admin Charges', fmtRs(adminTotal)],
    ],
    footerLabel: 'GRAND TOTAL',
    footerValue: fmtRs(finalTotal),
  });

  drawSummaryCard({
    title: 'Loan Breakdown',
    headerColor: orange,
    bgColor: lightOrange,
    borderColor: borderOrange,
    rows: [
      ['Total Plot Amount', fmtRs(q.totalPlotAmount)],
      ['- Booking Amount', fmtRs(q.bookingAmount)],
      [`- Down Payment (${downPct}%)`, fmtRs(q.downPayment)],
    ],
    footerLabel: '= Loan Amount',
    footerValue: fmtRs(q.loanAmount),
  });

  // Terms & Notes
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(...borderBlue);
  doc.roundedRect(rightColX, rightY, rightColW, 74, 6, 6, 'FD');
  doc.setTextColor(...primaryBlue);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Terms & Notes', rightColX + 12, rightY + 16);
  doc.setTextColor(...mutedText);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('• Quotation valid for 30 days.', rightColX + 12, rightY + 32);
  doc.text('• Prices subject to change.', rightColX + 12, rightY + 46);
  doc.text('• All charges are in INR (Rs.).', rightColX + 12, rightY + 60);

  // ── FINAL TOTAL AMOUNT BANNER ──
  const bannerY = Math.max(leftY, rightY + 86) + 12;
  doc.setFillColor(...deepNavy);
  doc.roundedRect(margin, bannerY, contentW, 42, 8, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('FINAL TOTAL AMOUNT', margin + 18, bannerY + 25.5);
  doc.setFontSize(17);
  doc.text(fmtRs(finalTotal), pageW - margin - 18, bannerY + 26.5, { align: 'right' });

  // ── SIGNATURES ──
  const sigY = bannerY + 66;
  doc.setTextColor(...mutedText);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('CUSTOMER SIGNATURE', margin, sigY);
  doc.setDrawColor(180, 192, 208);
  doc.line(margin, sigY + 28, margin + 135, sigY + 28);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(
    'This is a computer-generated quotation. All amounts are in INR.',
    pageW / 2,
    sigY + 12,
    { align: 'center' },
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('AUTHORIZED SIGNATURE', pageW - margin, sigY, { align: 'right' });
  doc.line(pageW - margin - 135, sigY + 28, pageW - margin, sigY + 28);

  const safeName = (q.customerName || 'quotation').replace(/[^a-z0-9_-]/gi, '_');
  const safePlot = (q.plotNumber || 'plot').replace(/[^a-z0-9_-]/gi, '_');
  doc.save(`Quotation_${safeName}_${safePlot}.pdf`);
}
