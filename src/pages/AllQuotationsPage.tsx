import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  FileText,
  IndianRupee,
  Plus,
  Ruler,
  Search,
  User,
} from 'lucide-react';
import { quotationService } from '../services/quotationService';
import type { QuotationModel } from '../types/models';
import { formatDateShort, formatINR, formatNum0 } from '../utils/formatters';
import { EmptyState, Spinner } from '../components/ui';

export const AllQuotationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [quotations, setQuotations] = useState<QuotationModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const unsub = quotationService.subscribeAllQuotations((list) => {
      setQuotations(list);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return quotations;
    return quotations.filter(
      (item) =>
        item.customerName.toLowerCase().includes(q) ||
        item.plotNumber.toLowerCase().includes(q) ||
        item.projectName.toLowerCase().includes(q) ||
        item.createdByName.toLowerCase().includes(q),
    );
  }, [quotations, search]);

  return (
    <div className="min-h-screen bg-[#F0F4FF] pb-24">
      <header className="bg-[#1565C0] text-white px-5 py-4 shadow-sm">
        <h1 className="text-lg font-bold">All Quotations</h1>
      </header>

      <div className="bg-white px-4 py-3 border-b border-slate-100">
        <div className="max-w-5xl mx-auto relative">
          <Search className="w-4.5 h-4.5 text-[#1565C0] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer, plot, project..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5F9FF] text-sm outline-none focus:ring-2 focus:ring-[#1565C0]/20"
          />
        </div>
      </div>

      <div className="max-w-5xl mx-auto p-4">
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<FileText className="w-8 h-8" />}
            title={search ? 'No quotations match your search' : 'No quotations yet'}
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((q) => {
              const stColor =
                q.status === 'booked'
                  ? '#F59E0B'
                  : q.status === 'sold'
                    ? '#2E7D32'
                    : '#64748B';
              return (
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

                  <div className="border-t border-slate-100 my-3" />

                  <div className="flex flex-wrap items-center gap-2">
                    <Chip icon={<Ruler className="w-3 h-3" />} label={`${formatNum0(q.plotSize)} sq ft`} />
                    <Chip
                      icon={<IndianRupee className="w-3 h-3" />}
                      label={`${formatNum0(q.ratePerSqFt)}/sq ft`}
                    />
                    <span
                      className="px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase border"
                      style={{
                        color: stColor,
                        backgroundColor: `${stColor}1A`,
                        borderColor: stColor,
                      }}
                    >
                      {q.status}
                    </span>
                    {q.paymentDate && (
                      <Chip
                        icon={<CalendarCheck className="w-3 h-3" />}
                        label={formatDateShort(q.paymentDate)}
                      />
                    )}
                    <span className="ml-auto">
                      <Chip icon={<User className="w-3 h-3" />} label={q.createdByName} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => navigate('/quotations/new')}
        className="fixed bottom-20 lg:bottom-6 right-6 inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-[#1565C0] hover:bg-[#0D47A1] text-white font-bold text-sm shadow-lg"
      >
        <Plus className="w-5 h-5" />
        <span>New Quotation</span>
      </button>
    </div>
  );
};

const Chip: React.FC<{ icon: React.ReactNode; label: string }> = ({ icon, label }) => (
  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#F5F9FF] border border-[#BBDEFB] text-[11px] font-medium text-[#1565C0]">
    {icon}
    <span>{label}</span>
  </span>
);
