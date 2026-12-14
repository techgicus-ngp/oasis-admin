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
  Save,
  Search,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { env } from '../config/env';
import { mapService } from '../services/mapService';
import { quotationService } from '../services/quotationService';
import {
  type PlotData,
  type QuotationModel,
  addDays,
  addMonths,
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

export const CreateQuotationPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, showToast } = useAuth();
  const state = (location.state as {
    existing?: QuotationModel;
    prefilledPlot?: PlotData;
    prefilledMapName?: string;
  } | null) ?? null;

  const existing = state?.existing;
  const prefilledPlot = state?.prefilledPlot;

  const [plotSearch, setPlotSearch] = useState(
    existing?.plotNumber ?? prefilledPlot?.plotNo ?? '',
  );
  const [searchingPlot, setSearchingPlot] = useState(false);
  const [plotNotFound, setPlotNotFound] = useState(false);
  const [selectedPlot, setSelectedPlot] = useState<PlotData | null>(prefilledPlot ?? null);
  const [selectedMapId, setSelectedMapId] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState(existing?.customerName ?? '');
  const [mobileNumber, setMobileNumber] = useState(existing?.mobileNumber ?? '');
  const [customerEmail, setCustomerEmail] = useState(existing?.customerEmail ?? '');
  const [address, setAddress] = useState(existing?.address ?? '');
  const [projectName, setProjectName] = useState(
    existing?.projectName ?? state?.prefilledMapName ?? '',
  );
  const [plotNumber, setPlotNumber] = useState(
    existing?.plotNumber ?? prefilledPlot?.plotNo ?? '',
  );
  const [khNo, setKhNo] = useState(existing?.khNo ?? '');
  const [dimensions, setDimensions] = useState(
    existing?.dimensions ?? prefilledPlot?.dimensions ?? '',
  );
  const [facing, setFacing] = useState(existing?.facing ?? prefilledPlot?.facing ?? '');
  const [plotSize, setPlotSize] = useState(
    existing ? String(existing.plotSize) : prefilledPlot ? prefilledPlot.areaSqFt.toFixed(0) : '',
  );
  const [ratePerSqFt, setRatePerSqFt] = useState(
    existing ? String(existing.ratePerSqFt) : '',
  );
  const [bookingAmount, setBookingAmount] = useState(
    existing ? String(existing.bookingAmount) : env.defaults.bookingAmount,
  );
  const [downPaymentOption, setDownPaymentOption] = useState<'10%' | '20%'>(() => {
    if (existing?.downPaymentPercent) {
      return existing.downPaymentPercent <= 12 ? '10%' : '20%';
    }
    if (existing && existing.downPayment > 0 && existing.totalPlotAmount > 0) {
      const pct = Math.round(
        ((existing.downPayment + existing.bookingAmount) / existing.totalPlotAmount) * 100,
      );
      return pct <= 12 ? '10%' : '20%';
    }
    return '20%';
  });
  const [manualDownPayment, setManualDownPayment] = useState<string | null>(
    existing ? String(existing.downPayment) : null,
  );

  const [stampDutyPercent, setStampDutyPercent] = useState(
    existing ? String(existing.stampDutyPercent) : env.defaults.stampDutyPercent,
  );
  const [dsc, setDsc] = useState(existing ? String(existing.dsc) : '0');
  const [legalFees, setLegalFees] = useState(
    existing ? String(existing.legalFees) : env.defaults.legalFees,
  );
  const [maintenance, setMaintenance] = useState(
    existing ? String(existing.maintenance) : env.defaults.maintenance,
  );
  const [quotationDate, setQuotationDate] = useState<Date>(
    existing?.quotationDate ?? new Date(),
  );
  const [payDaysDuration, setPayDaysDuration] = useState(existing?.payDaysDuration ?? 30);
  const [payMonthsDuration, setPayMonthsDuration] = useState(
    existing?.payMonthsDuration ?? 1,
  );
  const [saving, setSaving] = useState(false);

  const calc = useMemo(() => {
    const size = parseFloat(plotSize) || 0;
    const rate = parseFloat(ratePerSqFt) || 0;
    const booking = parseFloat(bookingAmount) || 0;
    const sdPct = parseFloat(stampDutyPercent) || 6;
    const dscAmt = parseFloat(dsc) || 0;
    const legal = parseFloat(legalFees) || 0;
    const maint = parseFloat(maintenance) || 0;

    const totalPlotAmount = size * rate;
    const pctNum = downPaymentOption === '10%' ? 10 : 20;
    const pct = pctNum / 100;
    const autoDown = totalPlotAmount > 0 ? Math.max(0, totalPlotAmount * pct - booking) : 0;
    const downPayment =
      manualDownPayment !== null ? parseFloat(manualDownPayment) || 0 : autoDown;
    const downPaymentPercent =
      manualDownPayment !== null && totalPlotAmount > 0
        ? Math.round(((downPayment + booking) / totalPlotAmount) * 100)
        : pctNum;
    const loanAmount = Math.max(0, totalPlotAmount - booking - downPayment);
    const stampDutyAmount = (totalPlotAmount * sdPct) / 100;
    const registrationAmount = autoRegistration(totalPlotAmount);
    const stampRegDscTotal = stampDutyAmount + registrationAmount + dscAmt;
    const adminTotal = legal + maint;
    const finalTotalAmount = totalPlotAmount + stampRegDscTotal + adminTotal;

    return {
      size,
      rate,
      booking,
      sdPct,
      dscAmt,
      legal,
      maint,
      totalPlotAmount,
      downPayment,
      downPaymentPercent,
      loanAmount,
      stampDutyAmount,
      registrationAmount,
      stampRegDscTotal,
      adminTotal,
      finalTotalAmount,
    };
  }, [
    plotSize,
    ratePerSqFt,
    bookingAmount,
    downPaymentOption,
    manualDownPayment,
    stampDutyPercent,
    dsc,
    legalFees,
    maintenance,
  ]);

  const handleSearchPlot = async () => {
    if (!plotSearch.trim()) return;
    setSearchingPlot(true);
    setPlotNotFound(false);
    setSelectedPlot(null);
    setSelectedMapId(null);
    try {
      const res = await mapService.findPlotAcrossMaps(plotSearch.trim());
      if (!res) {
        setPlotNotFound(true);
      } else {
        setSelectedPlot(res.plot);
        setSelectedMapId(res.mapId);
        setPlotNumber(res.plot.plotNo);
        setPlotSize(res.plot.areaSqFt.toFixed(0));
        setProjectName(res.mapName);
        setDimensions(res.plot.dimensions || '');
        setFacing(res.plot.facing || '');
      }
    } catch (err) {
      showToast(`Error searching plot: ${err instanceof Error ? err.message : err}`, 'error');
    } finally {
      setSearchingPlot(false);
    }
  };

  const clearPlot = () => {
    setSelectedPlot(null);
    setSelectedMapId(null);
    setPlotSearch('');
    setPlotNumber('');
    setPlotSize('');
    setProjectName('');
    setDimensions('');
    setFacing('');
    setPlotNotFound(false);
    setManualDownPayment(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!selectedPlot && !existing) {
      showToast('Please search and select a plot first', 'error');
      return;
    }
    if (!customerName.trim() || !projectName.trim() || !plotNumber.trim()) {
      showToast('Please fill required customer and project fields', 'error');
      return;
    }

    setSaving(true);
    try {
      const quotation: QuotationModel = {
        id: existing?.id,
        customerName: customerName.trim(),
        mobileNumber: mobileNumber.trim(),
        customerEmail: customerEmail.trim(),
        address: address.trim(),
        projectName: projectName.trim(),
        plotNumber: plotNumber.trim(),
        khNo: khNo.trim(),
        dimensions: dimensions.trim(),
        facing: facing.trim(),
        plotSize: calc.size,
        ratePerSqFt: calc.rate,
        totalPlotAmount: calc.totalPlotAmount,
        bookingAmount: calc.booking,
        downPayment: calc.downPayment,
        downPaymentPercent: calc.downPaymentPercent,
        loanAmount: calc.loanAmount,
        stampDutyPercent: calc.sdPct,
        stampDutyAmount: calc.stampDutyAmount,
        registrationPercent: 0,
        registrationAmount: calc.registrationAmount,
        dsc: calc.dscAmt,
        legalFees: calc.legal,
        maintenance: calc.maint,
        adminTotal: calc.adminTotal,
        corpusFund: 0,
        finalTotalAmount: calc.finalTotalAmount,
        quotationDate,
        payDaysDuration,
        payMonthsDuration,
        createdByUid: user.uid,
        createdByName: user.name,
        siteId: selectedMapId ?? existing?.siteId ?? env.maps.defaultId ?? '',
        status: existing?.status ?? 'quotation',
        paymentDate: existing?.paymentDate ?? null,
      };

      let id: string;
      if (existing?.id) {
        await quotationService.updateQuotation(existing.id, quotation);
        id = existing.id;
      } else {
        id = await quotationService.createQuotation(quotation);
      }
      const saved: QuotationModel = { ...quotation, id };
      showToast('Quotation saved!', 'success');
      navigate(`/quotations/${id}`, { replace: true, state: { quotation: saved } });
    } catch (err) {
      showToast(`Error saving: ${err instanceof Error ? err.message : err}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F4FF] pb-12">
      <header className="bg-[#1565C0] text-white px-5 py-4 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-1.5 rounded-lg hover:bg-white/10"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold">
            {existing ? 'Edit Quotation' : 'New Quotation'}
          </h1>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={(e) => void handleSave(e as unknown as React.FormEvent)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-bold disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save'}</span>
        </button>
      </header>

      <form onSubmit={handleSave} className="max-w-4xl mx-auto p-4 space-y-4">
        {/* Live Summary Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-[#0D47A1] to-[#1976D2] p-5 text-white shadow-md flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-white/75">
              Final Total Amount
            </p>
            <p className="text-2xl font-extrabold mt-0.5">
              {formatINR(calc.finalTotalAmount)}
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-right">
            <div>
              <p className="text-[11px] text-white/70">Plot Amount</p>
              <p className="text-sm font-bold">{formatINR(calc.totalPlotAmount)}</p>
            </div>
            <div>
              <p className="text-[11px] text-white/70">Stamp + Reg + DSC</p>
              <p className="text-sm font-bold">{formatINR(calc.stampRegDscTotal)}</p>
            </div>
            <div>
              <p className="text-[11px] text-white/70">Admin Charges</p>
              <p className="text-sm font-bold">{formatINR(calc.adminTotal)}</p>
            </div>
            <div>
              <p className="text-[11px] text-white/70">Loan Amount</p>
              <p className="text-sm font-bold">{formatINR(calc.loanAmount)}</p>
            </div>
          </div>
        </div>

        {/* Plot Search */}
        <div className="bg-white rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1565C0] flex items-center gap-2">
              <Search className="w-4 h-4" />
              <span>Search Plot from Layout</span>
            </h2>
            {selectedPlot && (
              <button
                type="button"
                onClick={clearPlot}
                className="text-xs text-red-500 font-semibold flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> Clear
              </button>
            )}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={plotSearch}
              onChange={(e) => setPlotSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleSearchPlot();
                }
              }}
              placeholder="Enter Plot No or Sr No..."
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#F5F9FF] border border-slate-200 text-sm outline-none focus:border-[#1565C0]"
            />
            <button
              type="button"
              disabled={searchingPlot}
              onClick={() => void handleSearchPlot()}
              className="px-5 py-2.5 rounded-xl bg-[#1565C0] hover:bg-[#0D47A1] text-white text-sm font-bold disabled:opacity-60"
            >
              {searchingPlot ? 'Searching...' : 'Find Plot'}
            </button>
          </div>

          {selectedPlot && (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Selected <strong>Plot {selectedPlot.plotNo}</strong> •{' '}
                {selectedPlot.areaSqFt.toFixed(0)} sq ft • {projectName} (
                {selectedPlot.status})
              </span>
            </div>
          )}
          {plotNotFound && (
            <p className="text-xs text-red-600 font-medium">
              Plot not found in any layout. Check the plot number and try again.
            </p>
          )}
        </div>

        {/* Customer Details */}
        <SectionCard title="Customer Details" icon={<User className="w-4 h-4" />}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <InputField
              label="Customer Name *"
              required
              value={customerName}
              onChange={setCustomerName}
            />
            <InputField
              label="Mobile Number"
              type="tel"
              value={mobileNumber}
              onChange={setMobileNumber}
            />
            <InputField
              label="Email"
              type="email"
              value={customerEmail}
              onChange={setCustomerEmail}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Address</label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm outline-none focus:border-[#1565C0]"
            />
          </div>
        </SectionCard>

        {/* Project Details */}
        <SectionCard title="Project Details" icon={<Home className="w-4 h-4" />}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <InputField
              label="Project Name *"
              required
              value={projectName}
              onChange={setProjectName}
            />
            <InputField
              label="Plot Number *"
              required
              value={plotNumber}
              onChange={setPlotNumber}
            />
            <InputField label="Dimensions (e.g. 7.7m x 13.8m)" value={dimensions} onChange={setDimensions} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Facing</label>
              <input
                type="text"
                list="quotation-facing-options"
                value={facing}
                onChange={(e) => setFacing(e.target.value)}
                placeholder="e.g. North"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm outline-none focus:border-[#1565C0]"
              />
              <datalist id="quotation-facing-options">
                <option value="North" />
                <option value="South" />
                <option value="East" />
                <option value="West" />
                <option value="North-East" />
                <option value="North-West" />
                <option value="South-East" />
                <option value="South-West" />
              </datalist>
            </div>
            <InputField label="KH. No. (Optional)" value={khNo} onChange={setKhNo} />
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Quotation Date
              </label>
              <input
                type="date"
                value={toDateInputValue(quotationDate)}
                onChange={(e) => setQuotationDate(fromDateInputValue(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm outline-none focus:border-[#1565C0]"
              />
            </div>
          </div>
        </SectionCard>

        {/* Plot Amount */}
        <SectionCard title="Plot Amount" icon={<Calculator className="w-4 h-4" />}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InputField
              label="Plot Size (sq ft) *"
              type="number"
              required
              value={plotSize}
              onChange={setPlotSize}
            />
            <InputField
              label="Rate / sq ft (₹) *"
              type="number"
              required
              value={ratePerSqFt}
              onChange={setRatePerSqFt}
            />
          </div>

          <ReadOnlyValue label="Total Plot Amount" value={calc.totalPlotAmount} />

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-slate-600">Down Payment %:</span>
            {(['10%', '20%'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setDownPaymentOption(opt);
                  setManualDownPayment(null);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                  downPaymentOption === opt && manualDownPayment === null
                    ? 'bg-[#1565C0] text-white border-[#1565C0]'
                    : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InputField
              label="Booking Amount (₹)"
              type="number"
              value={bookingAmount}
              onChange={setBookingAmount}
            />
            <InputField
              label="Down Payment (₹)"
              type="number"
              value={
                manualDownPayment !== null
                  ? manualDownPayment
                  : calc.downPayment.toFixed(0)
              }
              onChange={(v) => setManualDownPayment(v)}
            />
          </div>

          <ReadOnlyValue label="Loan / Balance Amount (Auto)" value={calc.loanAmount} />
        </SectionCard>

        {/* Payment Due Dates */}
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
                    onClick={() => setPayDaysDuration(d)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border ${
                      payDaysDuration === d
                        ? 'bg-[#1565C0] text-white border-[#1565C0]'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    {d} Days
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-emerald-700 mt-1.5 font-medium">
                Due: {formatDateMedium(addDays(quotationDate, payDaysDuration))}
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
                    onClick={() => setPayMonthsDuration(m)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border ${
                      payMonthsDuration === m
                        ? 'bg-[#1565C0] text-white border-[#1565C0]'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    {m} Month{m > 1 ? 's' : ''}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-emerald-700 mt-1.5 font-medium">
                Due: {formatDateMedium(addMonths(quotationDate, payMonthsDuration))}
              </p>
            </div>
          </div>
        </SectionCard>

        {/* Stamp Duty & Registration */}
        <SectionCard title="Stamp Duty & Registration" icon={<Landmark className="w-4 h-4" />}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InputField
              label="Stamp Duty %"
              type="number"
              value={stampDutyPercent}
              onChange={setStampDutyPercent}
            />
            <ReadOnlyValue label="Stamp Duty Amount" value={calc.stampDutyAmount} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ReadOnlyValue
              label="Registration (1% if ≤ ₹30L else ₹30k)"
              value={calc.registrationAmount}
            />
            <InputField label="DSC (₹)" type="number" value={dsc} onChange={setDsc} />
          </div>
          <ReadOnlyValue label="Stamp + Reg + DSC Total" value={calc.stampRegDscTotal} />
        </SectionCard>

        {/* Administrative Charges */}
        <SectionCard title="Administrative Charges" icon={<Receipt className="w-4 h-4" />}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InputField
              label="Legal Fees (₹)"
              type="number"
              value={legalFees}
              onChange={setLegalFees}
            />
            <InputField
              label="Maintenance (₹)"
              type="number"
              value={maintenance}
              onChange={setMaintenance}
            />
          </div>
          <ReadOnlyValue label="Admin Total (Legal + Maintenance)" value={calc.adminTotal} />
        </SectionCard>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-4 rounded-2xl bg-[#1565C0] hover:bg-[#0D47A1] text-white font-bold text-base shadow-lg transition disabled:opacity-60 flex items-center justify-center gap-2"
        >
          <Save className="w-5 h-5" />
          <span>{saving ? 'Saving Quotation...' : 'Save Quotation'}</span>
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
    <h2 className="text-sm font-bold text-[#1565C0] flex items-center gap-2">
      {icon}
      <span>{title}</span>
    </h2>
    {children}
  </div>
);

const InputField: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
  required?: boolean;
}> = ({ label, value, onChange, type = 'text', required = false }) => (
  <div>
    <label className="block text-xs font-medium text-slate-500 mb-1">{label}</label>
    <input
      type={type}
      step={type === 'number' ? 'any' : undefined}
      required={required}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm outline-none focus:border-[#1565C0]"
    />
  </div>
);

const ReadOnlyValue: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
    <span className="text-xs font-semibold text-emerald-800">{label}</span>
    <span className="text-sm font-bold text-emerald-900">{formatINR(value)}</span>
  </div>
);
