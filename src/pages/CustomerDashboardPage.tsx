import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  ChevronRight,
  FileText,
  Home,
  MessageSquare,
  Phone,
  Search,
  TrendingUp,
  UsersRound,
  Verified,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { quotationService } from '../services/quotationService';
import { bookingService } from '../services/bookingService';
import {
  type CustomerJourney,
  type CustomerStage,
  buildCustomerJourneys,
  getConversionRate,
  getStageCounts,
  getStageValues,
} from '../services/customerJourneyEngine';
import type { BookingModel, QuotationModel } from '../types/models';
import { formatDateMedium, formatINR } from '../utils/formatters';
import { EmptyState, Spinner, StatusPill } from '../components/ui';

function stageLabel(s: CustomerStage): string {
  switch (s) {
    case 'enquiry':
      return 'Enquiry';
    case 'booked':
      return 'Booked';
    case 'registered':
      return 'Registered';
    case 'cancelled':
      return 'Cancelled';
  }
}

function stageColor(s: CustomerStage): string {
  switch (s) {
    case 'enquiry':
      return '#3949AB';
    case 'booked':
      return '#6A1B9A';
    case 'registered':
      return '#2E7D32';
    case 'cancelled':
      return '#EF4444';
  }
}

function StageIcon({ stage }: { stage: CustomerStage }) {
  switch (stage) {
    case 'enquiry':
      return <MessageSquare className="w-3.5 h-3.5" />;
    case 'booked':
      return <Bookmark className="w-3.5 h-3.5" />;
    case 'registered':
      return <Verified className="w-3.5 h-3.5" />;
    case 'cancelled':
      return <XCircle className="w-3.5 h-3.5" />;
  }
}

export const CustomerDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [quotations, setQuotations] = useState<QuotationModel[]>([]);
  const [bookings, setBookings] = useState<BookingModel[]>([]);
  const [loadingQ, setLoadingQ] = useState(true);
  const [loadingB, setLoadingB] = useState(true);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerJourney | null>(null);

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!user) return;
    const uq = isAdmin
      ? quotationService.subscribeAllQuotations((list) => {
          setQuotations(list);
          setLoadingQ(false);
        })
      : quotationService.subscribeEmployeeQuotations(user.uid, (list) => {
          setQuotations(list);
          setLoadingQ(false);
        });
    const ub = isAdmin
      ? bookingService.subscribeAllBookings((list) => {
          setBookings(list);
          setLoadingB(false);
        })
      : bookingService.subscribeBookingsForSites(user.assignedSiteIds, (list) => {
          setBookings(list);
          setLoadingB(false);
        });
    return () => {
      uq();
      ub();
    };
  }, [user, isAdmin]);

  const allCustomers = useMemo(
    () => buildCustomerJourneys(quotations, bookings),
    [quotations, bookings],
  );
  const counts = useMemo(() => getStageCounts(allCustomers), [allCustomers]);
  const values = useMemo(() => getStageValues(allCustomers), [allCustomers]);
  const conversion = useMemo(() => getConversionRate(allCustomers), [allCustomers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allCustomers
      .filter((c) => filter === 'All' || stageLabel(c.stage) === filter)
      .filter(
        (c) =>
          !q ||
          c.customerName.toLowerCase().includes(q) ||
          c.mobileNumber.includes(search.trim()),
      );
  }, [allCustomers, filter, search]);

  const funnelStages: CustomerStage[] = ['enquiry', 'booked', 'registered'];

  return (
    <div className="min-h-screen bg-[#F0F4FF] pb-24">
      <header className="bg-[#3949AB] text-white px-5 py-4 shadow-sm">
        <h1 className="text-lg font-bold">Customer Tracking</h1>
      </header>

      {loadingQ || loadingB ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : (
        <>
          {/* Funnel */}
          <div className="bg-white px-4 pt-4 pb-3 border-b border-slate-100">
            <div className="max-w-5xl mx-auto">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-bold text-slate-800">
                  Quotation → Booking Funnel
                </h2>
                <StatusPill
                  label={`${(conversion * 100).toFixed(0)}% converted`}
                  color="#2E7D32"
                  icon={<TrendingUp className="w-3 h-3" />}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {funnelStages.map((s) => {
                  const col = stageColor(s);
                  return (
                    <div
                      key={s}
                      className="rounded-2xl p-3 border"
                      style={{
                        backgroundColor: `${col}12`,
                        borderColor: `${col}40`,
                      }}
                    >
                      <div style={{ color: col }}>
                        <StageIcon stage={s} />
                      </div>
                      <p className="text-lg font-bold mt-1.5" style={{ color: col }}>
                        {counts[s]}
                      </p>
                      <p className="text-[11px] text-slate-500">{stageLabel(s)}</p>
                      <p
                        className="text-[11px] font-semibold mt-0.5 truncate"
                        style={{ color: col }}
                      >
                        {formatINR(values[s])}
                      </p>
                    </div>
                  );
                })}
                <div
                  className="rounded-2xl p-3 border"
                  style={{
                    backgroundColor: '#EF44440D',
                    borderColor: '#EF444433',
                  }}
                >
                  <div className="text-red-500">
                    <StageIcon stage="cancelled" />
                  </div>
                  <p className="text-lg font-bold mt-1.5 text-red-500">
                    {counts.cancelled}
                  </p>
                  <p className="text-[11px] text-slate-500">Cancelled</p>
                  <p className="text-[11px] font-semibold mt-0.5 text-red-500 truncate">
                    {formatINR(values.cancelled)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Filter & Search */}
          <div className="bg-white px-4 py-3 border-b border-slate-100 space-y-2.5">
            <div className="max-w-5xl mx-auto flex gap-2 overflow-x-auto pb-0.5">
              {(
                [
                  ['All', allCustomers.length, '#3949AB'],
                  ['Enquiry', counts.enquiry, stageColor('enquiry')],
                  ['Booked', counts.booked, stageColor('booked')],
                  ['Registered', counts.registered, stageColor('registered')],
                  ['Cancelled', counts.cancelled, stageColor('cancelled')],
                ] as const
              ).map(([lbl, cnt, col]) => {
                const active = filter === lbl;
                return (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setFilter(lbl)}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition"
                    style={
                      active
                        ? { backgroundColor: col, color: '#FFFFFF' }
                        : { backgroundColor: '#F1F5F9', color: '#64748B' }
                    }
                  >
                    {lbl} ({cnt})
                  </button>
                );
              })}
            </div>
            <div className="max-w-5xl mx-auto relative">
              <Search className="w-4.5 h-4.5 text-[#3949AB] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by customer or phone..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5F9FF] text-sm outline-none focus:ring-2 focus:ring-[#3949AB]/20"
              />
            </div>
          </div>

          {/* Customers List */}
          <div className="max-w-5xl mx-auto p-4">
            {filtered.length === 0 ? (
              <EmptyState
                icon={<UsersRound className="w-8 h-8" />}
                title={
                  search || filter !== 'All' ? 'No matching customers' : 'No customers yet'
                }
              />
            ) : (
              <div className="space-y-3">
                {filtered.map((c) => {
                  const col = stageColor(c.stage);
                  return (
                    <div
                      key={c.key}
                      onClick={() => setSelectedCustomer(c)}
                      className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition cursor-pointer border-l-4"
                      style={{ borderLeftColor: col }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center font-bold text-lg shrink-0"
                          style={{ backgroundColor: `${col}1A`, color: col }}
                        >
                          {c.customerName ? c.customerName[0].toUpperCase() : '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[15px] font-bold text-slate-900 truncate">
                            {c.customerName || 'Unnamed'}
                          </p>
                          <p className="text-xs text-slate-500 truncate">{c.projectLabel}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold" style={{ color: col }}>
                            {formatINR(c.value)}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {formatDateMedium(c.lastActivity)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <StatusPill
                          label={stageLabel(c.stage)}
                          color={col}
                          icon={<StageIcon stage={c.stage} />}
                        />
                        {c.mobileNumber && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                            <Phone className="w-3 h-3" />
                            <span>{c.mobileNumber}</span>
                          </span>
                        )}
                        <span className="ml-auto text-[11px] font-semibold text-slate-500">
                          {c.quotations.length} quote{c.quotations.length === 1 ? '' : 's'} •{' '}
                          {c.bookings.length} booking{c.bookings.length === 1 ? '' : 's'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* Timeline Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col">
            <div className="p-5 border-b border-slate-100 flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center font-bold"
                style={{
                  backgroundColor: `${stageColor(selectedCustomer.stage)}1F`,
                  color: stageColor(selectedCustomer.stage),
                }}
              >
                {selectedCustomer.customerName
                  ? selectedCustomer.customerName[0].toUpperCase()
                  : '?'}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-bold text-slate-900 truncate">
                  {selectedCustomer.customerName}
                </h3>
                <p className="text-xs text-slate-500">{selectedCustomer.mobileNumber}</p>
              </div>
              <StatusPill
                label={stageLabel(selectedCustomer.stage)}
                color={stageColor(selectedCustomer.stage)}
              />
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {[
                ...selectedCustomer.quotations.map((q) => ({
                  kind: 'quotation' as const,
                  date: q.quotationDate,
                  q,
                })),
                ...selectedCustomer.bookings.map((b) => ({
                  kind: 'booking' as const,
                  date: b.bookingDate,
                  b,
                })),
              ]
                .sort((a, b) => b.date.getTime() - a.date.getTime())
                .map((ev, idx) => {
                  const isQ = ev.kind === 'quotation';
                  const col = isQ ? '#3949AB' : '#6A1B9A';
                  const sub = isQ
                    ? `${ev.q.projectName} • Plot ${ev.q.plotNumber} • ${formatINR(ev.q.finalTotalAmount)}`
                    : `${ev.b.projectName} • Plot ${ev.b.plotNumber} • ${formatINR(ev.b.finalTotalAmount)}`;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSelectedCustomer(null);
                        if (isQ) {
                          navigate(`/quotations/${ev.q.id}`, {
                            state: { quotation: ev.q },
                          });
                        } else {
                          navigate(`/bookings/${ev.b.id}`, {
                            state: { booking: ev.b },
                          });
                        }
                      }}
                      className="w-full text-left flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 transition"
                    >
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${col}1F`, color: col }}
                      >
                        {isQ ? (
                          <FileText className="w-4 h-4" />
                        ) : (
                          <Home className="w-4 h-4" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold" style={{ color: col }}>
                            {isQ ? 'Quotation' : 'Booking'}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {formatDateMedium(ev.date)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-800 mt-1">{sub}</p>
                        <p className="text-[11px] text-slate-500 mt-1.5 inline-flex items-center gap-1">
                          <span>View details</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </p>
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
