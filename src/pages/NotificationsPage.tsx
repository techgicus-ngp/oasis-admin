import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BellOff,
  Calendar,
  CalendarCheck,
  ChevronRight,
  Clock,
  Search,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { quotationService } from '../services/quotationService';
import { bookingService } from '../services/bookingService';
import {
  type DueItem,
  type DueUrgency,
  buildDueItems,
} from '../services/notificationEngine';
import type { BookingModel, QuotationModel } from '../types/models';
import { formatDateMedium, formatINR } from '../utils/formatters';
import { EmptyState, Spinner, StatusPill } from '../components/ui';

function urgencyLabel(u: DueUrgency): string {
  switch (u) {
    case 'overdue':
      return 'Overdue';
    case 'dueSoon':
      return 'Due Soon';
    case 'upcoming':
      return 'Upcoming';
  }
}

function urgencyColor(u: DueUrgency): string {
  switch (u) {
    case 'overdue':
      return '#EF4444';
    case 'dueSoon':
      return '#F59E0B';
    case 'upcoming':
      return '#1565C0';
  }
}

function relativeLabel(due: Date): string {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const diff = Math.round((dueDay.getTime() - today.getTime()) / 86400000);
  if (diff === 0) return 'Due today';
  if (diff < 0) return `Overdue by ${-diff} day${-diff > 1 ? 's' : ''}`;
  return `Due in ${diff} day${diff > 1 ? 's' : ''}`;
}

export const NotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [quotations, setQuotations] = useState<QuotationModel[]>([]);
  const [bookings, setBookings] = useState<BookingModel[]>([]);
  const [loadingQ, setLoadingQ] = useState(true);
  const [loadingB, setLoadingB] = useState(true);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');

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

  const allItems = useMemo(
    () => buildDueItems(quotations, bookings),
    [quotations, bookings],
  );

  const overdueCount = useMemo(
    () => allItems.filter((i) => i.urgency === 'overdue').length,
    [allItems],
  );
  const dueSoonCount = useMemo(
    () => allItems.filter((i) => i.urgency === 'dueSoon').length,
    [allItems],
  );
  const upcomingCount = useMemo(
    () => allItems.filter((i) => i.urgency === 'upcoming').length,
    [allItems],
  );
  const totalDueAmount = useMemo(
    () => allItems.reduce((s, i) => s + i.amount, 0),
    [allItems],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems
      .filter((i) => filter === 'All' || urgencyLabel(i.urgency) === filter)
      .filter(
        (i) =>
          !q ||
          i.customerName.toLowerCase().includes(q) ||
          i.reference.toLowerCase().includes(q),
      );
  }, [allItems, filter, search]);

  const openItem = (item: DueItem) => {
    if (item.quotationId) {
      const match = quotations.find((q) => q.id === item.quotationId);
      if (match) navigate(`/quotations/${match.id}`, { state: { quotation: match } });
    } else if (item.bookingId) {
      const match = bookings.find((b) => b.id === item.bookingId);
      if (match) navigate(`/bookings/${match.id}`, { state: { booking: match } });
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F4FF] pb-24">
      <header className="bg-[#F59E0B] text-white px-5 py-4 shadow-sm">
        <h1 className="text-lg font-bold">Notifications</h1>
        <p className="text-[11px] text-white/80">Payment due dates</p>
      </header>

      {loadingQ || loadingB ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : (
        <>
          {/* Summary Bar */}
          <div className="bg-white px-4 py-4 border-b border-slate-100">
            <div className="max-w-5xl mx-auto grid grid-cols-3 gap-2.5">
              <StatChip
                label="Overdue"
                value={String(overdueCount)}
                icon={<AlertCircle className="w-4 h-4" />}
                color="#EF4444"
              />
              <StatChip
                label="Due Soon"
                value={String(dueSoonCount)}
                icon={<Clock className="w-4 h-4" />}
                color="#F59E0B"
              />
              <StatChip
                label="Total Due"
                value={formatINR(totalDueAmount)}
                icon={<Wallet className="w-4 h-4" />}
                color="#6A1B9A"
              />
            </div>
          </div>

          {/* Filter & Search */}
          <div className="bg-white px-4 pb-3.5 border-b border-slate-100 space-y-2.5">
            <div className="max-w-5xl mx-auto flex gap-2 overflow-x-auto pb-0.5">
              {(
                [
                  ['All', allItems.length, '#6A1B9A'],
                  ['Overdue', overdueCount, '#EF4444'],
                  ['Due Soon', dueSoonCount, '#F59E0B'],
                  ['Upcoming', upcomingCount, '#1565C0'],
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
              <Search className="w-4.5 h-4.5 text-[#F59E0B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by customer or plot..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5F9FF] text-sm outline-none focus:ring-2 focus:ring-[#F59E0B]/25"
              />
            </div>
          </div>

          <div className="max-w-5xl mx-auto p-4">
            {filtered.length === 0 ? (
              <EmptyState
                icon={<BellOff className="w-8 h-8" />}
                title={
                  search || filter !== 'All'
                    ? 'No matching notifications'
                    : 'All caught up'
                }
                subtitle={
                  search || filter !== 'All'
                    ? 'Try a different search or filter'
                    : 'Nothing is due right now'
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filtered.map((item) => {
                  const col = urgencyColor(item.urgency);
                  const typeCol = item.type === 'Booking' ? '#6A1B9A' : '#1565C0';
                  const UrgencyIcon =
                    item.urgency === 'overdue'
                      ? AlertCircle
                      : item.urgency === 'dueSoon'
                        ? Clock
                        : CalendarCheck;

                  return (
                    <div
                      key={item.id}
                      onClick={() => openItem(item)}
                      className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition cursor-pointer border-l-4"
                      style={{ borderLeftColor: col }}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${col}1F`, color: col }}
                        >
                          <UrgencyIcon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[15px] font-bold text-slate-900 truncate">
                            {item.customerName}
                          </p>
                          <div className="flex items-center gap-1.5 mt-1">
                            <StatusPill label={item.type} color={typeCol} />
                            <span className="text-[11px] text-slate-500 truncate">
                              {item.reference}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold text-slate-900">
                            {formatINR(item.amount)}
                          </p>
                          <p className="text-[10px] text-slate-500">{item.subtype}</p>
                        </div>
                      </div>

                      <div className="border-t border-slate-100 my-2.5" />

                      <div className="flex items-center gap-2 text-xs">
                        <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: col }} />
                        <span className="font-semibold text-slate-800">
                          {formatDateMedium(item.dueDate)}
                        </span>
                        <span className="font-semibold flex-1 truncate" style={{ color: col }}>
                          {relativeLabel(item.dueDate)}
                        </span>
                        <StatusPill label={urgencyLabel(item.urgency)} color={col} />
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

const StatChip: React.FC<{
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
}> = ({ label, value, icon, color }) => (
  <div
    className="p-3 rounded-2xl border"
    style={{ backgroundColor: `${color}12`, borderColor: `${color}2E` }}
  >
    <div
      className="w-7 h-7 rounded-lg flex items-center justify-center mb-1.5"
      style={{ backgroundColor: `${color}22`, color }}
    >
      {icon}
    </div>
    <p className="text-sm font-bold truncate" style={{ color }}>
      {value}
    </p>
    <p className="text-[10.5px] text-slate-500">{label}</p>
  </div>
);
