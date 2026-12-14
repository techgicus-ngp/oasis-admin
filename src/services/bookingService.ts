import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { env } from '../config/env';
import { db } from '../firebase';
import {
  type BookingModel,
  type QuotationModel,
  type UserModel,
  getQuotationAdminTotal,
  getQuotationFinalTotal,
} from '../types/models';
import { bookingFromMap, bookingToMap } from './mappers';
import { mapService } from './mapService';
import { quotationService } from './quotationService';

function sortDesc(list: BookingModel[]): BookingModel[] {
  return [...list].sort(
    (a, b) => b.bookingDate.getTime() - a.bookingDate.getTime(),
  );
}

class BookingService {
  async createBooking(booking: BookingModel): Promise<string> {
    const ref = await addDoc(collection(db, 'bookings'), bookingToMap(booking));
    return ref.id;
  }

  async createBookingFromQuotation(params: {
    quotation: QuotationModel;
    actor: UserModel;
    bookingDate: Date;
  }): Promise<string> {
    const { quotation, actor, bookingDate } = params;
    if (!quotation.id) {
      throw new Error('Quotation must be saved before it can be booked.');
    }

    const booking: BookingModel = {
      quotationId: quotation.id,
      siteId: quotation.siteId || env.maps.defaultId,
      customerName: quotation.customerName,
      mobileNumber: quotation.mobileNumber,
      address: quotation.address,
      projectName: quotation.projectName,
      plotNumber: quotation.plotNumber,
      khNo: quotation.khNo,
      plotSize: quotation.plotSize,
      ratePerSqFt: quotation.ratePerSqFt,
      totalPlotAmount: quotation.totalPlotAmount,
      bookingAmount: quotation.bookingAmount,
      downPayment: quotation.downPayment,
      loanAmount: quotation.loanAmount,
      stampDutyAmount: quotation.stampDutyAmount,
      registrationAmount: quotation.registrationAmount,
      dsc: quotation.dsc,
      legalFees: quotation.legalFees,
      maintenance: quotation.maintenance,
      adminTotal: getQuotationAdminTotal(quotation),
      corpusFund: quotation.corpusFund,
      finalTotalAmount: getQuotationFinalTotal(quotation),
      totalPaid: 0,
      bookingDate,
      payDaysDuration: quotation.payDaysDuration,
      payMonthsDuration: quotation.payMonthsDuration,
      status: 'active',
      paymentStatus: 'pending',
      source: 'quotation',
      createdByUid: actor.uid,
      createdByName: actor.name,
      createdAt: new Date(),
    };

    const id = await this.createBooking(booking);

    await quotationService.updateBookingStatus(quotation.id, {
      status: 'booked',
      paymentDate: bookingDate,
    });

    return id;
  }

  subscribeAllBookings(
    cb: (list: BookingModel[]) => void,
    onError?: (err: Error) => void,
  ): () => void {
    const allowedIds = env.maps.ids;
    if (allowedIds.length > 0) {
      const q = query(
        collection(db, 'bookings'),
        where('siteId', 'in', allowedIds.slice(0, 10)),
      );
      return onSnapshot(
        q,
        (snap) => cb(sortDesc(snap.docs.map((d) => bookingFromMap(d.data(), d.id)))),
        (err) => onError?.(err),
      );
    }

    const q = query(collection(db, 'bookings'), orderBy('bookingDate', 'desc'));
    return onSnapshot(
      q,
      (snap) => cb(snap.docs.map((d) => bookingFromMap(d.data(), d.id))),
      (err) => onError?.(err),
    );
  }

  subscribeBookingsForSites(
    siteIds: string[],
    cb: (list: BookingModel[]) => void,
    onError?: (err: Error) => void,
  ): () => void {
    const allowedSet = env.maps.ids.length > 0 ? new Set(env.maps.ids) : null;
    const effective = allowedSet
      ? siteIds.filter((id) => allowedSet.has(id))
      : siteIds;
    if (effective.length === 0) {
      cb([]);
      return () => {};
    }
    const q = query(
      collection(db, 'bookings'),
      where('siteId', 'in', effective.slice(0, 10)),
    );
    return onSnapshot(
      q,
      (snap) => cb(sortDesc(snap.docs.map((d) => bookingFromMap(d.data(), d.id)))),
      (err) => onError?.(err),
    );
  }

  watchBooking(
    id: string,
    cb: (booking: BookingModel | null) => void,
    onError?: (err: Error) => void,
  ): () => void {
    return onSnapshot(
      doc(db, 'bookings', id),
      (snap) => cb(snap.exists() ? bookingFromMap(snap.data(), snap.id) : null),
      (err) => onError?.(err),
    );
  }

  async updateBookingStatus(id: string, status: string): Promise<void> {
    await updateDoc(doc(db, 'bookings', id), { status });
  }

  async deleteBooking(id: string): Promise<void> {
    const bookingRef = doc(db, 'bookings', id);
    const bookingSnap = await getDoc(bookingRef);
    const bookingData = bookingSnap.exists() ? bookingSnap.data() : null;

    const payments = await getDocs(
      query(collection(db, 'payments'), where('bookingId', '==', id)),
    );
    const batch = writeBatch(db);
    payments.docs.forEach((p) => batch.delete(p.ref));
    batch.delete(bookingRef);
    await batch.commit();

    if (bookingData) {
      const siteId = String(bookingData.siteId ?? '');
      const projectName = String(bookingData.projectName ?? '');
      const plotNumber = String(bookingData.plotNumber ?? '');
      const quotationId = bookingData.quotationId ? String(bookingData.quotationId) : '';

      if (plotNumber) {
        try {
          await mapService.resetPlotAvailable({
            mapId: siteId || undefined,
            projectName,
            plotNo: plotNumber,
          });
        } catch {
          // Ignore if map doc no longer exists
        }
      }
      if (quotationId) {
        try {
          await quotationService.updateBookingStatus(quotationId, {
            status: 'quotation',
            paymentDate: null,
          });
        } catch {
          // Ignore if quotation no longer exists
        }
      }
    }
  }
}

export const bookingService = new BookingService();
