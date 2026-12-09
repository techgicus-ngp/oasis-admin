import React, { useState } from 'react';
import { CalendarPlus, ExternalLink, Save, Trash2, X } from 'lucide-react';
import {
  type BookingModel,
  type PlotData,
  RL_STATUS_OPTIONS,
  normalizeRlStatus,
} from '../types/models';
import { useAuth } from '../context/AuthContext';
import { formatDateShort, formatINR } from '../utils/formatters';
import { ConfirmModal } from './ui';

const STATUS_OPTIONS = ['Available', 'Booked', 'Sold', 'Reserved'];
const FACING_OPTIONS = [
  'North',
  'South',
  'East',
  'West',
  'North-East',
  'North-West',
  'South-East',
  'South-West',
];

export const PlotEditModal: React.FC<{
  plot: PlotData;
  existingBooking?: BookingModel | null;
  onClose: () => void;
  onUpdate: (updated: PlotData) => Promise<void>;
  onDelete?: () => void;
  onBook?: (draftPlot: PlotData) => void;
  onViewBooking?: (booking: BookingModel) => void;
  onDeleteBooking?: (booking: BookingModel) => Promise<void>;
}> = ({
  plot,
  existingBooking,
  onClose,
  onUpdate,
  onDelete,
  onBook,
  onViewBooking,
  onDeleteBooking,
}) => {
  const { showToast } = useAuth();
  const [srNo, setSrNo] = useState(plot.srNo);
  const [plotNo, setPlotNo] = useState(plot.plotNo);
  const [title, setTitle] = useState(plot.title);
  const [status, setStatus] = useState(
    STATUS_OPTIONS.includes(plot.status) ? plot.status : 'Available',
  );
  const [facing, setFacing] = useState(
    FACING_OPTIONS.includes(plot.facing) ? plot.facing : 'North',
  );
  const [rlStatus, setRlStatus] = useState(normalizeRlStatus(plot.rlStatus));
  const [area, setArea] = useState(plot.area.toFixed(2));
  const [areaSqFt, setAreaSqFt] = useState(plot.areaSqFt.toFixed(2));
  const [dimensions, setDimensions] = useState(plot.dimensions);
  const [ownerName, setOwnerName] = useState(plot.ownerName);
  const [contactPhone, setContactPhone] = useState(plot.contactPhone);
  const [contactEmail, setContactEmail] = useState(plot.contactEmail);
  const [notes, setNotes] = useState(plot.notes);
  const [saving, setSaving] = useState(false);
  const [deletingBooking, setDeletingBooking] = useState(false);
  const [confirmDeleteBookingOpen, setConfirmDeleteBookingOpen] = useState(false);

  const buildDraftPlot = (): PlotData => ({
    ...plot,
    srNo: srNo.trim(),
    plotNo: plotNo.trim(),
    title: title.trim(),
    status,
    facing,
    rlStatus,
    area: parseFloat(area) || plot.area,
    areaSqFt: parseFloat(areaSqFt) || plot.areaSqFt,
    dimensions: dimensions.trim(),
    ownerName: ownerName.trim(),
    contactPhone: contactPhone.trim(),
    contactEmail: contactEmail.trim(),
    notes: notes.trim(),
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdate(buildDraftPlot());
      onClose();
    } catch (err) {
      showToast(`Error saving: ${err instanceof Error ? err.message : err}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-slate-900 capitalize">
              Edit {plot.type || 'Plot'}
            </h3>
            <p className="text-xs text-slate-500">
              {plot.type === 'plot' ? `Plot: ${plot.plotNo}` : plot.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="overflow-y-auto p-6 space-y-5">
          {existingBooking && (
            <div className="rounded-2xl bg-[#6A1B9A]/5 border border-[#6A1B9A]/25 p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block px-2 py-0.5 rounded-full bg-[#6A1B9A]/15 text-[#6A1B9A] text-[10px] font-bold uppercase tracking-wider">
                    Existing Booking ({existingBooking.status})
                  </span>
                  <p className="text-sm font-bold text-slate-900 mt-1">
                    {existingBooking.customerName}
                    {existingBooking.mobileNumber ? ` • ${existingBooking.mobileNumber}` : ''}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Total: <strong>{formatINR(existingBooking.finalTotalAmount)}</strong> • Paid:{' '}
                    <strong>{formatINR(existingBooking.totalPaid)}</strong> •{' '}
                    {formatDateShort(existingBooking.bookingDate)}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {onViewBooking && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onViewBooking(existingBooking);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6A1B9A] hover:bg-purple-900 text-white text-xs font-bold transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View Booking</span>
                  </button>
                )}
                {onDeleteBooking && (
                  <button
                    type="button"
                    disabled={deletingBooking}
                    onClick={() => setConfirmDeleteBookingOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition disabled:opacity-60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{deletingBooking ? 'Deleting...' : 'Delete Booking'}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <div>
            <h4 className="text-sm font-bold text-[#1565C0] mb-3">Basic Information</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Sr. No</label>
                <input
                  type="text"
                  value={srNo}
                  onChange={(e) => setSrNo(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#1565C0]"
                />
              </div>
              {plot.type === 'plot' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Plot No</label>
                  <input
                    type="text"
                    value={plotNo}
                    onChange={(e) => setPlotNo(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#1565C0]"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#1565C0]"
                  />
                </div>
              )}
            </div>
          </div>

          {plot.type === 'plot' && (
            <div>
              <h4 className="text-sm font-bold text-[#1565C0] mb-3">Status &amp; Facing</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#1565C0] bg-white"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Facing</label>
                  <select
                    value={facing}
                    onChange={(e) => setFacing(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#1565C0] bg-white"
                  >
                    {FACING_OPTIONS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">RL Status</label>
                  <select
                    value={rlStatus}
                    onChange={(e) => setRlStatus(normalizeRlStatus(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#1565C0] bg-white"
                  >
                    {RL_STATUS_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          <div>
            <h4 className="text-sm font-bold text-[#1565C0] mb-3">Measurements</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Area (m²)</label>
                <input
                  type="number"
                  step="any"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#1565C0]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Area (ft²)</label>
                <input
                  type="number"
                  step="any"
                  value={areaSqFt}
                  onChange={(e) => setAreaSqFt(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#1565C0]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Dimensions</label>
                <input
                  type="text"
                  placeholder="e.g., 30m x 40m"
                  value={dimensions}
                  onChange={(e) => setDimensions(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#1565C0]"
                />
              </div>
            </div>
          </div>

          {plot.type === 'plot' && (
            <div>
              <h4 className="text-sm font-bold text-[#1565C0] mb-3">Owner Information</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    Owner Name
                  </label>
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#1565C0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#1565C0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Email</label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#1565C0]"
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <h4 className="text-sm font-bold text-[#1565C0] mb-2">Notes</h4>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#1565C0]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {onBook && plot.type === 'plot' && !existingBooking && (
              <button
                type="button"
                onClick={() => {
                  const draft = buildDraftPlot();
                  onClose();
                  onBook(draft);
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#6A1B9A] hover:bg-purple-900 text-white font-semibold text-sm transition"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>Book Plot</span>
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
            {onDelete && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete();
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-sm transition"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            )}
          </div>
        </form>
      </div>

      <ConfirmModal
        open={confirmDeleteBookingOpen}
        title="Delete Booking"
        message={`Delete booking for ${existingBooking?.customerName ?? 'this customer'} (Plot ${plot.plotNo})? All its payment records will be removed and the plot will be reset to Available.`}
        confirmLabel="Delete Booking"
        confirmColor="red"
        onCancel={() => setConfirmDeleteBookingOpen(false)}
        onConfirm={async () => {
          if (!existingBooking || !onDeleteBooking) return;
          setConfirmDeleteBookingOpen(false);
          setDeletingBooking(true);
          try {
            await onDeleteBooking(existingBooking);
            onClose();
          } finally {
            setDeletingBooking(false);
          }
        }}
      />
    </div>
  );
};
