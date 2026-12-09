import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  CalendarDays,
  ChevronRight,
  FileEdit,
  FileText,
  IndianRupee,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Verified,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { bookingService } from '../services/bookingService';
import { quotationService } from '../services/quotationService';
import {
  type BookingModel,
  type QuotationModel,
  getBookingPaymentProgress,
} from '../types/models';
import { formatDateShort, formatINR } from '../utils/formatters';
import {
  ConfirmModal,
  EmptyState,
  ProgressBar,
  Spinner,
  StatusPill,
  bookingStatusColor,
  paymentStatusColor,
} from '../components/ui';

export const BookingListPage: React.FC = () => {
  const { user, showToast } = useAuth();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState<BookingModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [quotations, setQuotations] = useState<QuotationModel[]>([]);
  const [pickerSearch, setPickerSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<BookingModel | null>(null);

  const isAdmin = user?.role === 'admin';
  const canManage = user?.role === 'admin' || user?.role === 'accountant';

  useEffect(() => {
    if (!user) return;
    const unsub = isAdmin
      ? bookingService.subscribeAllBookings((list) => {
          setBookings(list);
          setLoading(false);
        })
      : bookingService.subscribeBookingsForSites(user.assignedSiteIds, (list) => {
          setBookings(list);
          setLoading(false);
        });
    const handleDeleteBooking = async () => {
    if (!deleteTarget?.id) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await bookingService.deleteBooking(target.id!);
      showToast('Booking deleted', 'success');
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    }
  };

  return () => unsub();
  }, [user, isAdmin]);

  useEffect(() => {
    if (!pickerOpen || !user) return;
    const unsub = isAdmin
      ? quotationService.subscribeAllQuotations(setQuotations)
      : quotationService.subscribeEmployeeQuotations(user.uid, setQuotations);
    const handleDeleteBooking = async () => {
    if (!deleteTarget?.id) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await bookingService.deleteBooking(target.id!);
      showToast('Booking deleted', 'success');
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    }
  };

  return () => unsub();
  }, [pickerOpen, user, isAdmin]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (filter !== 'All' && b.status !== filter.toLowerCase()) return false;
      if (!q) return true;
      const handleDeleteBooking = async () => {
    if (!deleteTarget?.id) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await bookingService.deleteBooking(target.id!);
      showToast('Booking deleted', 'success');
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    }
  };

  return (
        b.customerName.toLowerCase().includes(q) ||
        b.plotNumber.toLowerCase().includes(q) ||
        b.projectName.toLowerCase().includes(q)
      );
    });
  }, [bookings, filter, search]);

  const convertibleQuotations = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return quotations
      .filter((qt) => qt.status === 'quotation')
      .filter(
        (qt) =>
          !q ||
          qt.customerName.toLowerCase().includes(q) ||
          qt.plotNumber.toLowerCase().includes(q),
      );
  }, [quotations, pickerSearch]);

  const handleDeleteBooking = async () => {
    if (!deleteTarget?.id) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await bookingService.deleteBooking(target.id!);
      showToast('Booking deleted', 'success');
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F4FF] pb-24">
      <header className="bg-[#6A1B9A] text-white px-5 py-4 shadow-sm">
        <h1 className="text-lg font-bold">Booking Management</h1>
      </header>

      <div className="bg-white px-4 py-3 border-b border-slate-100 space-y-2.5">
        <div className="max-w-5xl mx-auto relative">
          <Search className="w-4.5 h-4.5 text-[#6A1B9A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer, plot, project..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5F9FF] text-sm outline-none focus:ring-2 focus:ring-[#6A1B9A]/20"
          />
        </div>
        <div className="max-w-5xl mx-auto flex gap-2 overflow-x-auto pb-0.5">
          {['All', 'Active', 'Registered', 'Cancelled'].map((label) => {
            const active = filter === label;
            const col = label === 'All' ? '#6A1B9A' : bookingStatusColor(label.toLowerCase());
            const handleDeleteBooking = async () => {
    if (!deleteTarget?.id) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await bookingService.deleteBooking(target.id!);
      showToast('Booking deleted', 'success');
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    }
  };

  return (
              <button
                key={label}
                type="button"
                onClick={() => setFilter(label)}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition"
                style={
                  active
                    ? { backgroundColor: col, color: '#FFFFFF' }
                    : { backgroundColor: '#F1F5F9', color: '#64748B' }
                }
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-5xl mx-auto p-4">
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="w-8 h-8" />}
            title={search || filter !== 'All' ? 'No bookings match' : 'No bookings yet'}
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((b) => {
              const sCol = bookingStatusColor(b.status);
              const pCol = paymentStatusColor(b.paymentStatus);
              const progress = getBookingPaymentProgress(b);
              const StatusIcon =
                b.status === 'registered'
                  ? Verified
                  : b.status === 'cancelled'
                    ? XCircle
                    : Bookmark;

              const handleDeleteBooking = async () => {
    if (!deleteTarget?.id) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await bookingService.deleteBooking(target.id!);
      showToast('Booking deleted', 'success');
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    }
  };

  return (
                <div
                  key={b.id}
                  onClick={() => navigate(`/bookings/${b.id}`, { state: { booking: b } })}
                  className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition cursor-pointer border-l-4"
                  style={{ borderLeftColor: sCol }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${sCol}1A`, color: sCol }}
                    >
                      <StatusIcon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[15px] font-bold text-slate-900 truncate">
                        {b.customerName}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {b.projectName} • Plot {b.plotNumber}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-[#6A1B9A]">
                        {formatINR(b.finalTotalAmount)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {formatDateShort(b.bookingDate)}
                      </p>
                    </div>
                  </div>

                  <div className="my-3">
                    <ProgressBar value={progress} color={pCol} height={7} />
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusPill label={b.status.toUpperCase()} color={sCol} />
                    <StatusPill
                      label={b.paymentStatus.toUpperCase()}
                      color={pCol}
                      icon={<IndianRupee className="w-3 h-3" />}
                    />
                    <span className="ml-auto text-[11px] font-semibold text-slate-500">
                      {(progress * 100).toFixed(0)}% paid
                    </span>
                    {canManage && b.id && (
                      <button
                        type="button"
                        title="Delete Booking"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(b);
                        }}
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {canManage && (
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="fixed bottom-20 lg:bottom-6 right-6 inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-[#6A1B9A] hover:bg-purple-900 text-white font-bold text-sm shadow-lg"
        >
          <Plus className="w-5 h-5" />
          <span>New Booking</span>
        </button>
      )}

      {/* Choice Modal */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full max-w-md p-5 space-y-2">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-base font-bold text-slate-900">Create Booking</h3>
              <button type="button" onClick={() => setMenuOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                navigate('/bookings/new');
              }}
              className="w-full p-3.5 rounded-xl hover:bg-slate-50 flex items-center gap-3 text-left"
            >
              <div className="w-10 h-10 rounded-full bg-[#6A1B9A]/10 text-[#6A1B9A] flex items-center justify-center">
                <FileEdit className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Manual Entry</p>
                <p className="text-xs text-slate-500">
                  Create a booking with no prior quotation
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setPickerOpen(true);
              }}
              className="w-full p-3.5 rounded-xl hover:bg-slate-50 flex items-center gap-3 text-left"
            >
              <div className="w-10 h-10 rounded-full bg-[#6A1B9A]/10 text-[#6A1B9A] flex items-center justify-center">
                <RefreshCw className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Convert a Quotation</p>
                <p className="text-xs text-slate-500">
                  Turn an existing quotation into a booking
                </p>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Quotation Picker Modal */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[85vh] flex flex-col">
            <div className="px-5 py-4 bg-[#6A1B9A] text-white rounded-t-2xl flex items-center justify-between">
              <h3 className="text-base font-bold">Select a Quotation</h3>
              <button type="button" onClick={() => setPickerOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 border-b border-slate-100">
              <input
                type="text"
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder="Search quotations..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FF] text-sm outline-none"
              />
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {convertibleQuotations.length === 0 ? (
                <p className="text-center text-sm text-slate-400 py-10">
                  No convertible quotations found
                </p>
              ) : (
                convertibleQuotations.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setPickerOpen(false);
                      navigate('/bookings/new', { state: { fromQuotation: q } });
                    }}
                    className="w-full p-3.5 rounded-xl border border-slate-100 hover:bg-slate-50 flex items-center gap-3 text-left"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#6A1B9A]/10 text-[#6A1B9A] flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-slate-900 truncate">
                        {q.customerName}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {q.projectName} • Plot {q.plotNumber} • {formatINR(q.finalTotalAmount)}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Booking"
        message={`Delete booking for ${deleteTarget?.customerName}? All its payment records will be removed too. This cannot be undone.`}
        confirmLabel="Delete"
        confirmColor="red"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDeleteBooking()}
      />
    </div>
  );
};
