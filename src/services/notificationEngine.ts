import {
  type BookingModel,
  type QuotationModel,
  getBookingBalanceDue,
  getBookingPayByMonthsDate,
  getQuotationPayByDaysDate,
  getQuotationPayByMonthsDate,
} from '../types/models';

export type DueUrgency = 'overdue' | 'dueSoon' | 'upcoming';

export interface DueItem {
  id: string;
  type: 'Quotation' | 'Booking';
  subtype: 'Down Payment' | 'Balance Payment' | 'Booking Balance';
  customerName: string;
  reference: string;
  dueDate: Date;
  amount: number;
  quotationId?: string;
  bookingId?: string;
  urgency: DueUrgency;
}

export const DUE_SOON_WINDOW_DAYS = 7;

export function urgencyForDueDate(due: Date): DueUrgency {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  if (dueDay.getTime() < today.getTime()) return 'overdue';

  const soonCutoff = new Date(today.getTime());
  soonCutoff.setDate(soonCutoff.getDate() + DUE_SOON_WINDOW_DAYS);
  if (dueDay.getTime() <= soonCutoff.getTime()) return 'dueSoon';

  return 'upcoming';
}

export function buildDueItems(
  quotations: QuotationModel[],
  bookings: BookingModel[],
): DueItem[] {
  const items: DueItem[] = [];

  for (const q of quotations) {
    if (q.status !== 'quotation' || q.totalPlotAmount <= 0) continue;
    const reference = `${q.projectName} • Plot ${q.plotNumber}`;
    const downDue = getQuotationPayByDaysDate(q);
    const balDue = getQuotationPayByMonthsDate(q);

    items.push({
      id: `${q.id}_down`,
      type: 'Quotation',
      subtype: 'Down Payment',
      customerName: q.customerName,
      reference,
      dueDate: downDue,
      amount: q.downPayment,
      quotationId: q.id,
      urgency: urgencyForDueDate(downDue),
    });
    items.push({
      id: `${q.id}_balance`,
      type: 'Quotation',
      subtype: 'Balance Payment',
      customerName: q.customerName,
      reference,
      dueDate: balDue,
      amount: q.loanAmount,
      quotationId: q.id,
      urgency: urgencyForDueDate(balDue),
    });
  }

  for (const b of bookings) {
    if (b.status === 'cancelled') continue;
    const balance = getBookingBalanceDue(b);
    if (balance <= 0) continue;
    const due = getBookingPayByMonthsDate(b);
    items.push({
      id: `${b.id}_balance`,
      type: 'Booking',
      subtype: 'Booking Balance',
      customerName: b.customerName,
      reference: `${b.projectName} • Plot ${b.plotNumber}`,
      dueDate: due,
      amount: balance,
      bookingId: b.id,
      urgency: urgencyForDueDate(due),
    });
  }

  items.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  return items;
}

export function getDueBadgeCount(items: DueItem[]): number {
  return items.filter((i) => i.urgency !== 'upcoming').length;
}
