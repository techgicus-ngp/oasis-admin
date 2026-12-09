import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { notificationService } from '../services/notificationService';
import type { UserModel } from '../types/models';

export interface ToastItem {
  id: number;
  message: string;
  variant: 'success' | 'error' | 'info';
}

interface AuthContextValue {
  user: UserModel | null;
  restoring: boolean;
  setUser: (user: UserModel | null) => void;
  signOut: () => Promise<void>;
  showToast: (message: string, variant?: ToastItem['variant']) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserModel | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, variant: ToastItem['variant'] = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      await notificationService.init();
      await authService.ensureAdminExists();
      const restored = await authService.restoreSession();
      if (active) {
        setUser(restored);
        setRestoring(false);
      }
    })();

    const unsubFcm = notificationService.onForegroundMessage(({ title, body }) => {
      showToast(body ? `${title}: ${body}` : title, 'info');
    });

    return () => {
      active = false;
      unsubFcm();
    };
  }, [showToast]);

  const signOut = useCallback(async () => {
    await authService.signOut();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, restoring, setUser, signOut, showToast }}>
      {children}

      {/* Floating Toasts */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
          {toasts.map((t) => {
            const bg =
              t.variant === 'error'
                ? 'bg-red-600'
                : t.variant === 'info'
                  ? 'bg-[#3B7BF6]'
                  : 'bg-emerald-600';
            return (
              <div
                key={t.id}
                className={`${bg} pointer-events-auto text-white text-sm font-medium px-4 py-3 rounded-xl shadow-lg flex items-center justify-between gap-3 animate-[fadeIn_0.2s_ease-out]`}
              >
                <span>{t.message}</span>
                <button
                  type="button"
                  onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                  className="text-white/80 hover:text-white text-xs font-bold"
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      )}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
