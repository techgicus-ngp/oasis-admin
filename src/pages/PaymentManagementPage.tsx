import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  CreditCard,
  Hourglass,
  Receipt,
  Search,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { bookingService } from '../services/bookingService';
import { paymentService } from '../services/paymentService';
import {
  type BookingModel,
  type PaymentModel,
  getBookingBalanceDue,
  getBookingPaymentProgress,
} from '../types/models';
import { formatDateMedium, formatINR } from '../utils/formatters';
import {
  EmptyState,
  ProgressBar,
  Spinner,
  StatusPill,
  paymentStatusColor,
} from '../components/ui';

export const PaymentManagementPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'dues' | 'ledger'>('dues');
  const [bookings, setBookings] = useState<BookingModel[]>([]);
  const [payments, setPayments] = useState<PaymentModel[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [search, setSearch] = useState('');

  const isAdmin = user?.role === 'admin';
  const canManage = user?.role === 'admin' || user?.role === 'accountant';

  useEffect(() => {
    if (!user) return;
    const ub = isAdmin
      ? bookingService.subscribeAllBookings(setBookings)
      : bookingService.subscribeBookingsForSites(user.assignedSiteIds, setBookings);
    const up = isAdmin
      ? paymentService.subscribeAllPayments((list) => {
          setPayments(list);
          setLoadingPayments(false);
        })
      : paymentService.subscribePaymentsForSites(user.assignedSiteIds, (list) => {
          setPayments(list);
          setLoadingPayments(false);
        });
    return () => {
      ub();
      up();
    };
  }, [user, isAdmin]);

  const totalCollected = useMemo(
    () => bookings.reduce((s, b) => s + b.totalPaid, 0),
    [bookings],
  );
  const totalDue = useMemo(
    () => bookings.reduce((s, b) => s + getBookingBalanceDue(b), 0),
    [bookings],
  );

  const duesList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings
      .filter((b) => getBookingBalanceDue(b) > 0 && b.status !== 'cancelled')
      .filter(
        (b) =>
          !q ||
          b.customerName.toLowerCase().includes(q) ||
          b.plotNumber.toLowerCase().includes(q),
      )
      .sort((a, b) => getBookingBalanceDue(b) - getBookingBalanceDue(a));
  }, [bookings, search]);

  const ledgerList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter(
      (p) =>
        p.customerName.toLowerCase().includes(q) ||
        p.mode.toLowerCase().includes(q) ||
        p.referenceNumber.toLowerCase().includes(q),
    );
  }, [payments, search]);

  return (
    <div className="min-h-screen bg-[#F0F4FF] pb-24">
      <header className="bg-[#00897B] text-white px-5 pt-4 shadow-sm">
        <h1 className="text-lg font-bold">Payment Management</h1>
        <div className="mt-3 flex gap-6 max-w-5xl">
          <button
            type="button"
            onClick={() => setTab('dues')}
            className={`pb-3 text-sm font-bold border-b-2 transition ${
              tab === 'dues'
                ? 'border-white text-white'
                : 'border-transparent text-white/65 hover:text-white'
            }`}
          >
            Dues
          </button>
          <button
            type="button"
            onClick={() => setTab('ledger')}
            className={`pb-3 text-sm font-bold border-b-2 transition ${
              tab === 'ledger'
                ? 'border-white text-white'
                : 'border-transparent text-white/65 hover:text-white'
            }`}
          >
            Ledger
          </button>
        </div>
      </header>

      {/* Stats Bar */}
      <div className="bg-white border-b border-slate-100 px-4 py-3.5">
        <div className="max-w-5xl mx-auto grid grid-cols-3 gap-2.5">
          <StatTile
            label="Collected"
            value={formatINR(totalCollected)}
            icon={<TrendingUp className="w-4 h-4" />}
            color="#2E7D32"
          />
          <StatTile
            label="Outstanding"
            value={formatINR(totalDue)}
            icon={<Hourglass className="w-4 h-4" />}
            color="#F59E0B"
          />
          <StatTile
            label="Bookings"
            value={String(bookings.length)}
            icon={<Receipt className="w-4 h-4" />}
            color="#6A1B9A"
          />
        </div>
      </div>

      {/* Search */}
      <div className="bg-white px-4 pb-3 border-b border-slate-100">
        <div className="max-w-5xl mx-auto relative">
          <Search className="w-4.5 h-4.5 text-[#00897B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              tab === 'dues'
                ? 'Search by customer or plot...'
                : 'Search by customer, mode, reference...'
            }
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5F9FF] text-sm outline-none focus:ring-2 focus:ring-[#00897B]/20"
          />
        </div>
      </div>

      <div className="max-w-5xl mx-auto p-4">
        {tab === 'dues' ? (
          duesList.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="w-8 h-8" />}
              title="No outstanding dues"
            />
          ) : (
            <div className="space-y-3">
              {duesList.map((b) => {
                const pCol = paymentStatusColor(b.paymentStatus);
                const balance = getBookingBalanceDue(b);
                return (
                  <div
                    key={b.id}
                    className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-sm text-slate-900">{b.customerName}</p>
                        <p className="text-[11px] text-slate-500">
                          {b.projectName} • Plot {b.plotNumber}
                        </p>
                      </div>
                      <StatusPill label={b.paymentStatus.toUpperCase()} color={pCol} />
                    </div>
                    <div className="my-3">
                      <ProgressBar value={getBookingPaymentProgress(b)} color={pCol} height={7} />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#F59E0B]">
                        Due: {formatINR(balance)}
                      </span>
                      <div className="flex items-center gap-2">
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => navigate('/payments/add', { state: { booking: b } })}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-[#00897B] hover:bg-teal-50"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>Add Payment</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => navigate(`/bookings/${b.id}`, { state: { booking: b } })}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold text-[#1565C0] hover:bg-blue-50"
                        >
                          View
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : loadingPayments ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : ledgerList.length === 0 ? (
          <EmptyState
            icon={<Receipt className="w-8 h-8" />}
            title="No payments recorded yet"
          />
        ) : (
          <div className="space-y-2.5">
            {ledgerList.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl p-3.5 shadow-sm flex items-center gap-3 border border-slate-100"
              >
                <div className="p-2.5 rounded-xl bg-[#00897B]/10 text-[#00897B]">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{p.customerName}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {p.mode}
                    {p.referenceNumber ? ` • ${p.referenceNumber}` : ''} •{' '}
                    {formatDateMedium(p.paymentDate)}
                  </p>
                </div>
                <p className="text-sm font-bold text-[#2E7D32]">{formatINR(p.amount)}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const StatTile: React.FC<{
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
}> = ({ label, value, icon, color }) => (
  <div
    className="p-3 rounded-2xl"
    style={{ backgroundColor: `${color}14`, color }}
  >
    <div>{icon}</div>
    <p className="text-xs sm:text-sm font-bold mt-1.5 truncate">{value}</p>
    <p className="text-[10px] text-slate-500">{label}</p>
  </div>
);
