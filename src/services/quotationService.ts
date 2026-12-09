import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { env } from '../config/env';
import { db } from '../firebase';
import type { QuotationModel } from '../types/models';
import { quotationFromMap, quotationToMap } from './mappers';

function sortDesc(list: QuotationModel[]): QuotationModel[] {
  return [...list].sort(
    (a, b) => b.quotationDate.getTime() - a.quotationDate.getTime(),
  );
}

class QuotationService {
  async createQuotation(quotation: QuotationModel): Promise<string> {
    const ref = await addDoc(collection(db, 'quotations'), quotationToMap(quotation));
    return ref.id;
  }

  async updateQuotation(id: string, quotation: QuotationModel): Promise<void> {
    await updateDoc(doc(db, 'quotations', id), quotationToMap(quotation));
  }

  async deleteQuotation(id: string): Promise<void> {
    await deleteDoc(doc(db, 'quotations', id));
  }

  subscribeAllQuotations(
    cb: (list: QuotationModel[]) => void,
    onError?: (err: Error) => void,
  ): () => void {
    const allowedIds = env.maps.ids;
    if (allowedIds.length > 0) {
      const q = query(
        collection(db, 'quotations'),
        where('siteId', 'in', allowedIds.slice(0, 10)),
      );
      return onSnapshot(
        q,
        (snap) => cb(sortDesc(snap.docs.map((d) => quotationFromMap(d.data(), d.id)))),
        (err) => onError?.(err),
      );
    }

    const q = query(collection(db, 'quotations'), orderBy('quotationDate', 'desc'));
    return onSnapshot(
      q,
      (snap) => cb(snap.docs.map((d) => quotationFromMap(d.data(), d.id))),
      (err) => onError?.(err),
    );
  }

  subscribeEmployeeQuotations(
    uid: string,
    cb: (list: QuotationModel[]) => void,
    onError?: (err: Error) => void,
  ): () => void {
    const allowedSet = env.maps.ids.length > 0 ? new Set(env.maps.ids) : null;
    const q = query(collection(db, 'quotations'), where('createdByUid', '==', uid));
    return onSnapshot(
      q,
      (snap) => {
        let list = snap.docs.map((d) => quotationFromMap(d.data(), d.id));
        if (allowedSet) {
          list = list.filter((item) => allowedSet.has(item.siteId));
        }
        cb(sortDesc(list));
      },
      (err) => onError?.(err),
    );
  }

  subscribeQuotationsForSites(
    siteIds: string[],
    cb: (list: QuotationModel[]) => void,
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
      collection(db, 'quotations'),
      where('siteId', 'in', effective.slice(0, 10)),
    );
    return onSnapshot(
      q,
      (snap) => cb(sortDesc(snap.docs.map((d) => quotationFromMap(d.data(), d.id)))),
      (err) => onError?.(err),
    );
  }

  async updateBookingStatus(
    id: string,
    params: { status: string; paymentDate?: Date | null },
  ): Promise<void> {
    await updateDoc(doc(db, 'quotations', id), {
      status: params.status,
      paymentDate: params.paymentDate ? Timestamp.fromDate(params.paymentDate) : null,
    });
  }
}

export const quotationService = new QuotationService();
