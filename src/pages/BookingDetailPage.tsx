import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CreditCard,
  Home,
  MoreVertical,
  Receipt,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { bookingService } from '../services/bookingService';
import { paymentService } from '../services/paymentService';
import {
  type BookingModel,
  type PaymentModel,
  getBookingBalanceDue,
  getBookingPayByDaysDate,
  getBookingPayByMonthsDate,
  getBookingPaymentProgress,
} from '../types/models';
import { formatDateMedium, formatINR, formatNum0 } from '../utils/formatters';
import {
  ConfirmModal,
  ProgressBar,
  Spinner,
  StatusPill,
  bookingStatusColor,
  paymentStatusColor,
} from '../components/ui';

export const BookingDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, showToast } = useAuth();

  const initial = (location.state as { booking?: BookingModel } | null)?.booking ?? null;
  const [booking, setBooking] = useState<BookingModel | null>(initial);
  const [payments, setPayments] = useState<PaymentModel[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  const [deleteBookingOpen, setDeleteBookingOpen] = useState(false);
  const [deletePaymentTarget, setDeletePaymentTarget] = useState<PaymentModel | null>(null);

  const canManage = user?.role === 'admin' || user?.role === 'accountant';
  const bookingId = booking?.id ?? id;

  useEffect(() => {
    if (!bookingId) return;
    const ub = bookingService.watchBooking(bookingId, (b) => {
      if (b) setBooking(b);
    });
    const up = paymentService.subscribePaymentsForBooking(bookingId, (list) => {
      setPayments(list);
      setLoadingPayments(false);
    });
    return () => {
      ub();
      up();
    };
  }, [bookingId]);

  if (!booking) {
    return (
      <div className="min-h-screen bg-[#F0F4FF] flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const sCol = bookingStatusColor(booking.status);
  const pCol = paymentStatusColor(booking.paymentStatus);
  const balanceDue = getBookingBalanceDue(booking);
  const progress = getBookingPaymentProgress(booking);

  const handleStatusChange = async (status: string) => {
    setMenuOpen(false);
    if (!booking.id) return;
    try {
      await bookingService.updateBookingStatus(booking.id, status);
      showToast(`Booking marked ${status}`, 'success');
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    }
  };

  const handleDeleteBooking = async () => {
    setDeleteBookingOpen(false);
    if (!booking.id) return;
    try {
      await bookingService.deleteBooking(booking.id);
      showToast('Booking deleted', 'success');
      navigate(-1);
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    }
  };

  const handleDeletePayment = async () => {
    if (!deletePaymentTarget) return;
    const target = deletePaymentTarget;
    setDeletePaymentTarget(null);
    try {
      await paymentService.deletePayment(target);
      showToast('Payment removed', 'success');
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F4FF] pb-24">
      <header className="bg-[#6A1B9A] text-white px-5 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-1.5 rounded-lg hover:bg-white/10"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold">Booking Details</h1>
        </div>
        {canManage && (
          <div className="flex items-center gap-1 relative">
            <button
              type="button"
              onClick={() => setDeleteBookingOpen(true)}
              title="Delete Booking"
              className="p-2 rounded-xl hover:bg-white/10"
            >
              <Trash2 className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="p-2 rounded-xl hover:bg-white/10"
            >
              <MoreVertical className="w-5 h-5" />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-11 z-30 w-48 bg-white text-slate-800 rounded-2xl shadow-xl border border-slate-100 py-2 text-sm">
                  <button
                    type="button"
                    onClick={() => void handleStatusChange('active')}
                    className="w-full px-4 py-2 text-left hover:bg-slate-50"
                  >
                    Mark Active
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleStatusChange('registered')}
                    className="w-full px-4 py-2 text-left hover:bg-slate-50"
                  >
                    Mark Registered
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleStatusChange('cancelled')}
                    className="w-full px-4 py-2 text-left hover:bg-slate-50"
                  >
                    Mark Cancelled
                  </button>
                  <div className="border-t border-slate-100 my-1" />
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setDeleteBookingOpen(true);
                    }}
                    className="w-full px-4 py-2 text-left text-red-600 font-semibold hover:bg-red-50"
                  >
                    Delete Booking
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </header>

      <div className="max-w-4xl mx-auto p-4 space-y-4">
        {/* Header Card */}
        <div
          className="rounded-2xl p-5 text-white shadow-md flex items-start gap-4"
          style={{
            background: `linear-gradient(135deg, ${sCol}, ${sCol}CC)`,
          }}
        >
          <div className="p-3 rounded-xl bg-white/20">
            <Home className="w-7 h-7" />
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-bold">{booking.customerName}</h2>
            <p className="text-xs text-white/80 mt-0.5">
              {booking.projectName} • Plot {booking.plotNumber}
            </p>
            <div className="flex flex-wrap gap-2 mt-3">
              <span className="px-2.5 py-1 rounded-full bg-white/20 text-[10px] font-bold uppercase tracking-wider">
                {booking.status}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wider">
                {booking.source === 'quotation' ? 'FROM QUOTATION' : 'MANUAL ENTRY'}
              </span>
            </div>
          </div>
        </div>

        {/* Payment Progress */}
        <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800">Payment Progress</h3>
            <StatusPill label={booking.paymentStatus.toUpperCase()} color={pCol} />
          </div>
          <ProgressBar value={progress} color={pCol} height={10} />
          <div className="grid grid-cols-3 gap-2.5">
            <AmountTile label="Collected" value={booking.totalPaid} color="#2E7D32" />
            <AmountTile label="Balance Due" value={balanceDue} color="#F59E0B" />
            <AmountTile label="Total" value={booking.finalTotalAmount} color="#6A1B9A" />
          </div>
        </div>

        {/* Booking Info */}
        <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
          <h3 className="text-xs font-bold text-slate-800">Booking Info</h3>
          <div className="space-y-1.5 text-xs">
            <InfoLine label="Mobile" value={booking.mobileNumber} />
            <InfoLine label="Booking Date" value={formatDateMedium(booking.bookingDate)} />
            {booking.khNo && <InfoLine label="KH. No." value={booking.khNo} />}
            <InfoLine
              label="Plot Size"
              value={`${formatNum0(booking.plotSize)} sq ft @ ${formatINR(booking.ratePerSqFt)}`}
            />
            <InfoLine label="Booked By" value={booking.createdByName} />
          </div>
          <div className="border-t border-slate-100 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="bg-[#E8F5E9] border border-[#A5D6A7] rounded-xl px-3 py-2 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#2E7D32] shrink-0" />
              <div>
                <p className="text-[10px] text-[#2E7D32]">
                  Down payment due ({booking.payDaysDuration} days)
                </p>
                <p className="text-xs font-bold text-[#1B5E20]">
                  {formatDateMedium(getBookingPayByDaysDate(booking))}
                </p>
              </div>
            </div>
            <div className="bg-[#E8F5E9] border border-[#A5D6A7] rounded-xl px-3 py-2 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#2E7D32] shrink-0" />
              <div>
                <p className="text-[10px] text-[#2E7D32]">
                  Balance due ({booking.payMonthsDuration} month
                  {booking.payMonthsDuration > 1 ? 's' : ''})
                </p>
                <p className="text-xs font-bold text-[#1B5E20]">
                  {formatDateMedium(getBookingPayByMonthsDate(booking))}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Payment History */}
        <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
          <h3 className="text-xs font-bold text-[#00897B] flex items-center gap-1.5">
            <Receipt className="w-4 h-4" />
            <span>Payment History</span>
          </h3>
          {loadingPayments ? (
            <div className="flex justify-center py-6">
              <Spinner />
            </div>
          ) : payments.length === 0 ? (
            <p className="text-center text-xs text-slate-400 py-6">
              No payments recorded yet
            </p>
          ) : (
            <div className="space-y-2">
              {payments.map((p) => (
                <div
                  key={p.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3"
                >
                  <div className="p-2 rounded-xl bg-[#00897B]/10 text-[#00897B]">
                    <CreditCard className="w-4.5 h-4.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-800">{p.mode}</p>
                    <p className="text-[11px] text-slate-500">
                      {formatDateMedium(p.paymentDate)}
                      {p.referenceNumber ? ` • ${p.referenceNumber}` : ''}
                    </p>
                    {p.note && (
                      <p className="text-[11px] text-slate-500 italic mt-0.5">{p.note}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-[#2E7D32]">
                      {formatINR(p.amount)}
                    </p>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => setDeletePaymentTarget(p)}
                        className="mt-1 text-red-500 hover:text-red-700"
                        title="Delete payment"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {canManage && booking.status !== 'cancelled' && (
        <button
          type="button"
          onClick={() => navigate('/payments/add', { state: { booking } })}
          className="fixed bottom-20 lg:bottom-6 right-6 inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-[#00897B] hover:bg-teal-800 text-white font-bold text-sm shadow-lg"
        >
          <CreditCard className="w-5 h-5" />
          <span>Add Payment</span>
        </button>
      )}

      <ConfirmModal
        open={deleteBookingOpen}
        title="Delete Booking"
        message={`Delete booking for ${booking.customerName}? All its payment records will be removed too. This cannot be undone.`}
        confirmLabel="Delete"
        confirmColor="red"
        onCancel={() => setDeleteBookingOpen(false)}
        onConfirm={() => void handleDeleteBooking()}
      />

      <ConfirmModal
        open={Boolean(deletePaymentTarget)}
        title="Delete Payment"
        message={`Remove this ${formatINR(deletePaymentTarget?.amount ?? 0)} payment? This will reduce the collected total.`}
        confirmLabel="Delete"
        confirmColor="red"
        onCancel={() => setDeletePaymentTarget(null)}
        onConfirm={() => void handleDeletePayment()}
      />
    </div>
  );
};

const AmountTile: React.FC<{ label: string; value: number; color: string }> = ({
  label,
  value,
  color,
}) => (
  <div
    className="rounded-xl py-2.5 px-2 text-center"
    style={{ backgroundColor: `${color}14` }}
  >
    <p className="text-xs sm:text-sm font-bold truncate" style={{ color }}>
      {formatINR(value)}
    </p>
    <p className="text-[10px] text-slate-500 mt-0.5">{label}</p>
  </div>
);

const InfoLine: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex">
    <span className="w-28 text-slate-500 shrink-0">{label}</span>
    <span className="font-semibold text-slate-800">{value || '—'}</span>
  </div>
);
