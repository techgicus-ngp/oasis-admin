import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  FileText,
  Grid,
  IndianRupee,
  LogOut,
  Plus,
  Search,
  UsersRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { quotationService } from '../services/quotationService';
import type { QuotationModel } from '../types/models';
import { formatDateShort, formatINR, formatNum0 } from '../utils/formatters';
import { EmptyState, Spinner } from '../components/ui';

export const EmployeeHomePage: React.FC = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [quotations, setQuotations] = useState<QuotationModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    const unsub = quotationService.subscribeEmployeeQuotations(user.uid, (list) => {
      setQuotations(list);
      setLoading(false);
    });
    return () => unsub();
  }, [user]);

  const totalValue = useMemo(
    () => quotations.reduce((sum, q) => sum + q.finalTotalAmount, 0),
    [quotations],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return quotations;
    return quotations.filter(
      (item) =>
        item.customerName.toLowerCase().includes(q) ||
        item.plotNumber.toLowerCase().includes(q) ||
        item.projectName.toLowerCase().includes(q),
    );
  }, [quotations, search]);

  return (
    <div className="min-h-screen bg-[#F0F4FF] pb-24">
      {/* Header */}
      <header className="bg-[#1565C0] text-white px-5 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold">My Quotations</h1>
          <p className="text-xs text-white/75">Hello, {user?.name}</p>
        </div>
        <div className="flex items-center gap-2 relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="p-2 rounded-xl hover:bg-white/10 transition"
            title="More"
          >
            <Grid className="w-5 h-5" />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-10 top-11 z-30 w-52 bg-white text-slate-800 rounded-2xl shadow-xl border border-slate-100 py-2">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/bookings');
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-2.5 hover:bg-slate-50"
                >
                  <CalendarDays className="w-4 h-4 text-[#6A1B9A]" />
                  <span>Bookings</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/payments');
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-2.5 hover:bg-slate-50"
                >
                  <IndianRupee className="w-4 h-4 text-[#00897B]" />
                  <span>Payments</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/customers');
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-2.5 hover:bg-slate-50"
                >
                  <UsersRound className="w-4 h-4 text-[#3949AB]" />
                  <span>Customer Tracking</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/alerts');
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-2.5 hover:bg-slate-50"
                >
                  <Bell className="w-4 h-4 text-[#F59E0B]" />
                  <span>Notifications</span>
                </button>
              </div>
            </>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            className="p-2 rounded-xl hover:bg-white/10 transition"
            title="Sign Out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Banner */}
      <div className="bg-[#1565C0] px-4 pb-5 pt-2 rounded-b-3xl">
        <div className="max-w-4xl mx-auto grid grid-cols-2 gap-3">
          <div className="bg-white/15 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 text-white">
            <FileText className="w-5 h-5 text-white/75" />
            <div>
              <p className="text-[15px] font-bold">{quotations.length}</p>
              <p className="text-[11px] text-white/75">Quotations</p>
            </div>
          </div>
          <div className="bg-white/15 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 text-white">
            <IndianRupee className="w-5 h-5 text-white/75" />
            <div>
              <p className="text-[15px] font-bold">{formatINR(totalValue)}</p>
              <p className="text-[11px] text-white/75">Total Value</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white px-4 py-3 border-b border-slate-100">
        <div className="max-w-4xl mx-auto relative">
          <Search className="w-4.5 h-4.5 text-[#1565C0] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search quotations..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5F9FF] text-sm outline-none focus:ring-2 focus:ring-[#1565C0]/20"
          />
        </div>
      </div>

      {/* List */}
      <div className="max-w-4xl mx-auto p-4">
        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<FileText className="w-8 h-8" />}
            title={search ? 'No quotations match' : 'No quotations yet'}
            subtitle={search ? 'Try another search term.' : 'Click "New Quotation" to create one.'}
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((q) => (
              <div
                key={q.id}
                onClick={() => navigate(`/quotations/${q.id}`, { state: { quotation: q } })}
                className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#1565C0]/10 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-[#1565C0]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-bold text-slate-900 truncate">
                      {q.customerName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {q.projectName} • Plot {q.plotNumber}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-[#1565C0]">
                      {formatINR(q.finalTotalAmount)}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {formatDateShort(q.quotationDate)}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-1 rounded-lg bg-[#F5F9FF] border border-[#BBDEFB] text-[11px] font-medium text-[#1565C0]">
                    {formatNum0(q.plotSize)} sq ft
                  </span>
                  <span className="px-2 py-1 rounded-lg bg-[#F5F9FF] border border-[#BBDEFB] text-[11px] font-medium text-[#1565C0]">
                    {formatINR(q.ratePerSqFt)}/sq ft
                  </span>
                  <span className="ml-auto px-2.5 py-1 rounded-lg bg-[#1565C0] text-white text-[11px] font-bold">
                    View PDF
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FAB */}
      <button
        type="button"
        onClick={() => navigate('/quotations/new')}
        className="fixed bottom-6 right-6 z-20 inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-[#1565C0] hover:bg-[#0D47A1] text-white font-bold text-sm shadow-lg transition"
      >
        <Plus className="w-5 h-5" />
        <span>New Quotation</span>
      </button>
    </div>
  );
};
