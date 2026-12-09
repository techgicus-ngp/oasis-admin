import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getMessaging, isSupported, type Messaging } from 'firebase/messaging';

import { env } from './config/env';

export const firebaseConfig = {
  apiKey: env.firebase.apiKey,
  appId: env.firebase.appId,
  messagingSenderId: env.firebase.messagingSenderId,
  projectId: env.firebase.projectId,
  authDomain: env.firebase.authDomain,
  databaseURL: env.firebase.databaseURL,
  storageBucket: env.firebase.storageBucket,
  measurementId: env.firebase.measurementId,
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

let messagingPromise: Promise<Messaging | null> | null = null;

export function getFirebaseMessaging(): Promise<Messaging | null> {
  if (!messagingPromise) {
    messagingPromise = isSupported()
      .then((supported) => (supported ? getMessaging(app) : null))
      .catch(() => null);
  }
  return messagingPromise;
}
