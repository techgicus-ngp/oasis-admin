import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function buildMessagingSwSource(envMap: Record<string, string>): string {
  const cfg = {
    apiKey: envMap.VITE_FIREBASE_API_KEY ?? '',
    authDomain: envMap.VITE_FIREBASE_AUTH_DOMAIN ?? '',
    projectId: envMap.VITE_FIREBASE_PROJECT_ID ?? '',
    storageBucket: envMap.VITE_FIREBASE_STORAGE_BUCKET ?? '',
    messagingSenderId: envMap.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '',
    appId: envMap.VITE_FIREBASE_APP_ID ?? '',
  };

  return `importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

firebase.initializeApp(${JSON.stringify(cfg, null, 2)});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log("Web BG push:", payload.messageId);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ("focus" in c) return c.focus();
      }
      return clients.openWindow("/");
    })
  );
});
`;
}

function firebaseMessagingSwPlugin(): Plugin {
  let envMap: Record<string, string> = {};

  return {
    name: 'firebase-messaging-sw-env',
    configResolved(config) {
      envMap = loadEnv(config.mode, config.root, 'VITE_');
    },
    configureServer(server) {
      server.middlewares.use('/firebase-messaging-sw.js', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript');
        res.end(buildMessagingSwSource(envMap));
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'firebase-messaging-sw.js',
        source: buildMessagingSwSource(envMap),
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), firebaseMessagingSwPlugin()],
});
