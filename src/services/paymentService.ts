import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  where,
} from 'firebase/firestore';
import { env } from '../config/env';
import { db } from '../firebase';
import { type PaymentModel, numOr, paymentStatusFor } from '../types/models';
import { paymentFromMap, paymentToMap } from './mappers';

function sortDesc(list: PaymentModel[]): PaymentModel[] {
  return [...list].sort(
    (a, b) => b.paymentDate.getTime() - a.paymentDate.getTime(),
  );
}

class PaymentService {
  async addPayment(payment: PaymentModel): Promise<string> {
    const bookingRef = doc(db, 'bookings', payment.bookingId);
    const paymentRef = doc(collection(db, 'payments'));

    await runTransaction(db, async (tx) => {
      const bookingSnap = await tx.get(bookingRef);
      if (!bookingSnap.exists()) throw new Error('Booking not found.');

      const data = bookingSnap.data();
      const currentPaid = numOr(data.totalPaid);
      const finalTotal = numOr(data.finalTotalAmount);
      const newPaid = currentPaid + payment.amount;

      tx.set(paymentRef, paymentToMap(payment));
      tx.update(bookingRef, {
        totalPaid: newPaid,
        paymentStatus: paymentStatusFor(newPaid, finalTotal),
      });
    });

    return paymentRef.id;
  }

  async deletePayment(payment: PaymentModel): Promise<void> {
    if (!payment.id) return;
    const bookingRef = doc(db, 'bookings', payment.bookingId);
    const paymentRef = doc(db, 'payments', payment.id);

    await runTransaction(db, async (tx) => {
      const bookingSnap = await tx.get(bookingRef);
      if (!bookingSnap.exists()) {
        tx.delete(paymentRef);
        return;
      }
      const data = bookingSnap.data();
      const currentPaid = numOr(data.totalPaid);
      const finalTotal = numOr(data.finalTotalAmount);
      const newPaid = Math.max(0, currentPaid - payment.amount);

      tx.delete(paymentRef);
      tx.update(bookingRef, {
        totalPaid: newPaid,
        paymentStatus: paymentStatusFor(newPaid, finalTotal),
      });
    });
  }

  subscribePaymentsForBooking(
    bookingId: string,
    cb: (list: PaymentModel[]) => void,
    onError?: (err: Error) => void,
  ): () => void {
    const q = query(
      collection(db, 'payments'),
      where('bookingId', '==', bookingId),
    );
    return onSnapshot(
      q,
      (snap) => cb(sortDesc(snap.docs.map((d) => paymentFromMap(d.data(), d.id)))),
      (err) => onError?.(err),
    );
  }

  subscribeAllPayments(
    cb: (list: PaymentModel[]) => void,
    onError?: (err: Error) => void,
  ): () => void {
    const allowedIds = env.maps.ids;
    if (allowedIds.length > 0) {
      const q = query(
        collection(db, 'payments'),
        where('siteId', 'in', allowedIds.slice(0, 10)),
      );
      return onSnapshot(
        q,
        (snap) => cb(sortDesc(snap.docs.map((d) => paymentFromMap(d.data(), d.id)))),
        (err) => onError?.(err),
      );
    }

    const q = query(collection(db, 'payments'), orderBy('paymentDate', 'desc'));
    return onSnapshot(
      q,
      (snap) => cb(snap.docs.map((d) => paymentFromMap(d.data(), d.id))),
      (err) => onError?.(err),
    );
  }

  subscribePaymentsForSites(
    siteIds: string[],
    cb: (list: PaymentModel[]) => void,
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
      collection(db, 'payments'),
      where('siteId', 'in', effective.slice(0, 10)),
    );
    return onSnapshot(
      q,
      (snap) => cb(sortDesc(snap.docs.map((d) => paymentFromMap(d.data(), d.id)))),
      (err) => onError?.(err),
    );
  }
}

export const paymentService = new PaymentService();
