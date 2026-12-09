import {
  type BookingModel,
  type QuotationModel,
  getBookingBalanceDue,
} from '../types/models';

export type CustomerStage = 'enquiry' | 'booked' | 'registered' | 'cancelled';

export interface CustomerJourney {
  key: string;
  customerName: string;
  mobileNumber: string;
  quotations: QuotationModel[]; // newest first
  bookings: BookingModel[]; // newest first
  stage: CustomerStage;
  value: number;
  totalPaid: number;
  totalDue: number;
  projectLabel: string;
  lastActivity: Date;
}

function normalizeKey(customerName: string, mobileNumber: string): string {
  const digits = mobileNumber.replace(/\D/g, '');
  if (digits.length > 0) return `m:${digits}`;
  return `n:${customerName.trim().toLowerCase()}`;
}

function computeStage(quotations: QuotationModel[], bookings: BookingModel[]): CustomerStage {
  const hasRegistered = bookings.some((b) => b.status === 'registered');
  const hasActive = bookings.some((b) => b.status === 'active');
  const hasPendingQuotation = quotations.some((q) => q.status === 'quotation');
  const allCancelled = bookings.length > 0 && bookings.every((b) => b.status === 'cancelled');

  if (hasRegistered) return 'registered';
  if (hasActive) return 'booked';
  if (allCancelled && !hasPendingQuotation) return 'cancelled';
  return 'enquiry';
}

export function buildCustomerJourneys(
  quotations: QuotationModel[],
  bookings: BookingModel[],
): CustomerJourney[] {
  const qByKey = new Map<string, QuotationModel[]>();
  const bByKey = new Map<string, BookingModel[]>();
  const nameByKey = new Map<string, string>();
  const mobileByKey = new Map<string, string>();

  for (const q of quotations) {
    const key = normalizeKey(q.customerName, q.mobileNumber);
    if (!qByKey.has(key)) qByKey.set(key, []);
    qByKey.get(key)!.push(q);
    if (!nameByKey.has(key)) nameByKey.set(key, q.customerName);
    if (!mobileByKey.has(key)) mobileByKey.set(key, q.mobileNumber);
  }

  for (const b of bookings) {
    const key = normalizeKey(b.customerName, b.mobileNumber);
    if (!bByKey.has(key)) bByKey.set(key, []);
    bByKey.get(key)!.push(b);
    if (!nameByKey.has(key)) nameByKey.set(key, b.customerName);
    if (!mobileByKey.has(key)) mobileByKey.set(key, b.mobileNumber);
  }

  const keys = new Set([...qByKey.keys(), ...bByKey.keys()]);
  const result: CustomerJourney[] = [];

  keys.forEach((key) => {
    const qs = [...(qByKey.get(key) ?? [])].sort(
      (a, b) => b.quotationDate.getTime() - a.quotationDate.getTime(),
    );
    const bs = [...(bByKey.get(key) ?? [])].sort(
      (a, b) => b.bookingDate.getTime() - a.bookingDate.getTime(),
    );

    const value =
      bs.length > 0
        ? bs[0].finalTotalAmount
        : qs.length > 0
          ? qs[0].finalTotalAmount
          : 0;
    const totalPaid = bs.reduce((sum, b) => sum + b.totalPaid, 0);
    const totalDue = bs.reduce((sum, b) => sum + getBookingBalanceDue(b), 0);
    const projectLabel =
      bs.length > 0
        ? `${bs[0].projectName} • Plot ${bs[0].plotNumber}`
        : qs.length > 0
          ? `${qs[0].projectName} • Plot ${qs[0].plotNumber}`
          : '—';

    const dates = [
      ...qs.map((q) => q.quotationDate.getTime()),
      ...bs.map((b) => b.bookingDate.getTime()),
    ];
    const lastActivity =
      dates.length > 0 ? new Date(Math.max(...dates)) : new Date(0);

    result.push({
      key,
      customerName: nameByKey.get(key) ?? '',
      mobileNumber: mobileByKey.get(key) ?? '',
      quotations: qs,
      bookings: bs,
      stage: computeStage(qs, bs),
      value,
      totalPaid,
      totalDue,
      projectLabel,
      lastActivity,
    });
  });

  result.sort((a, b) => b.lastActivity.getTime() - a.lastActivity.getTime());
  return result;
}

export function getStageCounts(customers: CustomerJourney[]): Record<CustomerStage, number> {
  const counts: Record<CustomerStage, number> = {
    enquiry: 0,
    booked: 0,
    registered: 0,
    cancelled: 0,
  };
  for (const c of customers) {
    counts[c.stage] += 1;
  }
  return counts;
}

export function getStageValues(customers: CustomerJourney[]): Record<CustomerStage, number> {
  const values: Record<CustomerStage, number> = {
    enquiry: 0,
    booked: 0,
    registered: 0,
    cancelled: 0,
  };
  for (const c of customers) {
    values[c.stage] += c.value;
  }
  return values;
}

export function getConversionRate(customers: CustomerJourney[]): number {
  const everQuoted = customers.filter(
    (c) => c.quotations.length > 0 || c.bookings.length > 0,
  );
  if (everQuoted.length === 0) return 0;
  const converted = everQuoted.filter(
    (c) => c.stage === 'booked' || c.stage === 'registered',
  ).length;
  return converted / everQuoted.length;
}
