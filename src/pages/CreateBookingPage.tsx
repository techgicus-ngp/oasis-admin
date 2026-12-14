import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calculator,
  Calendar,
  CheckCircle2,
  Home,
  Landmark,
  Receipt,
  RefreshCw,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { env } from '../config/env';
import { bookingService } from '../services/bookingService';
import { mapService } from '../services/mapService';
import {
  type BookingModel,
  type PlotData,
  type QuotationModel,
  addDays,
  addMonths,
  getQuotationAdminTotal,
  getQuotationFinalTotal,
} from '../types/models';
import {
  formatDateMedium,
  formatINR,
  fromDateInputValue,
  toDateInputValue,
} from '../utils/formatters';

function autoRegistration(total: number): number {
  return total <= 3000000 ? total * 0.01 : 30000;
}

export const CreateBookingPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, showToast } = useAuth();
  const navState =
    (location.state as {
      fromQuotation?: QuotationModel;
      prefilledPlot?: PlotData;
      prefilledMapId?: string;
      prefilledMapName?: string;
    } | null) ?? null;

  const fromQuotation = navState?.fromQuotation;
  const prefilledPlot = navState?.prefilledPlot;
  const prefilledMapId = navState?.prefilledMapId ?? '';
  const prefilledMapName = navState?.prefilledMapName ?? '';
  const isConversion = Boolean(fromQuotation);

  const initialPlotSqFt = prefilledPlot
    ? prefilledPlot.areaSqFt > 0
      ? prefilledPlot.areaSqFt.toFixed(0)
      : prefilledPlot.area > 0
        ? (prefilledPlot.area * 10.7639).toFixed(0)
        : ''
    : '';

  const [customerName, setCustomerName] = useState(
    fromQuotation?.customerName ?? prefilledPlot?.ownerName ?? '',
  );
  const [mobileNumber, setMobileNumber] = useState(
    fromQuotation?.mobileNumber ?? prefilledPlot?.contactPhone ?? '',
  );
  const [address, setAddress] = useState(fromQuotation?.address ?? '');
  const [projectName, setProjectName] = useState(
    fromQuotation?.projectName ?? prefilledMapName,
  );
  const [plotNumber, setPlotNumber] = useState(
    fromQuotation?.plotNumber ?? prefilledPlot?.plotNo ?? '',
  );
  const [khNo, setKhNo] = useState(fromQuotation?.khNo ?? '');
  const [plotSize, setPlotSize] = useState(
    fromQuotation ? fromQuotation.plotSize.toFixed(0) : initialPlotSqFt,
  );
  const [ratePerSqFt, setRatePerSqFt] = useState(
    fromQuotation ? fromQuotation.ratePerSqFt.toFixed(0) : '',
  );
  const [bookingAmount, setBookingAmount] = useState(
    fromQuotation ? fromQuotation.bookingAmount.toFixed(0) : env.defaults.bookingAmount,
  );
  const [downPayment, setDownPayment] = useState(
    fromQuotation ? fromQuotation.downPayment.toFixed(0) : '0',
  );
  const [stampDutyPercent, setStampDutyPercent] = useState(() => {
    if (!fromQuotation) return env.defaults.stampDutyPercent;
    if (fromQuotation.totalPlotAmount > 0) {
      return (
        (fromQuotation.stampDutyAmount / fromQuotation.totalPlotAmount) *
        100
      ).toFixed(0);
    }
    return env.defaults.stampDutyPercent;
  });
  const [registrationOverride, setRegistrationOverride] = useState<string | null>(
    fromQuotation ? fromQuotation.registrationAmount.toFixed(0) : null,
  );
  const [dsc, setDsc] = useState(fromQuotation ? fromQuotation.dsc.toFixed(0) : '0');
  const [legalFees, setLegalFees] = useState(
    fromQuotation ? fromQuotation.legalFees.toFixed(0) : env.defaults.legalFees,
  );
  const [maintenance, setMaintenance] = useState(
    fromQuotation ? fromQuotation.maintenance.toFixed(0) : env.defaults.maintenance,
  );
  const [bookingDate, setBookingDate] = useState<Date>(new Date());
  const [payDaysDuration, setPayDaysDuration] = useState(
    fromQuotation?.payDaysDuration ?? 30,
  );
  const [payMonthsDuration, setPayMonthsDuration] = useState(
    fromQuotation?.payMonthsDuration ?? 1,
  );
  const [saving, setSaving] = useState(false);

  const calc = useMemo(() => {
    if (fromQuotation) {
      return {
        totalPlotAmount: fromQuotation.totalPlotAmount,
        loanAmount: fromQuotation.loanAmount,
        stampDutyAmount: fromQuotation.stampDutyAmount,
        registrationAmount: fromQuotation.registrationAmount,
        adminTotal: getQuotationAdminTotal(fromQuotation),
        finalTotalAmount: getQuotationFinalTotal(fromQuotation),
      };
    }
    const size = parseFloat(plotSize) || 0;
    const rate = parseFloat(ratePerSqFt) || 0;
    const booking = parseFloat(bookingAmount) || 0;
    const down = parseFloat(downPayment) || 0;
    const sdPct = parseFloat(stampDutyPercent) || 6;
    const dscAmt = parseFloat(dsc) || 0;
    const legal = parseFloat(legalFees) || 0;
    const maint = parseFloat(maintenance) || 0;

    const totalPlotAmount = size * rate;
    const loanAmount = Math.max(0, totalPlotAmount - booking - down);
    const stampDutyAmount = (totalPlotAmount * sdPct) / 100;
    const reg =
      registrationOverride !== null
        ? parseFloat(registrationOverride) || 0
        : autoRegistration(totalPlotAmount);
    const stampRegDscTotal = stampDutyAmount + reg + dscAmt;
    const adminTotal = legal + maint;
    const finalTotalAmount = totalPlotAmount + stampRegDscTotal + adminTotal;

    return {
      totalPlotAmount,
      loanAmount,
      stampDutyAmount,
      registrationAmount: reg,
      adminTotal,
      finalTotalAmount,
    };
  }, [
    fromQuotation,
    plotSize,
    ratePerSqFt,
    bookingAmount,
    downPayment,
    stampDutyPercent,
    registrationOverride,
    dsc,
    legalFees,
    maintenance,
  ]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!isConversion && (!customerName.trim() || !projectName.trim() || !plotNumber.trim())) {
      showToast('Please fill all required fields', 'error');
      return;
    }

    setSaving(true);
    try {
      let id: string;
      if (isConversion && fromQuotation) {
        id = await bookingService.createBookingFromQuotation({
          quotation: fromQuotation,
          actor: user,
          bookingDate,
        });
      } else {
        const booking: BookingModel = {
          customerName: customerName.trim(),
          mobileNumber: mobileNumber.trim(),
          address: address.trim(),
          projectName: projectName.trim(),
          plotNumber: plotNumber.trim(),
          khNo: khNo.trim(),
          plotSize: parseFloat(plotSize) || 0,
          ratePerSqFt: parseFloat(ratePerSqFt) || 0,
          totalPlotAmount: calc.totalPlotAmount,
          bookingAmount: parseFloat(bookingAmount) || 0,
          downPayment: parseFloat(downPayment) || 0,
          loanAmount: calc.loanAmount,
          stampDutyAmount: calc.stampDutyAmount,
          registrationAmount: calc.registrationAmount,
          dsc: parseFloat(dsc) || 0,
          legalFees: parseFloat(legalFees) || 0,
          maintenance: parseFloat(maintenance) || 0,
          adminTotal: calc.adminTotal,
          corpusFund: 0,
          finalTotalAmount: calc.finalTotalAmount,
          totalPaid: 0,
          bookingDate,
          payDaysDuration,
          payMonthsDuration,
          status: 'active',
          paymentStatus: 'pending',
          source: 'manual',
          siteId: prefilledMapId || env.maps.defaultId || '',
          createdByUid: user.uid,
          createdByName: user.name,
          createdAt: new Date(),
        };
        id = await bookingService.createBooking(booking);

        if (prefilledPlot && (prefilledMapId || env.maps.defaultId)) {
          await mapService.markPlotBooked({
            mapId: prefilledMapId || env.maps.defaultId,
            mapName: projectName.trim() || prefilledMapName,
            srNo: prefilledPlot.srNo,
            plotNo: plotNumber.trim() || prefilledPlot.plotNo,
            ownerName: customerName.trim(),
            contactPhone: mobileNumber.trim(),
          });
        }
      }

      showToast(
        isConversion ? 'Booking created from quotation' : 'Booking created',
        'success',
      );
      navigate(`/bookings/${id}`, { replace: true });
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F4FF] pb-14">
      <header className="bg-[#6A1B9A] text-white px-5 py-4 flex items-center gap-3 sticky top-0 z-20 shadow-sm">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-1.5 rounded-lg hover:bg-white/10"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold">
          {isConversion
            ? 'Convert to Booking'
            : prefilledPlot
              ? `Book Plot ${prefilledPlot.plotNo}`
              : 'New Booking (Manual)'}
        </h1>
      </header>

      <form onSubmit={handleSave} className="max-w-4xl mx-auto p-4 space-y-4">
        {isConversion && fromQuotation && (
          <div className="rounded-2xl bg-[#6A1B9A]/10 border border-[#6A1B9A]/30 p-4 flex items-start gap-3">
            <RefreshCw className="w-5 h-5 text-[#6A1B9A] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
              Converting quotation for <strong>{fromQuotation.customerName}</strong> • Plot{' '}
              <strong>{fromQuotation.plotNumber}</strong>. Every field — including the payment due
              dates — is locked from the quotation; only the booking date can be set.
            </p>
          </div>
        )}
        {!isConversion && prefilledPlot && (
          <div className="rounded-2xl bg-[#6A1B9A]/10 border border-[#6A1B9A]/30 p-4 flex items-start gap-3">
            <Home className="w-5 h-5 text-[#6A1B9A] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
              Booking <strong>Plot {prefilledPlot.plotNo}</strong>
              {prefilledMapName ? ` in ${prefilledMapName}` : ''}. Plot details are pre-filled
              from the layout — saving will create the booking and mark this plot as{' '}
              <strong>Booked</strong>.
            </p>
          </div>
        )}

        <SectionCard title="Customer Details" icon={<User className="w-4 h-4" />}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field
              label="Customer Name *"
              required
              disabled={isConversion}
              value={customerName}
              onChange={setCustomerName}
            />
            <Field
              label="Mobile Number"
              type="tel"
              disabled={isConversion}
              value={mobileNumber}
              onChange={setMobileNumber}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Address</label>
            <textarea
              rows={2}
              disabled={isConversion}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm outline-none disabled:bg-slate-100"
            />
          </div>
        </SectionCard>

        <SectionCard title="Project Details" icon={<Home className="w-4 h-4" />}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field
              label="Project Name *"
              required
              disabled={isConversion}
              value={projectName}
              onChange={setProjectName}
            />
            <Field
              label="Plot Number *"
              required
              disabled={isConversion}
              value={plotNumber}
              onChange={setPlotNumber}
            />
            <Field label="KH. No." disabled={isConversion} value={khNo} onChange={setKhNo} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Booking Date
            </label>
            <input
              type="date"
              value={toDateInputValue(bookingDate)}
              onChange={(e) => setBookingDate(fromDateInputValue(e.target.value))}
              className="w-full sm:w-64 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm outline-none focus:border-[#6A1B9A]"
            />
          </div>
        </SectionCard>

        <SectionCard title="Plot Amount" icon={<Calculator className="w-4 h-4" />}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field
              label="Plot Size (sq ft) *"
              type="number"
              required
              disabled={isConversion}
              value={plotSize}
              onChange={setPlotSize}
            />
            <Field
              label="Rate / sq ft (₹) *"
              type="number"
              required
              disabled={isConversion}
              value={ratePerSqFt}
              onChange={setRatePerSqFt}
            />
          </div>
          <ReadOnly label="Total Plot Amount" value={calc.totalPlotAmount} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field
              label="Booking Amount (₹)"
              type="number"
              disabled={isConversion}
              value={bookingAmount}
              onChange={setBookingAmount}
            />
            <Field
              label="Down Payment (₹)"
              type="number"
              disabled={isConversion}
              value={downPayment}
              onChange={setDownPayment}
            />
          </div>
          <ReadOnly label="Balance Amount" value={calc.loanAmount} />
        </SectionCard>

        <SectionCard title="Payment Due Dates" icon={<Calendar className="w-4 h-4" />}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">
                Down Payment Window
              </label>
              <div className="flex gap-2">
                {[15, 30].map((d) => (
                  <button
                    key={d}
                    type="button"
                    disabled={isConversion}
                    onClick={() => setPayDaysDuration(d)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border ${
                      payDaysDuration === d
                        ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    } disabled:opacity-70`}
                  >
                    {d} Days
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-emerald-700 mt-1.5 font-medium">
                Due: {formatDateMedium(addDays(bookingDate, payDaysDuration))}
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">
                Balance Payment Window
              </label>
              <div className="flex gap-2">
                {[1, 2, 3].map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={isConversion}
                    onClick={() => setPayMonthsDuration(m)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border ${
                      payMonthsDuration === m
                        ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    } disabled:opacity-70`}
                  >
                    {m} Month{m > 1 ? 's' : ''}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-emerald-700 mt-1.5 font-medium">
                Due: {formatDateMedium(addMonths(bookingDate, payMonthsDuration))}
              </p>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Stamp Duty & Registration" icon={<Landmark className="w-4 h-4" />}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field
              label="Stamp Duty %"
              type="number"
              disabled={isConversion}
              value={stampDutyPercent}
              onChange={setStampDutyPercent}
            />
            <ReadOnly label="Stamp Duty Amount" value={calc.stampDutyAmount} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field
              label="Registration Amount (1% if ≤ ₹30L, else ₹30,000)"
              type="number"
              disabled={isConversion}
              value={
                registrationOverride !== null
                  ? registrationOverride
                  : calc.registrationAmount.toFixed(0)
              }
              onChange={setRegistrationOverride}
            />
            <Field
              label="DSC (₹)"
              type="number"
              disabled={isConversion}
              value={dsc}
              onChange={setDsc}
            />
          </div>
        </SectionCard>

        <SectionCard title="Administrative Charges" icon={<Receipt className="w-4 h-4" />}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field
              label="Legal Fees (₹)"
              type="number"
              disabled={isConversion}
              value={legalFees}
              onChange={setLegalFees}
            />
            <Field
              label="Maintenance (₹)"
              type="number"
              disabled={isConversion}
              value={maintenance}
              onChange={setMaintenance}
            />
          </div>
          <ReadOnly label="Admin Total" value={calc.adminTotal} />
        </SectionCard>

        <div className="rounded-2xl bg-gradient-to-r from-[#6A1B9A] to-purple-700 p-5 text-white shadow-md flex items-center justify-between">
          <div>
            <p className="text-xs text-white/75 tracking-wider">FINAL BOOKING TOTAL</p>
            <p className="text-[11px] text-white/60">Plot + Stamp Duty + Registration + Admin</p>
          </div>
          <p className="text-2xl font-extrabold">{formatINR(calc.finalTotalAmount)}</p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-4 rounded-2xl bg-[#6A1B9A] hover:bg-purple-900 text-white font-bold text-base shadow-lg transition disabled:opacity-60 flex items-center justify-center gap-2"
        >
          <CheckCircle2 className="w-5 h-5" />
          <span>
            {saving ? 'Saving...' : isConversion ? 'Confirm Booking' : 'Create Booking'}
          </span>
        </button>
      </form>
    </div>
  );
};

const SectionCard: React.FC<{
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, icon, children }) => (
  <div className="bg-white rounded-2xl p-5 shadow-sm space-y-3">
    <h2 className="text-sm font-bold text-[#6A1B9A] flex items-center gap-2">
      {icon}
      <span>{title}</span>
    </h2>
    {children}
  </div>
);

const Field: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
  required?: boolean;
  disabled?: boolean;
}> = ({ label, value, onChange, type = 'text', required, disabled }) => (
  <div>
    <label className="block text-xs font-medium text-slate-500 mb-1">{label}</label>
    <input
      type={type}
      step={type === 'number' ? 'any' : undefined}
      required={required}
      disabled={disabled}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm outline-none focus:border-[#6A1B9A] disabled:bg-slate-100 disabled:text-slate-600"
    />
  </div>
);

const ReadOnly: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className="px-4 py-2.5 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-between">
    <span className="text-xs font-semibold text-[#6A1B9A]">{label}</span>
    <span className="text-sm font-bold text-[#6A1B9A]">{formatINR(value)}</span>
  </div>
);
