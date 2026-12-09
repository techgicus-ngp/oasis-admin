import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { SiteVisitModel } from '../types/models';
import { siteVisitFromMap } from './mappers';

class SiteVisitService {
  async addVisit(visit: Omit<SiteVisitModel, 'id'>): Promise<SiteVisitModel> {
    const ref = doc(collection(db, 'site_visits'));
    const model: SiteVisitModel = { ...visit, id: ref.id };
    await setDoc(ref, {
      ...model,
      visitDate: model.visitDate.toISOString(),
    });
    return model;
  }

  subscribeEmployeeVisits(
    employeeId: string,
    cb: (list: SiteVisitModel[]) => void,
    onError?: (err: Error) => void,
  ): () => void {
    const q = query(
      collection(db, 'site_visits'),
      where('employeeId', '==', employeeId),
      orderBy('visitDate', 'desc'),
    );
    return onSnapshot(
      q,
      (snap) => cb(snap.docs.map((d) => siteVisitFromMap(d.data(), d.id))),
      (err) => onError?.(err),
    );
  }

  subscribeAllVisits(
    cb: (list: SiteVisitModel[]) => void,
    onError?: (err: Error) => void,
  ): () => void {
    const q = query(collection(db, 'site_visits'), orderBy('visitDate', 'desc'));
    return onSnapshot(
      q,
      (snap) => cb(snap.docs.map((d) => siteVisitFromMap(d.data(), d.id))),
      (err) => onError?.(err),
    );
  }

  async deleteVisit(id: string): Promise<void> {
    await deleteDoc(doc(db, 'site_visits', id));
  }
}

export const siteVisitService = new SiteVisitService();
