import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { env } from '../config/env';
import { db } from '../firebase';
import type { UserModel } from '../types/models';
import { userFromMap, userToMap } from './mappers';
import { notificationService } from './notificationService';

const SESSION_KEY = `session_user_${env.firebase.projectId || 'default'}`;

function filterScopedEmployees(users: UserModel[]): UserModel[] {
  const allowedMaps = env.maps.ids;
  if (allowedMaps.length === 0) return users;
  const mapSet = new Set(allowedMaps);
  const company = env.branding.companyName.trim().toLowerCase();
  return users.filter(
    (u) =>
      u.assignedSiteIds.some((id) => mapSet.has(id)) ||
      (Boolean(u.companyName) && u.companyName!.trim().toLowerCase() === company),
  );
}

export interface SiteSummary {
  id: string;
  name: string;
}

class AuthService {
  private currentUser: UserModel | null = null;

  getCurrentUser(): UserModel | null {
    return this.currentUser;
  }

  private saveSession(user: UserModel): void {
    try {
      const map = { ...userToMap(user), password: '' };
      localStorage.setItem(SESSION_KEY, JSON.stringify(map));
    } catch {
      // Ignore storage failures
    }
  }

  private loadCachedSession(): UserModel | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const map = JSON.parse(raw) as Record<string, unknown>;
      return userFromMap(map, String(map.uid ?? ''));
    } catch {
      return null;
    }
  }

  clearSession(): void {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage failures
    }
  }

  async restoreSession(): Promise<UserModel | null> {
    const cached = this.loadCachedSession();
    if (!cached || !cached.uid) return null;

    try {
      const snap = await getDoc(doc(db, 'users', cached.uid));
      if (!snap.exists()) {
        this.clearSession();
        return null;
      }
      const fresh = userFromMap(snap.data(), snap.id);
      if (fresh.role !== 'admin' && !fresh.isAccessGranted) {
        this.clearSession();
        return null;
      }
      this.currentUser = fresh;
      this.saveSession(fresh);
      void notificationService.subscribeForUser(fresh);
      return fresh;
    } catch {
      this.currentUser = cached;
      void notificationService.subscribeForUser(cached);
      return cached;
    }
  }

  async ensureAdminExists(): Promise<void> {
    const adminEmail = env.defaultAdmin.email;
    const adminPassword = env.defaultAdmin.password;
    const adminName = env.defaultAdmin.name;
    if (!adminEmail || !adminPassword) return;

    try {
      const q = query(
        collection(db, 'users'),
        where('email', '==', adminEmail),
        limit(1),
      );
      const snap = await getDocs(q);
      if (snap.empty) {
        const ref = doc(collection(db, 'users'));
        await setDoc(ref, {
          uid: ref.id,
          email: adminEmail,
          password: adminPassword,
          name: adminName,
          groupName: '',
          companyName: env.branding.companyName,
          role: 'admin',
          createdDate: new Date().toISOString(),
          isAccessGranted: true,
        });
      }
    } catch {
      // Do not block startup if offline
    }
  }

  async signIn(email: string, password: string): Promise<UserModel> {
    const q = query(
      collection(db, 'users'),
      where('email', '==', email.trim()),
      where('password', '==', password.trim()),
      limit(1),
    );
    const snap = await getDocs(q);

    if (snap.empty) {
      throw new Error('Invalid email or password.');
    }

    const first = snap.docs[0];
    const user = userFromMap(first.data(), first.id);

    if (user.role !== 'admin' && !user.isAccessGranted) {
      throw new Error('Access not granted. Please contact your administrator.');
    }

    this.currentUser = user;
    this.saveSession(user);
    void notificationService.subscribeForUser(user);
    return user;
  }

  async registerEmployee(params: {
    email: string;
    name: string;
    groupName: string;
    password: string;
  }): Promise<UserModel> {
    const existing = await getDocs(
      query(collection(db, 'users'), where('email', '==', params.email.trim()), limit(1)),
    );
    if (!existing.empty) {
      throw new Error('Email already registered.');
    }

    const ref = doc(collection(db, 'users'));
    const user: UserModel = {
      uid: ref.id,
      email: params.email.trim(),
      name: params.name.trim(),
      groupName: params.groupName,
      password: params.password.trim(),
      role: 'employee',
      createdDate: new Date(),
      isAccessGranted: false,
      assignedSiteIds: [],
      companyName: env.branding.companyName,
    };

    await setDoc(ref, userToMap(user));
    return user;
  }

  async setEmployeeAccess(uid: string, granted: boolean): Promise<void> {
    await updateDoc(doc(db, 'users', uid), { isAccessGranted: granted });
  }

  async setEmployeeRole(uid: string, role: string): Promise<void> {
    await updateDoc(doc(db, 'users', uid), { role });
  }

  async setAssignedSites(uid: string, siteIds: string[]): Promise<void> {
    await updateDoc(doc(db, 'users', uid), { assignedSiteIds: siteIds });
  }

  subscribeSites(cb: (sites: SiteSummary[]) => void, onError?: (err: Error) => void): () => void {
    const ids = env.maps.ids;
    if (ids.length === 0) {
      cb([]);
      return () => {};
    }
    const byId = new Map<string, SiteSummary | null>();
    const emit = () => {
      const list: SiteSummary[] = [];
      for (const id of ids) {
        const item = byId.get(id);
        if (item) list.push(item);
      }
      cb(list);
    };
    const unsubs = ids.map((id) =>
      onSnapshot(
        doc(db, 'maps', id),
        (snap) => {
          byId.set(
            id,
            snap.exists()
              ? { id: snap.id, name: String(snap.data().name ?? 'Unnamed') }
              : null,
          );
          emit();
        },
        (err) => onError?.(err),
      ),
    );
    return () => unsubs.forEach((u) => u());
  }

  async getSitesOnce(): Promise<SiteSummary[]> {
    const ids = env.maps.ids;
    if (ids.length === 0) return [];
    const snaps = await Promise.all(ids.map((id) => getDoc(doc(db, 'maps', id))));
    return snaps
      .filter((s) => s.exists())
      .map((s) => ({
        id: s.id,
        name: String(s.data()?.name ?? 'Unnamed'),
      }));
  }

  async signOut(): Promise<void> {
    await notificationService.unsubscribe();
    this.currentUser = null;
    this.clearSession();
  }

  subscribeEmployees(cb: (users: UserModel[]) => void, onError?: (err: Error) => void): () => void {
    const q = query(collection(db, 'users'), where('role', '==', 'employee'));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => userFromMap(d.data(), d.id));
        cb(filterScopedEmployees(list));
      },
      (err) => onError?.(err),
    );
  }

  async getEmployeesOnce(): Promise<UserModel[]> {
    const snap = await getDocs(query(collection(db, 'users'), where('role', '==', 'employee')));
    const list = snap.docs.map((d) => userFromMap(d.data(), d.id));
    return filterScopedEmployees(list);
  }

  async deleteEmployee(uid: string): Promise<void> {
    await deleteDoc(doc(db, 'users', uid));
  }
}

export const authService = new AuthService();
