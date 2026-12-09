import React from 'react';

export const StatusPill: React.FC<{
  label: string;
  color: string;
  icon?: React.ReactNode;
}> = ({ label, color, icon }) => (
  <span
    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide border"
    style={{
      color,
      backgroundColor: `${color}1F`,
      borderColor: `${color}66`,
    }}
  >
    {icon}
    <span>{label}</span>
  </span>
);

export const ProgressBar: React.FC<{
  value: number;
  color: string;
  height?: number;
}> = ({ value, color, height = 8 }) => {
  const pct = Math.min(100, Math.max(0, value * 100));
  return (
    <div
      className="w-full overflow-hidden rounded-full"
      style={{ height, backgroundColor: `${color}1F` }}
    >
      <div
        className="h-full rounded-full transition-all duration-300 ease-out"
        style={{ width: `${pct}%`, backgroundColor: color }}
      />
    </div>
  );
};

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  confirmColor?: 'red' | 'blue' | 'green';
  onCancel: () => void;
  onConfirm: () => void;
}> = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  confirmColor = 'blue',
  onCancel,
  onConfirm,
}) => {
  if (!open) return null;
  const btnCls =
    confirmColor === 'red'
      ? 'bg-red-600 hover:bg-red-700'
      : confirmColor === 'green'
        ? 'bg-emerald-600 hover:bg-emerald-700'
        : 'bg-[#1565C0] hover:bg-[#0D47A1]';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
        <h3 className="text-lg font-bold text-slate-900">{title}</h3>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-sm font-semibold text-white ${btnCls}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const Spinner: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <div
    className={`animate-spin rounded-full border-2 border-slate-200 border-t-[#1565C0] ${className}`}
  />
);

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ icon, title, subtitle, action }) => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
    <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-4">
      {icon}
    </div>
    <p className="text-base font-bold text-slate-700">{title}</p>
    {subtitle && <p className="mt-1 text-sm text-slate-500 max-w-sm">{subtitle}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export function bookingStatusColor(status: string): string {
  switch (status) {
    case 'registered':
      return '#1565C0';
    case 'cancelled':
      return '#EF4444';
    default:
      return '#6A1B9A';
  }
}

export function paymentStatusColor(status: string): string {
  switch (status) {
    case 'completed':
      return '#2E7D32';
    case 'partial':
      return '#F59E0B';
    default:
      return '#94A3B8';
  }
}
