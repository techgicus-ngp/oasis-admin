import { Timestamp } from 'firebase/firestore';
import {
  type BookingModel,
  type MapLayoutDoc,
  type PaymentModel,
  type PlotData,
  type QuotationModel,
  type SiteVisitModel,
  type UserModel,
  intOr,
  normalizeRlStatus,
  numOr,
  parseFirestoreDate,
  parseNullableFirestoreDate,
} from '../types/models';

export function userFromMap(data: Record<string, unknown>, uid: string): UserModel {
  return {
    uid,
    email: String(data.email ?? ''),
    name: String(data.name ?? ''),
    password: String(data.password ?? ''),
    role: String(data.role ?? 'employee'),
    createdDate: data.createdDate ? parseFirestoreDate(data.createdDate) : new Date(),
    isAccessGranted: Boolean(data.isAccessGranted ?? false),
    assignedSiteIds: Array.isArray(data.assignedSiteIds)
      ? data.assignedSiteIds.map(String)
      : [],
    groupName: data.groupName ? String(data.groupName) : undefined,
    companyName: data.companyName ? String(data.companyName) : undefined,
  };
}

export function userToMap(user: UserModel): Record<string, unknown> {
  return {
    uid: user.uid,
    email: user.email,
    name: user.name,
    password: user.password,
    role: user.role,
    createdDate: user.createdDate.toISOString(),
    isAccessGranted: user.isAccessGranted,
    assignedSiteIds: user.assignedSiteIds,
    ...(user.groupName ? { groupName: user.groupName } : {}),
    ...(user.companyName ? { companyName: user.companyName } : {}),
  };
}

export function plotFromDoc(data: Record<string, unknown>, id?: string): PlotData {
  const rawCorners = Array.isArray(data.corners) ? data.corners : [];
  const corners = rawCorners.map((c: Record<string, unknown>) => ({
    lat: numOr(c?.lat),
    lng: numOr(c?.lng),
  }));
  const rawCenter = (data.center as Record<string, unknown>) || {};
  const center = {
    lat: numOr(rawCenter.lat),
    lng: numOr(rawCenter.lng),
  };
  const areaSqM = numOr(data.area);
  return {
    srNo: String(data.srNo ?? ''),
    plotId: intOr(data.plotId),
    plotNo: String(data.plotNo ?? ''),
    title: String(data.title ?? ''),
    corners,
    status: String(data.status ?? 'Available'),
    area: areaSqM,
    areaSqFt: data.areaSqFt !== undefined ? numOr(data.areaSqFt) : areaSqM * 10.7639,
    dimensions: String(data.dimensions ?? ''),
    center,
    ownerName: String(data.ownerName ?? ''),
    contactPhone: String(data.contactPhone ?? ''),
    contactEmail: String(data.contactEmail ?? ''),
    createdDate: data.createdDate ? parseFirestoreDate(data.createdDate) : new Date(),
    notes: String(data.notes ?? ''),
    type: String(data.type ?? 'plot'),
    firestoreId: id,
    facing: String(data.facing ?? 'North'),
    rlStatus: normalizeRlStatus(data.rlStatus),
  };
}

export function plotToMap(plot: PlotData): Record<string, unknown> {
  return {
    srNo: plot.srNo,
    plotId: plot.plotId,
    plotNo: plot.plotNo,
    title: plot.title,
    corners: plot.corners.map((c) => ({ lat: c.lat, lng: c.lng })),
    status: plot.status,
    area: plot.area,
    areaSqFt: plot.areaSqFt,
    dimensions: plot.dimensions,
    center: { lat: plot.center.lat, lng: plot.center.lng },
    ownerName: plot.ownerName,
    contactPhone: plot.contactPhone,
    contactEmail: plot.contactEmail,
    createdDate: plot.createdDate.toISOString(),
    notes: plot.notes,
    type: plot.type,
    facing: plot.facing,
    rlStatus: plot.rlStatus,
  };
}

export function mapLayoutFromDoc(data: Record<string, unknown>, id: string): MapLayoutDoc {
  const rawPlots = Array.isArray(data.plots) ? data.plots : [];
  return {
    id,
    name: String(data.name ?? 'Unnamed'),
    createdDate: data.createdDate ? parseNullableFirestoreDate(data.createdDate) ?? undefined : undefined,
    isEnabled: data.isEnabled === undefined ? true : Boolean(data.isEnabled),
    plots: rawPlots.map((p) => plotFromDoc((p as Record<string, unknown>) || {})),
  };
}

export function quotationFromMap(data: Record<string, unknown>, id: string): QuotationModel {
  return {
    id,
    customerName: String(data.customerName ?? ''),
    mobileNumber: String(data.mobileNumber ?? ''),
    customerEmail: String(data.customerEmail ?? ''),
    address: String(data.address ?? ''),
    projectName: String(data.projectName ?? ''),
    plotNumber: String(data.plotNumber ?? ''),
    khNo: String(data.khNo ?? ''),
    dimensions: String(data.dimensions ?? ''),
    facing: String(data.facing ?? ''),
    plotSize: numOr(data.plotSize),
    ratePerSqFt: numOr(data.ratePerSqFt),
    totalPlotAmount: numOr(data.totalPlotAmount),
    bookingAmount: numOr(data.bookingAmount),
    downPayment: numOr(data.downPayment),
    downPaymentPercent:
      data.downPaymentPercent !== undefined ? numOr(data.downPaymentPercent) : undefined,
    loanAmount: numOr(data.loanAmount),
    stampDutyPercent: numOr(data.stampDutyPercent, 6),
    stampDutyAmount: numOr(data.stampDutyAmount),
    registrationPercent: numOr(data.registrationPercent),
    registrationAmount: numOr(data.registrationAmount),
    dsc: numOr(data.dsc),
    legalFees: numOr(data.legalFees),
    maintenance: numOr(data.maintenance),
    adminTotal: numOr(data.adminTotal),
    corpusFund: numOr(data.corpusFund),
    finalTotalAmount: numOr(data.finalTotalAmount),
    quotationDate: parseFirestoreDate(data.quotationDate),
    payDaysDuration: intOr(data.payDaysDuration, 30),
    payMonthsDuration: intOr(data.payMonthsDuration, 1),
    createdByUid: String(data.createdByUid ?? ''),
    createdByName: String(data.createdByName ?? ''),
    siteId: String(data.siteId ?? ''),
    status: String(data.status ?? 'quotation'),
    paymentDate: parseNullableFirestoreDate(data.paymentDate),
  };
}

export function quotationToMap(q: QuotationModel): Record<string, unknown> {
  return {
    customerName: q.customerName,
    mobileNumber: q.mobileNumber,
    ...(q.customerEmail !== undefined ? { customerEmail: q.customerEmail } : {}),
    address: q.address,
    projectName: q.projectName,
    plotNumber: q.plotNumber,
    khNo: q.khNo,
    ...(q.dimensions !== undefined ? { dimensions: q.dimensions } : {}),
    ...(q.facing !== undefined ? { facing: q.facing } : {}),
    plotSize: q.plotSize,
    ratePerSqFt: q.ratePerSqFt,
    totalPlotAmount: q.totalPlotAmount,
    bookingAmount: q.bookingAmount,
    downPayment: q.downPayment,
    ...(q.downPaymentPercent !== undefined ? { downPaymentPercent: q.downPaymentPercent } : {}),
    loanAmount: q.loanAmount,
    stampDutyPercent: q.stampDutyPercent,
    stampDutyAmount: q.stampDutyAmount,
    registrationPercent: q.registrationPercent,
    registrationAmount: q.registrationAmount,
    dsc: q.dsc,
    legalFees: q.legalFees,
    maintenance: q.maintenance,
    adminTotal: q.adminTotal,
    corpusFund: q.corpusFund,
    finalTotalAmount: q.finalTotalAmount,
    quotationDate: Timestamp.fromDate(q.quotationDate),
    payDaysDuration: q.payDaysDuration,
    payMonthsDuration: q.payMonthsDuration,
    createdByUid: q.createdByUid,
    createdByName: q.createdByName,
    siteId: q.siteId,
    status: q.status,
    paymentDate: q.paymentDate ? Timestamp.fromDate(q.paymentDate) : null,
  };
}

export function bookingFromMap(data: Record<string, unknown>, id: string): BookingModel {
  return {
    id,
    quotationId: data.quotationId ? String(data.quotationId) : null,
    siteId: String(data.siteId ?? ''),
    customerName: String(data.customerName ?? ''),
    mobileNumber: String(data.mobileNumber ?? ''),
    address: String(data.address ?? ''),
    projectName: String(data.projectName ?? ''),
    plotNumber: String(data.plotNumber ?? ''),
    khNo: String(data.khNo ?? ''),
    plotSize: numOr(data.plotSize),
    ratePerSqFt: numOr(data.ratePerSqFt),
    totalPlotAmount: numOr(data.totalPlotAmount),
    bookingAmount: numOr(data.bookingAmount),
    downPayment: numOr(data.downPayment),
    loanAmount: numOr(data.loanAmount),
    stampDutyAmount: numOr(data.stampDutyAmount),
    registrationAmount: numOr(data.registrationAmount),
    dsc: numOr(data.dsc),
    legalFees: numOr(data.legalFees),
    maintenance: numOr(data.maintenance),
    adminTotal: numOr(data.adminTotal),
    corpusFund: numOr(data.corpusFund),
    finalTotalAmount: numOr(data.finalTotalAmount),
    totalPaid: numOr(data.totalPaid),
    bookingDate: parseFirestoreDate(data.bookingDate),
    payDaysDuration: intOr(data.payDaysDuration, 30),
    payMonthsDuration: intOr(data.payMonthsDuration, 1),
    status: String(data.status ?? 'active'),
    paymentStatus: String(data.paymentStatus ?? 'pending'),
    source: String(data.source ?? 'manual'),
    createdByUid: String(data.createdByUid ?? ''),
    createdByName: String(data.createdByName ?? ''),
    createdAt: parseFirestoreDate(data.createdAt),
  };
}

export function bookingToMap(b: BookingModel): Record<string, unknown> {
  return {
    quotationId: b.quotationId ?? null,
    siteId: b.siteId,
    customerName: b.customerName,
    mobileNumber: b.mobileNumber,
    address: b.address,
    projectName: b.projectName,
    plotNumber: b.plotNumber,
    khNo: b.khNo,
    plotSize: b.plotSize,
    ratePerSqFt: b.ratePerSqFt,
    totalPlotAmount: b.totalPlotAmount,
    bookingAmount: b.bookingAmount,
    downPayment: b.downPayment,
    loanAmount: b.loanAmount,
    stampDutyAmount: b.stampDutyAmount,
    registrationAmount: b.registrationAmount,
    dsc: b.dsc,
    legalFees: b.legalFees,
    maintenance: b.maintenance,
    adminTotal: b.adminTotal,
    corpusFund: b.corpusFund,
    finalTotalAmount: b.finalTotalAmount,
    totalPaid: b.totalPaid,
    bookingDate: Timestamp.fromDate(b.bookingDate),
    payDaysDuration: b.payDaysDuration,
    payMonthsDuration: b.payMonthsDuration,
    status: b.status,
    paymentStatus: b.paymentStatus,
    source: b.source,
    createdByUid: b.createdByUid,
    createdByName: b.createdByName,
    createdAt: Timestamp.fromDate(b.createdAt),
  };
}

export function paymentFromMap(data: Record<string, unknown>, id: string): PaymentModel {
  return {
    id,
    bookingId: String(data.bookingId ?? ''),
    siteId: String(data.siteId ?? ''),
    customerName: String(data.customerName ?? ''),
    amount: numOr(data.amount),
    paymentDate: parseFirestoreDate(data.paymentDate),
    mode: String(data.mode ?? 'Cash'),
    referenceNumber: String(data.referenceNumber ?? ''),
    note: String(data.note ?? ''),
    receivedByUid: String(data.receivedByUid ?? ''),
    receivedByName: String(data.receivedByName ?? ''),
    createdAt: parseFirestoreDate(data.createdAt),
  };
}

export function paymentToMap(p: PaymentModel): Record<string, unknown> {
  return {
    bookingId: p.bookingId,
    siteId: p.siteId,
    customerName: p.customerName,
    amount: p.amount,
    paymentDate: Timestamp.fromDate(p.paymentDate),
    mode: p.mode,
    referenceNumber: p.referenceNumber,
    note: p.note,
    receivedByUid: p.receivedByUid,
    receivedByName: p.receivedByName,
    createdAt: Timestamp.fromDate(p.createdAt),
  };
}

export function siteVisitFromMap(data: Record<string, unknown>, docId: string): SiteVisitModel {
  return {
    id: docId,
    employeeId: String(data.employeeId ?? ''),
    employeeName: String(data.employeeName ?? ''),
    customerName: String(data.customerName ?? ''),
    customerPhone: String(data.customerPhone ?? ''),
    projectInterest: String(data.projectInterest ?? ''),
    plotNumber: String(data.plotNumber ?? ''),
    remarks: String(data.remarks ?? ''),
    selfieBase64: String(data.selfieBase64 ?? ''),
    latitude: numOr(data.latitude),
    longitude: numOr(data.longitude),
    locationAddress: String(data.locationAddress ?? ''),
    visitDate: parseFirestoreDate(data.visitDate),
  };
}
