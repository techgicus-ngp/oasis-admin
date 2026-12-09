import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getToken, onMessage } from 'firebase/messaging';
import { env } from '../config/env';
import { db, getFirebaseMessaging } from '../firebase';
import type { UserModel } from '../types/models';

type ForegroundListener = (payload: { title: string; body: string }) => void;

class NotificationService {
  private inited = false;
  private webToken: string | null = null;
  private listeners = new Set<ForegroundListener>();

  onForegroundMessage(cb: ForegroundListener): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  async init(): Promise<void> {
    if (this.inited) return;
    this.inited = true;

    try {
      const messaging = await getFirebaseMessaging();
      if (!messaging) return;
      onMessage(messaging, (payload) => {
        const title = payload.notification?.title ?? '';
        const body = payload.notification?.body ?? '';
        if (!title && !body) return;
        this.listeners.forEach((cb) => cb({ title, body }));
      });
    } catch {
      // Never block app startup
    }
  }

  async subscribeForUser(user: UserModel): Promise<void> {
    const topic = user.role === 'admin' ? 'admins' : 'employees';
    try {
      if (typeof Notification === 'undefined') return;
      const messaging = await getFirebaseMessaging();
      if (!messaging) return;

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return;

      const vapidKey = env.firebase.webVapidKey;
      if (!vapidKey || vapidKey.startsWith('YOUR_')) return;

      const token = await getToken(messaging, {
        vapidKey,
      });
      if (!token) return;
      this.webToken = token;

      await setDoc(doc(db, 'fcm_tokens', token), {
        token,
        uid: user.uid,
        topic,
        platform: 'web',
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Never block login/session restore
    }
  }

  async unsubscribe(): Promise<void> {
    if (!this.webToken) return;
    const token = this.webToken;
    this.webToken = null;
    try {
      await deleteDoc(doc(db, 'fcm_tokens', token));
    } catch {
      // Ignore cleanup errors
    }
  }
}

export const notificationService = new NotificationService();
