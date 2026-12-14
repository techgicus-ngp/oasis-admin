import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { env } from '../config/env';
import { db } from '../firebase';
import type { QuotationModel } from '../types/models';
import { quotationFromMap, quotationToMap } from './mappers';

const QUOTATIONS_COLLECTION = env.collections.quotations;

function sortDesc(list: QuotationModel[]): QuotationModel[] {
  return [...list].sort(
    (a, b) => b.quotationDate.getTime() - a.quotationDate.getTime(),
  );
}

class QuotationService {
  async createQuotation(quotation: QuotationModel): Promise<string> {
    const ref = await addDoc(
      collection(db, QUOTATIONS_COLLECTION),
      quotationToMap(quotation),
    );
    return ref.id;
  }

  async updateQuotation(id: string, quotation: QuotationModel): Promise<void> {
    await updateDoc(doc(db, QUOTATIONS_COLLECTION, id), quotationToMap(quotation));
  }

  async deleteQuotation(id: string): Promise<void> {
    await deleteDoc(doc(db, QUOTATIONS_COLLECTION, id));
  }

  subscribeAllQuotations(
    cb: (list: QuotationModel[]) => void,
    onError?: (err: Error) => void,
  ): () => void {
    const q = query(collection(db, QUOTATIONS_COLLECTION));
    return onSnapshot(
      q,
      (snap) => cb(sortDesc(snap.docs.map((d) => quotationFromMap(d.data(), d.id)))),
      (err) => onError?.(err),
    );
  }

  subscribeEmployeeQuotations(
    uid: string,
    cb: (list: QuotationModel[]) => void,
    onError?: (err: Error) => void,
  ): () => void {
    const q = query(
      collection(db, QUOTATIONS_COLLECTION),
      where('createdByUid', '==', uid),
    );
    return onSnapshot(
      q,
      (snap) => cb(sortDesc(snap.docs.map((d) => quotationFromMap(d.data(), d.id)))),
      (err) => onError?.(err),
    );
  }

  subscribeQuotationsForSites(
    siteIds: string[],
    cb: (list: QuotationModel[]) => void,
    onError?: (err: Error) => void,
  ): () => void {
    if (siteIds.length === 0) {
      cb([]);
      return () => {};
    }
    const q = query(
      collection(db, QUOTATIONS_COLLECTION),
      where('siteId', 'in', siteIds.slice(0, 10)),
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
    await updateDoc(doc(db, QUOTATIONS_COLLECTION, id), {
      status: params.status,
      paymentDate: params.paymentDate ? Timestamp.fromDate(params.paymentDate) : null,
    });
  }
}

export const quotationService = new QuotationService();
