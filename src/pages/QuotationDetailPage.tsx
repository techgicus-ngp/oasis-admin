import React, { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  FileDown,
  Home,
  Printer,
  RefreshCw,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { env } from '../config/env';
import { quotationService } from '../services/quotationService';
import { downloadQuotationPdf } from '../services/quotationPdf';
import {
  type QuotationModel,
  getQuotationPayByDaysDate,
  getQuotationPayByMonthsDate,
} from '../types/models';
import {
  formatDateFull,
  formatDateMedium,
  formatINR,
  formatNum0,
  fromDateInputValue,
  toDateInputValue,
} from '../utils/formatters';
import { ConfirmModal } from '../components/ui';

export const QuotationDetailPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();
  const { user, showToast } = useAuth();

  const initialQuotation = (location.state as { quotation?: QuotationModel } | null)?.quotation;
  const [quotation, setQuotation] = useState<QuotationModel | undefined>(initialQuotation);

  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [tempStatus, setTempStatus] = useState(initialQuotation?.status ?? 'quotation');
  const [tempPaymentDate, setTempPaymentDate] = useState<string>(
    initialQuotation?.paymentDate ? toDateInputValue(initialQuotation.paymentDate) : '',
  );
  const [savingStatus, setSavingStatus] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  if (!quotation) {
    return (
      <div className="min-h-screen bg-[#F0F4FF] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-slate-600 font-medium">
          Quotation #{id} not loaded directly. Please open from Quotations list.
        </p>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mt-4 px-5 py-2.5 rounded-xl bg-[#1565C0] text-white text-sm font-semibold"
        >
          Go Back
        </button>
      </div>
    );
  }

  const isAdmin = user?.role === 'admin';
  const canEditBooking = user?.role === 'admin' || user?.role === 'accountant';
  const canConvert = canEditBooking && Boolean(user) && quotation.status === 'quotation';

  const statusColor =
    quotation.status === 'booked'
      ? '#F59E0B'
      : quotation.status === 'sold'
        ? '#2E7D32'
        : '#64748B';

  const handleSaveStatus = async () => {
    if (!quotation.id) return;
    setSavingStatus(true);
    try {
      const parsedDate = tempPaymentDate ? fromDateInputValue(tempPaymentDate) : null;
      await quotationService.updateBookingStatus(quotation.id, {
        status: tempStatus,
        paymentDate: parsedDate,
      });
      setQuotation({ ...quotation, status: tempStatus, paymentDate: parsedDate });
      setStatusModalOpen(false);
      showToast('Status updated', 'success');
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    } finally {
      setSavingStatus(false);
    }
  };

  const handleDelete = async () => {
    setDeleteConfirmOpen(false);
    if (!quotation.id) return;
    try {
      await quotationService.deleteQuotation(quotation.id);
      showToast('Quotation deleted', 'success');
      navigate(-1);
    } catch (err) {
      showToast(`Error deleting: ${err instanceof Error ? err.message : err}`, 'error');
    }
  };

  const handleDownloadPdf = async () => {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      await downloadQuotationPdf(quotation);
      showToast('Quotation PDF downloaded', 'success');
    } catch (err) {
      showToast(`PDF error: ${err instanceof Error ? err.message : err}`, 'error');
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F4FF] pb-14">
      <header className="bg-[#1565C0] text-white px-5 py-4 flex items-center justify-between print:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-1.5 rounded-lg hover:bg-white/10"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold">Quotation Preview</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={downloadingPdf}
            onClick={() => void handleDownloadPdf()}
            title="Download PDF"
            className="p-2 rounded-xl hover:bg-white/10 disabled:opacity-50"
          >
            <FileDown className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            title="Print"
            className="p-2 rounded-xl hover:bg-white/10"
          >
            <Printer className="w-5 h-5" />
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setDeleteConfirmOpen(true)}
              title="Delete Quotation"
              className="p-2 rounded-xl hover:bg-white/10"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          )}
        </div>
      </header>

      <div className="max-w-4xl mx-auto p-4 space-y-4">
        {/* Header Card */}
        <div className="rounded-2xl bg-gradient-to-br from-[#1565C0] to-[#1976D2] p-5 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={env.branding.logoPath}
              alt={env.branding.companyName}
              className="w-13 h-13 rounded-lg object-contain bg-white"
            />
            <div>
              <h2 className="text-lg font-bold tracking-wide">
                {quotation.projectName ? quotation.projectName.toUpperCase() : 'REAL ESTATE'}
              </h2>
              <p className="text-xs text-white/75">Real Estate Quotation</p>
            </div>
          </div>
          <div className="text-right">
            <span className="inline-block px-3 py-1 rounded-full bg-white/20 text-[11px] font-bold tracking-widest">
              QUOTATION
            </span>
            <p className="text-xs text-white/80 mt-1.5">
              {formatDateFull(quotation.quotationDate)}
            </p>
            {quotation.id && (
              <p className="text-[10px] text-white/50">
                Ref: {quotation.id.slice(0, 8).toUpperCase()}
              </p>
            )}
          </div>
        </div>

        {/* Convert to Booking Banner */}
        {canConvert && (
          <div className="rounded-2xl bg-[#6A1B9A]/5 border border-[#6A1B9A]/30 p-4 flex flex-wrap items-center gap-3 print:hidden">
            <div className="p-2.5 rounded-xl bg-[#6A1B9A]/15 text-[#6A1B9A]">
              <RefreshCw className="w-5 h-5" />
            </div>
            <p className="flex-1 text-xs sm:text-sm text-slate-700">
              Ready to book? Convert this quotation into a booking to start tracking payments.
            </p>
            <button
              type="button"
              onClick={() =>
                navigate('/bookings/new', { state: { fromQuotation: quotation } })
              }
              className="px-4 py-2 rounded-xl bg-[#6A1B9A] hover:bg-purple-900 text-white text-xs font-bold"
            >
              Convert
            </button>
          </div>
        )}

        {/* Booking Status Card */}
        <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
          <span
            className="px-3 py-1 rounded-full text-[11px] font-bold uppercase border"
            style={{
              color: statusColor,
              backgroundColor: `${statusColor}1A`,
              borderColor: statusColor,
            }}
          >
            {quotation.status}
          </span>
          <span className="flex-1 text-xs text-slate-500">
            {quotation.paymentDate
              ? `Payment date: ${formatDateMedium(quotation.paymentDate)}`
              : 'No payment date set'}
          </span>
          {canEditBooking && quotation.id && (
            <button
              type="button"
              onClick={() => {
                setTempStatus(quotation.status);
                setTempPaymentDate(
                  quotation.paymentDate ? toDateInputValue(quotation.paymentDate) : '',
                );
                setStatusModalOpen(true);
              }}
              className="text-xs font-bold text-[#1565C0] hover:underline print:hidden"
            >
              Update
            </button>
          )}
        </div>

        {/* Customer & Project */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <InfoBox
            title="Customer"
            icon={<User className="w-4 h-4" />}
            rows={[
              ['Name', quotation.customerName],
              ['Mobile', quotation.mobileNumber],
              ['Address', quotation.address],
            ]}
          />
          <InfoBox
            title="Project"
            icon={<Home className="w-4 h-4" />}
            rows={[
              ['Project', quotation.projectName],
              ['Plot No.', quotation.plotNumber],
              ...(quotation.khNo ? [['KH. No.', quotation.khNo] as [string, string]] : []),
              ['Plot Size', `${formatNum0(quotation.plotSize)} sq ft`],
              ['Rate', `${formatINR(quotation.ratePerSqFt)}/sq ft`],
              ['By', quotation.createdByName],
            ]}
          />
        </div>

        {/* Due Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <DueChip
            label={`Down payment due (${quotation.payDaysDuration} days)`}
            date={formatDateMedium(getQuotationPayByDaysDate(quotation))}
          />
          <DueChip
            label={`Balance due (${quotation.payMonthsDuration} month${quotation.payMonthsDuration > 1 ? 's' : ''})`}
            date={formatDateMedium(getQuotationPayByMonthsDate(quotation))}
          />
        </div>

        {/* Amount Breakdown */}
        <AmountSection
          title="Plot Amount"
          rows={[
            { label: 'Total Plot Amount', value: quotation.totalPlotAmount, highlight: true },
            { label: 'Booking Amount', value: quotation.bookingAmount },
            { label: 'Down Payment', value: quotation.downPayment },
            { label: 'Loan Amount (Auto)', value: quotation.loanAmount, auto: true },
          ]}
        />

        <AmountSection
          title="Stamp Duty & Registration"
          rows={[
            {
              label: `Stamp Duty (${quotation.stampDutyPercent.toFixed(0)}%)`,
              value: quotation.stampDutyAmount,
            },
            { label: 'Registration', value: quotation.registrationAmount },
            { label: 'DSC', value: quotation.dsc },
            {
              label: 'Sub Total',
              value:
                quotation.stampDutyAmount + quotation.registrationAmount + quotation.dsc,
              highlight: true,
            },
          ]}
        />

        <AmountSection
          title="Administrative Charges"
          rows={[
            { label: 'Legal Fees', value: quotation.legalFees },
            { label: 'Maintenance', value: quotation.maintenance },
            { label: 'Admin Total', value: quotation.adminTotal, highlight: true, auto: true },
          ]}
        />

        {/* Grand Total */}
        <div className="rounded-2xl bg-gradient-to-r from-[#0D47A1] to-[#1976D2] p-5 text-white shadow-lg flex items-center justify-between">
          <div>
            <p className="text-xs text-white/75 tracking-wider">FINAL TOTAL AMOUNT</p>
            <p className="text-[11px] text-white/50 mt-0.5">All inclusive</p>
          </div>
          <p className="text-2xl font-extrabold">{formatINR(quotation.finalTotalAmount)}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 print:hidden">
          <button
            type="button"
            disabled={downloadingPdf}
            onClick={() => void handleDownloadPdf()}
            className="py-3.5 rounded-2xl bg-[#1565C0] hover:bg-[#0D47A1] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <FileDown className="w-5 h-5" />
            <span>{downloadingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="py-3.5 rounded-2xl bg-white border border-[#1565C0] text-[#1565C0] hover:bg-blue-50 font-bold text-sm shadow-sm flex items-center justify-center gap-2"
          >
            <Printer className="w-5 h-5" />
            <span>Print Quotation</span>
          </button>
        </div>
      </div>

      {/* Edit Booking Status Modal */}
      {statusModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Update Booking Status</h3>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Status</label>
              <select
                value={tempStatus}
                onChange={(e) => setTempStatus(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="quotation">quotation</option>
                <option value="booked">booked</option>
                <option value="sold">sold</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Payment Date
              </label>
              <input
                type="date"
                value={tempPaymentDate}
                onChange={(e) => setTempPaymentDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStatusModalOpen(false)}
                className="px-4 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingStatus}
                onClick={() => void handleSaveStatus()}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#1565C0] hover:bg-[#0D47A1]"
              >
                {savingStatus ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={deleteConfirmOpen}
        title="Delete Quotation"
        message={`Delete quotation for ${quotation.customerName}? This cannot be undone.`}
        confirmLabel="Delete"
        confirmColor="red"
        onCancel={() => setDeleteConfirmOpen(false)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
};

const InfoBox: React.FC<{
  title: string;
  icon: React.ReactNode;
  rows: [string, string][];
}> = ({ title, icon, rows }) => (
  <div className="bg-white rounded-2xl p-4 shadow-sm">
    <h3 className="text-xs font-bold text-[#1565C0] flex items-center gap-1.5 mb-3">
      {icon}
      <span>{title}</span>
    </h3>
    <div className="space-y-1.5">
      {rows.map(([k, v]) => (
        <div key={k} className="flex text-xs gap-2">
          <span className="w-16 text-slate-400 shrink-0">{k}:</span>
          <span className="font-semibold text-slate-800 break-words">{v || '—'}</span>
        </div>
      ))}
    </div>
  </div>
);

const DueChip: React.FC<{ label: string; date: string }> = ({ label, date }) => (
  <div className="bg-[#E8F5E9] border border-[#A5D6A7] rounded-xl px-3.5 py-2.5 flex items-center gap-2.5">
    <Calendar className="w-4 h-4 text-[#2E7D32] shrink-0" />
    <div>
      <p className="text-[10px] text-[#2E7D32]">{label}</p>
      <p className="text-xs font-bold text-[#1B5E20]">{date}</p>
    </div>
  </div>
);

const AmountSection: React.FC<{
  title: string;
  rows: Array<{ label: string; value: number; highlight?: boolean; auto?: boolean }>;
}> = ({ title, rows }) => (
  <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
    <div className="bg-[#E3F2FD] px-4 py-2.5 text-xs font-bold text-[#1565C0]">
      {title}
    </div>
    <div className="divide-y divide-slate-100">
      {rows.map((r) => (
        <div
          key={r.label}
          className={`px-4 py-2.5 flex items-center justify-between text-xs ${
            r.highlight
              ? 'bg-[#0D47A1]/5 text-[#0D47A1] font-bold'
              : r.auto
                ? 'bg-[#E8F5E9] text-[#2E7D32] font-semibold'
                : 'text-slate-800'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            {r.auto && <Sparkles className="w-3.5 h-3.5 text-[#2E7D32]" />}
            <span>{r.label}</span>
          </span>
          <span className={r.highlight || r.auto ? 'font-bold' : 'font-medium'}>
            {formatINR(r.value)}
          </span>
        </div>
      ))}
    </div>
  </div>
);
