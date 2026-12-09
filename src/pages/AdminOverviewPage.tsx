import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  ChevronRight,
  Edit3,
  FilePlus2,
  Home,
  IndianRupee,
  LayoutGrid,
  LogOut,
  MapPin,
  MapPlus,
  Users,
  UsersRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { env } from '../config/env';
import { authService } from '../services/authService';
import { bookingService } from '../services/bookingService';
import { quotationService } from '../services/quotationService';
import { buildDueItems, getDueBadgeCount } from '../services/notificationEngine';
import type { BookingModel, QuotationModel, UserModel } from '../types/models';
import { formatINR } from '../utils/formatters';
import { ConfirmModal } from '../components/ui';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Morning';
  if (hour < 17) return 'Afternoon';
  return 'Evening';
}

export const AdminOverviewPage: React.FC = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<UserModel[]>([]);
  const [bookings, setBookings] = useState<BookingModel[]>([]);
  const [quotations, setQuotations] = useState<QuotationModel[]>([]);
  const [logoutOpen, setLogoutOpen] = useState(false);

  useEffect(() => {
    const ue = authService.subscribeEmployees(setEmployees);
    const ub = bookingService.subscribeAllBookings(setBookings);
    const uq = quotationService.subscribeAllQuotations(setQuotations);
    return () => {
      ue();
      ub();
      uq();
    };
  }, []);

  const badgeCount = useMemo(
    () => getDueBadgeCount(buildDueItems(quotations, bookings)),
    [quotations, bookings],
  );
  const collected = useMemo(
    () => bookings.reduce((s, b) => s + b.totalPaid, 0),
    [bookings],
  );

  const actions = [
    {
      label: 'New Quotation',
      subtitle: 'Create quote',
      color: '#1A237E',
      icon: FilePlus2,
      onClick: () => navigate('/quotations/new'),
    },
    {
      label: 'Layout Dashboard',
      subtitle: 'Floor plans',
      color: '#00897B',
      icon: LayoutGrid,
      onClick: () => navigate('/dashboard'),
    },
    {
      label: 'Customer Tracking',
      subtitle: 'Quotation → Booking funnel',
      color: '#3949AB',
      icon: UsersRound,
      onClick: () => navigate('/customers'),
    },
    {
      label: 'Bookings',
      subtitle: 'Convert quotes, manual entry',
      color: '#6A1B9A',
      icon: CalendarDays,
      onClick: () => navigate('/bookings'),
    },
    {
      label: 'Payments',
      subtitle: 'Dues & collection ledger',
      color: '#00897B',
      icon: IndianRupee,
      onClick: () => navigate('/payments'),
    },
    /* {
      label: 'Notifications',
      subtitle: 'Payment due dates',
      color: '#6A1B9A',
      icon: Bell,
      onClick: () => navigate('/alerts'),
    }, */
    {
      label: 'Plot Status',
      subtitle: 'Update plot availability',
      color: '#00BCD4',
      icon: Edit3,
      onClick: () => navigate('/status-update'),
    },
    /* {
      label: 'Create Map',
      subtitle: 'Draw plots manually',
      color: '#3949AB',
      icon: MapPlus,
      onClick: () => navigate('/maps'),
    }, */
    {
      label: 'Site Visits',
      subtitle: `All employees, from ${env.branding.companyName}`,
      color: '#1A237E',
      icon: MapPin,
      onClick: () => navigate('/site-visits'),
    },
  ];

  return (
    <div>
      {/* Mobile App Bar */}
      <header className="lg:hidden bg-gradient-to-r from-[#1A237E] to-[#3949AB] text-white px-5 py-4 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Home className="w-7 h-7" />
          <div>
            <h1 className="text-[17px] font-bold">Admin Dashboard</h1>
            <p className="text-xs text-white/75">Hi, {user?.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* <button
            type="button"
            onClick={() => navigate('/alerts')}
            className="relative p-2 rounded-xl bg-white/10 hover:bg-white/20"
            title="Notifications"
          >
            <Bell className="w-4.5 h-4.5" />
            {badgeCount > 0 && (
              <span className="absolute -top-1 -right-1 px-1.5 py-0.5 min-w-[18px] text-center rounded-full bg-red-500 text-white text-[10px] font-bold">
                {badgeCount > 99 ? '99+' : badgeCount}
              </span>
            )}
          </button> */}
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20"
            title="Sign Out"
          >
            <LogOut className="w-4.5 h-4.5" />
          </button>
        </div>
      </header>

      <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto space-y-7">
        {/* Desktop Header */}
        <div className="hidden lg:flex items-center justify-between">
          <div>
            <h1 className="text-[26px] font-extrabold text-[#1A237E] tracking-tight">
              Good {getGreeting()}, {user?.name} 👋
            </h1>
            <p className="text-sm text-[#607D8B] mt-0.5">
              Here&apos;s what&apos;s happening in your dashboard today.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className="p-2.5 rounded-xl bg-[#1A237E] text-white hover:bg-[#3949AB] shadow-sm transition"
            title="Sign Out"
          >
            <LogOut className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Hero Banner */}
        <div className="rounded-[20px] bg-gradient-to-br from-[#1A237E] to-[#283593] p-5 lg:p-7 text-white shadow-[0_10px_24px_rgba(26,35,126,0.3)] flex items-center gap-5">
          <div className="w-14 h-14 rounded-2xl overflow-hidden bg-white/10 shrink-0 hidden sm:block">
            <img src={env.branding.logoPath} alt={env.branding.companyName} className="w-full h-full object-cover" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold tracking-widest uppercase">
              {env.branding.companyName}
            </h2>
            <p className="text-white/60 text-xs mt-0.5">{env.branding.systemTagline}</p>
            <div className="flex items-center gap-2 mt-3">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-widest text-[#00BCD4] bg-[#00BCD4]/20 border border-[#00BCD4]/40">
                ADMIN
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-widest text-[#26A69A] bg-[#00897B]/20 border border-[#00897B]/40">
                ACTIVE
              </span>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <section>
          <div className="flex items-center gap-2.5 mb-3">
            <span className="w-1 h-4.5 rounded-full bg-[#1A237E]" />
            <h3 className="text-base font-bold text-[#1A237E]">Quick Actions</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {actions.map((a) => {
              const Icon = a.icon;
              return (
                <button
                  key={a.label}
                  type="button"
                  onClick={a.onClick}
                  className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 hover:shadow-md hover:-translate-y-0.5 transition text-left flex items-center gap-3.5"
                >
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${a.color}18`, color: a.color }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#1A237E] truncate">{a.label}</p>
                    <p className="text-xs text-[#607D8B] truncate">{a.subtitle}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
                </button>
              );
            })}
          </div>
        </section>

        {/* Statistics */}
        <section>
          <div className="flex items-center gap-2.5 mb-3">
            <span className="w-1 h-4.5 rounded-full bg-[#1A237E]" />
            <h3 className="text-base font-bold text-[#1A237E]">Statistics</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            <StatCard
              label="Employees"
              value={String(employees.length)}
              icon={<Users className="w-5 h-5" />}
              color="#1A237E"
              trend="+2 this month"
              onClick={() => navigate('/employees')}
            />
            <StatCard
              label="Bookings"
              value={String(bookings.length)}
              icon={<CalendarDays className="w-5 h-5" />}
              color="#6A1B9A"
              trend="View all"
              onClick={() => navigate('/bookings')}
            />
            <StatCard
              label="Collected"
              value={formatINR(collected)}
              icon={<IndianRupee className="w-5 h-5" />}
              color="#00897B"
              trend="Payments"
              onClick={() => navigate('/payments')}
            />
          </div>
        </section>
      </div>

      <ConfirmModal
        open={logoutOpen}
        title="Sign Out"
        message="Are you sure you want to sign out?"
        confirmLabel="Sign Out"
        confirmColor="red"
        onCancel={() => setLogoutOpen(false)}
        onConfirm={() => {
          setLogoutOpen(false);
          void signOut();
        }}
      />
    </div>
  );
};

const StatCard: React.FC<{
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
  trend: string;
  onClick?: () => void;
}> = ({ label, value, icon, color, trend, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 hover:shadow-md transition text-left flex flex-col justify-between min-h-[120px]"
  >
    <div className="flex items-center justify-between w-full">
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center"
        style={{ backgroundColor: `${color}15`, color }}
      >
        {icon}
      </div>
      <span
        className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
        style={{ backgroundColor: `${color}12`, color }}
      >
        {trend}
      </span>
    </div>
    <div className="mt-3">
      <p className="text-xl font-extrabold text-slate-900 truncate">{value}</p>
      <p className="text-xs text-[#607D8B] mt-0.5">{label}</p>
    </div>
  </button>
);
