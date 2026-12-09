import { Timestamp } from 'firebase/firestore';

export type UserRole = 'admin' | 'employee' | 'accountant';

export interface UserModel {
  uid: string;
  email: string;
  name: string;
  password: string;
  role: UserRole | string;
  createdDate: Date;
  isAccessGranted: boolean;
  assignedSiteIds: string[];
  groupName?: string;
  companyName?: string;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export const RL_STATUS_OPTIONS = ['Pending', 'Approved'] as const;
export type RlStatus = (typeof RL_STATUS_OPTIONS)[number];

export function normalizeRlStatus(v: unknown): RlStatus {
  const s = String(v ?? '').trim().toLowerCase();
  return s === 'approved' ? 'Approved' : 'Pending';
}

export interface PlotData {
  srNo: string;
  corners: LatLng[];
  status: string; // 'Available' | 'Booked' | 'Sold' | 'Reserved'
  area: number; // sqm
  areaSqFt: number; // sqft
  dimensions: string;
  center: LatLng;
  ownerName: string;
  contactPhone: string;
  contactEmail: string;
  createdDate: Date;
  notes: string;
  type: string; // 'plot' | 'road' | 'open space'
  firestoreId?: string;
  plotId: number;
  plotNo: string;
  title: string;
  facing: string;
  rlStatus: RlStatus;
}

export interface MapLayoutDoc {
  id: string;
  name: string;
  createdDate?: Date;
  isEnabled: boolean;
  plots: PlotData[];
}

export interface QuotationModel {
  id?: string;
  customerName: string;
  mobileNumber: string;
  address: string;
  projectName: string;
  plotNumber: string;
  khNo: string;
  plotSize: number;
  ratePerSqFt: number;
  totalPlotAmount: number;
  bookingAmount: number;
  downPayment: number;
  loanAmount: number;
  stampDutyPercent: number;
  stampDutyAmount: number;
  registrationPercent: number;
  registrationAmount: number;
  dsc: number;
  legalFees: number;
  maintenance: number;
  adminTotal: number;
  corpusFund: number;
  finalTotalAmount: number;
  quotationDate: Date;
  payDaysDuration: number; // 15 | 30
  payMonthsDuration: number; // 1 | 2 | 3
  createdByUid: string;
  createdByName: string;
  siteId: string;
  status: string; // 'quotation' | 'booked' | 'sold'
  paymentDate?: Date | null;
}

export type BookingStatus = 'active' | 'registered' | 'cancelled';
export type PaymentStatus = 'pending' | 'partial' | 'completed';

export interface BookingModel {
  id?: string;
  quotationId?: string | null;
  siteId: string;
  customerName: string;
  mobileNumber: string;
  address: string;
  projectName: string;
  plotNumber: string;
  khNo: string;
  plotSize: number;
  ratePerSqFt: number;
  totalPlotAmount: number;
  bookingAmount: number;
  downPayment: number;
  loanAmount: number;
  stampDutyAmount: number;
  registrationAmount: number;
  dsc: number;
  legalFees: number;
  maintenance: number;
  adminTotal: number;
  corpusFund: number;
  finalTotalAmount: number;
  totalPaid: number;
  bookingDate: Date;
  payDaysDuration: number;
  payMonthsDuration: number;
  status: BookingStatus | string;
  paymentStatus: PaymentStatus | string;
  source: 'quotation' | 'manual' | string;
  createdByUid: string;
  createdByName: string;
  createdAt: Date;
}

export const PAYMENT_MODES = [
  'Cash',
  'Cheque',
  'Bank Transfer',
  'UPI',
  'Loan Disbursement',
  'Other',
] as const;

export interface PaymentModel {
  id?: string;
  bookingId: string;
  siteId: string;
  customerName: string;
  amount: number;
  paymentDate: Date;
  mode: string;
  referenceNumber: string;
  note: string;
  receivedByUid: string;
  receivedByName: string;
  createdAt: Date;
}

export interface SiteVisitModel {
  id: string;
  employeeId: string;
  employeeName: string;
  customerName: string;
  customerPhone: string;
  projectInterest: string;
  plotNumber: string;
  remarks: string;
  selfieBase64: string;
  latitude: number;
  longitude: number;
  locationAddress: string;
  visitDate: Date;
}

// ─── Date & calculation helpers matching Dart models ─────────────────────────

export function addDays(date: Date, days: number): Date {
  const d = new Date(date.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

export function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, date.getDate());
}

export function getQuotationPayByDaysDate(q: QuotationModel): Date {
  return addDays(q.quotationDate, q.payDaysDuration);
}

export function getQuotationPayByMonthsDate(q: QuotationModel): Date {
  return addMonths(q.quotationDate, q.payMonthsDuration);
}

export function getBookingBalanceDue(b: BookingModel): number {
  return Math.max(0, b.finalTotalAmount - b.totalPaid);
}

export function getBookingPaymentProgress(b: BookingModel): number {
  if (b.finalTotalAmount <= 0) return 0;
  return Math.min(1, Math.max(0, b.totalPaid / b.finalTotalAmount));
}

export function getBookingPayByDaysDate(b: BookingModel): Date {
  return addDays(b.bookingDate, b.payDaysDuration);
}

export function getBookingPayByMonthsDate(b: BookingModel): Date {
  return addMonths(b.bookingDate, b.payMonthsDuration);
}

export function paymentStatusFor(paid: number, total: number): PaymentStatus {
  if (total <= 0) return 'pending';
  if (paid <= 0) return 'pending';
  if (paid >= total) return 'completed';
  return 'partial';
}

export function parseFirestoreDate(v: unknown): Date {
  if (!v) return new Date();
  if (v instanceof Timestamp) return v.toDate();
  if (v instanceof Date) return v;
  if (typeof v === 'object' && v !== null && 'toDate' in v && typeof (v as { toDate: () => Date }).toDate === 'function') {
    return (v as { toDate: () => Date }).toDate();
  }
  if (typeof v === 'object' && v !== null && 'seconds' in v) {
    return new Date(((v as { seconds: number }).seconds || 0) * 1000);
  }
  if (typeof v === 'string') {
    const parsed = new Date(v);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  }
  return new Date();
}

export function parseNullableFirestoreDate(v: unknown): Date | null {
  if (!v) return null;
  if (v instanceof Timestamp) return v.toDate();
  if (typeof v === 'object' && v !== null && 'toDate' in v && typeof (v as { toDate: () => Date }).toDate === 'function') {
    return (v as { toDate: () => Date }).toDate();
  }
  if (typeof v === 'string') {
    const parsed = new Date(v);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

export function numOr(v: unknown, fallback = 0): number {
  if (typeof v === 'number' && !Number.isNaN(v)) return v;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function intOr(v: unknown, fallback = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return Math.trunc(v);
  const n = parseInt(String(v ?? ''), 10);
  return Number.isFinite(n) ? n : fallback;
}
