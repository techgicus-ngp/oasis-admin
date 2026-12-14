/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY: string;
  readonly VITE_FIREBASE_APP_ID: string;
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID: string;
  readonly VITE_FIREBASE_PROJECT_ID: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN: string;
  readonly VITE_FIREBASE_DATABASE_URL: string;
  readonly VITE_FIREBASE_STORAGE_BUCKET: string;
  readonly VITE_FIREBASE_MEASUREMENT_ID: string;
  readonly VITE_FIREBASE_WEB_VAPID_KEY: string;
  readonly VITE_MAP_IDS: string;
  readonly VITE_DEFAULT_MAP_ID: string;
  readonly VITE_DEFAULT_ADMIN_EMAIL: string;
  readonly VITE_DEFAULT_ADMIN_PASSWORD: string;
  readonly VITE_DEFAULT_ADMIN_NAME: string;
  readonly VITE_COMPANY_NAME: string;
  readonly VITE_APP_NAME: string;
  readonly VITE_PORTAL_SUBTITLE: string;
  readonly VITE_SYSTEM_TAGLINE: string;
  readonly VITE_LOGO_PATH: string;
  readonly VITE_USERS_COLLECTION: string;
  readonly VITE_QUOTATIONS_COLLECTION: string;
  readonly VITE_EMPLOYEE_GROUPS: string;
  readonly VITE_DEFAULT_BOOKING_AMOUNT: string;
  readonly VITE_DEFAULT_STAMP_DUTY_PERCENT: string;
  readonly VITE_DEFAULT_LEGAL_FEES: string;
  readonly VITE_DEFAULT_MAINTENANCE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
