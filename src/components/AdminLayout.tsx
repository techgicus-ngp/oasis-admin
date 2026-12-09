import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  FileText,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  MapPin,
  Users,
  UsersRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { env } from '../config/env';
import { quotationService } from '../services/quotationService';
import { bookingService } from '../services/bookingService';
import { buildDueItems, getDueBadgeCount } from '../services/notificationEngine';
import type { BookingModel, QuotationModel } from '../types/models';
import { ConfirmModal } from './ui';

export const AdminLayout: React.FC = () => {
  const { user, signOut } = useAuth();
  // const [quotations, setQuotations] = useState<QuotationModel[]>([]);
  // const [bookings, setBookings] = useState<BookingModel[]>([]);
  const [logoutOpen, setLogoutOpen] = useState(false);

  // useEffect(() => {
  //   const uq = quotationService.subscribeAllQuotations(setQuotations);
  //   const ub = bookingService.subscribeAllBookings(setBookings);
  //   return () => {
  //     uq();
  //     ub();
  //   };
  // }, []);

  // const badgeCount = useMemo(
  //   () => getDueBadgeCount(buildDueItems(quotations, bookings)),
  //   [quotations, bookings],
  // );

  const navItems: {
    to: string;
    label: string;
    icon: typeof LayoutDashboard;
    end?: boolean;
    badge?: number;
  }[] = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/employees', label: 'Employees', icon: Users },
    { to: '/quotations', label: 'Quotations', icon: FileText },
    { to: '/customers', label: 'Customers', icon: UsersRound },
    { to: '/bookings', label: 'Bookings', icon: CalendarDays },
    { to: '/payments', label: 'Payments', icon: IndianRupee },
    // { to: '/alerts', label: 'Alerts', icon: Bell, badge: badgeCount },
    { to: '/site-visits', label: 'Site Visits', icon: MapPin },
  ];

  const mobileNavItems = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/employees', label: 'Employees', icon: Users },
    { to: '/quotations', label: 'Quotations', icon: FileText },
    { to: '/bookings', label: 'Bookings', icon: CalendarDays },
    { to: '/payments', label: 'Payments', icon: IndianRupee },
  ];

  return (
    <div className="min-h-screen flex bg-[#F5F7FF]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 bg-[#1A237E] text-white shrink-0 sticky top-0 h-screen">
        <div className="p-6 border-b border-white/10">
          <h2 className="text-[15px] font-extrabold tracking-wider leading-snug uppercase">
            {env.branding.companyName}
          </h2>
          <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-[2px] text-[#00BCD4] bg-[#00BCD4]/20 border border-[#00BCD4]/40">
            ADMIN
          </span>
        </div>

        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm transition ${
                    isActive
                      ? 'bg-white/15 text-white font-semibold border border-white/20'
                      : 'text-white/65 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-5 h-5 ${isActive ? 'text-[#00BCD4]' : 'text-white/60'}`} />
                    <span className="flex-1">{item.label}</span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="px-1.5 py-0.5 min-w-[20px] text-center rounded-full bg-red-500 text-white text-[10px] font-bold">
                        {item.badge > 99 ? '99+' : item.badge}
                      </span>
                    )}
                    {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#00BCD4]" />}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center font-bold text-sm shrink-0">
            {user?.name ? user.name[0].toUpperCase() : 'A'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold truncate">{user?.name || 'Admin'}</p>
            <p className="text-[11px] text-white/55">Administrator</p>
          </div>
          <button
            type="button"
            title="Sign Out"
            onClick={() => setLogoutOpen(true)}
            className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition"
          >
            <LogOut className="w-4.5 h-4.5" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 pb-20 lg:pb-0">
        <Outlet />
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 shadow-[0_-4px_20px_rgba(26,35,126,0.08)] flex justify-around py-2 px-1">
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center px-3 py-1.5 rounded-full text-[11px] transition ${
                  isActive
                    ? 'bg-[#1A237E]/10 text-[#1A237E] font-semibold'
                    : 'text-[#607D8B]'
                }`
              }
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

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
