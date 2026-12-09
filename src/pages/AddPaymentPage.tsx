import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Home, IndianRupee } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { paymentService } from '../services/paymentService';
import {
  type BookingModel,
  PAYMENT_MODES,
  getBookingBalanceDue,
} from '../types/models';
import { formatINR, fromDateInputValue, toDateInputValue } from '../utils/formatters';

export const AddPaymentPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, showToast } = useAuth();

  const booking = (location.state as { booking?: BookingModel } | null)?.booking;
  const suggested = booking ? getBookingBalanceDue(booking) : 0;

  const [amount, setAmount] = useState(suggested > 0 ? suggested.toFixed(0) : '');
  const [mode, setMode] = useState<string>('Cash');
  const [paymentDate, setPaymentDate] = useState<Date>(new Date());
  const [referenceNumber, setReferenceNumber] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  if (!booking || !booking.id) {
    return (
      <div className="min-h-screen bg-[#F0F4FF] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-slate-600 font-medium">No booking selected for payment.</p>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mt-4 px-5 py-2.5 rounded-xl bg-[#00897B] text-white text-sm font-semibold"
        >
          Go Back
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !booking.id) return;
    const val = parseFloat(amount);
    if (Number.isNaN(val) || val <= 0) {
      showToast('Enter a valid amount', 'error');
      return;
    }

    setSaving(true);
    try {
      await paymentService.addPayment({
        bookingId: booking.id,
        siteId: booking.siteId,
        customerName: booking.customerName,
        amount: val,
        paymentDate,
        mode,
        referenceNumber: referenceNumber.trim(),
        note: note.trim(),
        receivedByUid: user.uid,
        receivedByName: user.name,
        createdAt: new Date(),
      });
      showToast('Payment recorded', 'success');
      navigate(-1);
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F4FF] pb-12">
      <header className="bg-[#00897B] text-white px-5 py-4 flex items-center gap-3 shadow-sm">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-1.5 rounded-lg hover:bg-white/10"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold">Record Payment</h1>
      </header>

      <form onSubmit={handleSubmit} className="max-w-xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#6A1B9A]/10 text-[#6A1B9A]">
            <Home className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate">
              {booking.customerName}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {booking.projectName} • Plot {booking.plotNumber}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-slate-400">Balance</p>
            <p className="text-sm font-bold text-[#F59E0B]">
              {formatINR(getBookingBalanceDue(booking))}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Amount Received *
            </label>
            <div className="relative">
              <IndianRupee className="w-4 h-4 text-[#00897B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="number"
                step="any"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full pl-9 pr-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm outline-none focus:border-[#00897B]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">
              Payment Mode
            </label>
            <div className="flex flex-wrap gap-2">
              {PAYMENT_MODES.map((m) => {
                const active = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                      active
                        ? 'bg-[#00897B] text-white border-[#00897B]'
                        : 'bg-[#F8FAFC] text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Payment Date
            </label>
            <input
              type="date"
              value={toDateInputValue(paymentDate)}
              onChange={(e) => setPaymentDate(fromDateInputValue(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm outline-none focus:border-[#00897B]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Reference No. (cheque / UTR / txn id)
            </label>
            <input
              type="text"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm outline-none focus:border-[#00897B]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Note (optional)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm outline-none focus:border-[#00897B]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-xl bg-[#00897B] hover:bg-teal-800 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <CheckCircle2 className="w-4.5 h-4.5" />
            <span>{saving ? 'Saving...' : 'Save Payment'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
