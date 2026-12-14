const raw = import.meta.env;

function parseList(val: string | undefined): string[] {
  if (!val) return [];
  return val
    .split(',')
    .map((s) => s.trim())
    .filter((s) => Boolean(s) && !s.startsWith('YOUR_'));
}

const mapIds = parseList(raw.VITE_MAP_IDS);
const defaultMapIdRaw = (raw.VITE_DEFAULT_MAP_ID ?? '').trim();
const defaultMapId =
  defaultMapIdRaw && !defaultMapIdRaw.startsWith('YOUR_')
    ? defaultMapIdRaw
    : mapIds[0] ?? '';

export const env = {
  firebase: {
    apiKey: raw.VITE_FIREBASE_API_KEY ?? '',
    appId: raw.VITE_FIREBASE_APP_ID ?? '',
    messagingSenderId: raw.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '',
    projectId: raw.VITE_FIREBASE_PROJECT_ID ?? '',
    authDomain: raw.VITE_FIREBASE_AUTH_DOMAIN ?? '',
    databaseURL: raw.VITE_FIREBASE_DATABASE_URL ?? '',
    storageBucket: raw.VITE_FIREBASE_STORAGE_BUCKET ?? '',
    measurementId: raw.VITE_FIREBASE_MEASUREMENT_ID ?? '',
    webVapidKey: raw.VITE_FIREBASE_WEB_VAPID_KEY ?? '',
  },
  maps: {
    ids: mapIds,
    defaultId: defaultMapId,
  },
  defaultAdmin: {
    email: raw.VITE_DEFAULT_ADMIN_EMAIL ?? '',
    password: raw.VITE_DEFAULT_ADMIN_PASSWORD ?? '',
    name: raw.VITE_DEFAULT_ADMIN_NAME ?? 'Admin',
  },
  branding: {
    companyName: raw.VITE_COMPANY_NAME ?? 'Oasis group',
    appName: raw.VITE_APP_NAME ?? 'Oasis Admin',
    portalSubtitle: raw.VITE_PORTAL_SUBTITLE ?? 'Admin Portal',
    systemTagline: raw.VITE_SYSTEM_TAGLINE ?? 'Real Estate Management System',
    logoPath: raw.VITE_LOGO_PATH ?? '/assets/logo.png',
  },
  collections: {
    users: (raw.VITE_USERS_COLLECTION ?? '').trim() || 'Oasis_users',
    quotations: (raw.VITE_QUOTATIONS_COLLECTION ?? '').trim() || 'quotations_Oasis',
  },
  employeeGroups: parseList(raw.VITE_EMPLOYEE_GROUPS),
  defaults: {
    bookingAmount: raw.VITE_DEFAULT_BOOKING_AMOUNT ?? '51000',
    stampDutyPercent: raw.VITE_DEFAULT_STAMP_DUTY_PERCENT ?? '6',
    legalFees: raw.VITE_DEFAULT_LEGAL_FEES ?? '15000',
    maintenance: raw.VITE_DEFAULT_MAINTENANCE ?? '13500',
  },
} as const;
