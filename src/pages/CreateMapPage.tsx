import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Layers, Plus, Save, Search, X } from 'lucide-react';
import { mapService } from '../services/mapService';
import type { PlotData } from '../types/models';
import { useAuth } from '../context/AuthContext';
import { ConfirmModal, EmptyState } from '../components/ui';
import { PlotEditModal } from '../components/PlotEditModal';

function statusColor(s: string): string {
  switch (s) {
    case 'Available':
      return '#10B981';
    case 'Booked':
      return '#F59E0B';
    case 'Sold':
      return '#EF4444';
    default:
      return '#3B7BF6';
  }
}

export const CreateMapPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useAuth();

  const [layoutName, setLayoutName] = useState('');
  const [step1Done, setStep1Done] = useState(false);
  const [plots, setPlots] = useState<PlotData[]>([]);
  const [nextNum, setNextNum] = useState(1);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [saving, setSaving] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [editingPlot, setEditingPlot] = useState<PlotData | null>(null);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);

  // Add plot form state
  const [newPlotNo, setNewPlotNo] = useState('1');
  const [newSrNo, setNewSrNo] = useState('1');
  const [newArea, setNewArea] = useState('100');
  const [newDimensions, setNewDimensions] = useState('');
  const [newStatus, setNewStatus] = useState('Available');
  const [newFacing, setNewFacing] = useState('North');
  const [newOwner, setNewOwner] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = plots.filter((p) => {
      const mSearch = !q || p.plotNo.toLowerCase().includes(q);
      const mFilter = filter === 'All' || p.status === filter;
      return mSearch && mFilter;
    });
    list.sort((a, b) => {
      const an = parseInt(a.plotNo.trim(), 10) || 999999;
      const bn = parseInt(b.plotNo.trim(), 10) || 999999;
      return an !== bn ? an - bn : a.plotNo.localeCompare(b.plotNo);
    });
    return list;
  }, [plots, search, filter]);

  const handleConfirmName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!layoutName.trim()) {
      showToast('Enter a layout name', 'error');
      return;
    }
    setStep1Done(true);
  };

  const openAddPlot = () => {
    setNewPlotNo(String(nextNum));
    setNewSrNo(String(nextNum));
    setNewArea('100');
    setNewDimensions('');
    setNewStatus('Available');
    setNewFacing('North');
    setNewOwner('');
    setNewPhone('');
    setNewNotes('');
    setAddOpen(true);
  };

  const handleAddPlot = (e: React.FormEvent) => {
    e.preventDefault();
    const areaSqM = parseFloat(newArea) || 0;
    const plot: PlotData = {
      srNo: newSrNo.trim() || String(nextNum),
      plotNo: newPlotNo.trim() || String(nextNum),
      plotId: nextNum,
      title: '',
      corners: [],
      center: { lat: 0, lng: 0 },
      status: newStatus,
      facing: newFacing,
      rlStatus: 'Pending',
      area: areaSqM,
      areaSqFt: areaSqM * 10.7639,
      dimensions: newDimensions.trim(),
      ownerName: newOwner.trim(),
      contactPhone: newPhone.trim(),
      contactEmail: '',
      notes: newNotes.trim(),
      type: 'plot',
      createdDate: new Date(),
    };
    setPlots((prev) => [...prev, plot]);
    setNextNum((n) => n + 1);
    setAddOpen(false);
  };

  const handleSaveLayout = async () => {
    setConfirmSaveOpen(false);
    setSaving(true);
    try {
      const newId = await mapService.createLayout(layoutName.trim(), plots);
      showToast(`Layout "${layoutName.trim()}" saved! ID: ${newId}`, 'success');
      navigate('/dashboard', { state: { mapId: newId, mapName: layoutName.trim() } });
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const available = plots.filter((p) => p.status === 'Available').length;
  const booked = plots.filter((p) => p.status === 'Booked').length;
  const sold = plots.filter((p) => p.status === 'Sold').length;

  return (
    <div className="min-h-screen bg-[#F4F6FB] pb-24">
      <header className="bg-[#1A237E] text-white px-5 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-1.5 rounded-lg hover:bg-white/10"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-semibold">
            {step1Done ? layoutName.trim() : 'Create Layout'}
          </h1>
        </div>
        {step1Done && (
          <div className="flex items-center gap-2">
            {plots.length > 0 && (
              <span className="px-3 py-1 rounded-full bg-white/20 text-xs font-medium">
                {plots.length} plots
              </span>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                if (plots.length === 0) {
                  showToast('Add at least one plot', 'error');
                  return;
                }
                setConfirmSaveOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#1A237E] text-xs font-bold hover:bg-slate-100 disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Layout'}</span>
            </button>
          </div>
        )}
      </header>

      {!step1Done ? (
        <div className="max-w-md mx-auto p-8 mt-10 bg-white rounded-3xl shadow-sm border border-slate-100 text-center">
          <div className="w-20 h-20 rounded-full bg-[#1A237E]/10 mx-auto flex items-center justify-center text-[#1A237E] mb-6">
            <Layers className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-bold text-[#1A237E]">Create New Layout</h2>
          <p className="text-sm text-slate-500 mt-1.5">
            Enter a name for this layout before adding plots.
          </p>

          <form onSubmit={handleConfirmName} className="mt-7 space-y-4 text-left">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Layout Name
              </label>
              <input
                type="text"
                autoFocus
                required
                placeholder="e.g. Green Valley Phase 1"
                value={layoutName}
                onChange={(e) => setLayoutName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#1A237E] outline-none text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#1A237E] hover:bg-[#283593] text-white font-semibold text-sm"
            >
              <span>Next — Add Plots</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <div className="max-w-6xl mx-auto">
          {/* Stats */}
          <div className="bg-white px-4 py-3 border-b border-slate-200 grid grid-cols-4 gap-2">
            <ChipStat label="Total" count={plots.length} color="#3B7BF6" />
            <ChipStat label="Available" count={available} color="#10B981" />
            <ChipStat label="Booked" count={booked} color="#F59E0B" />
            <ChipStat label="Sold" count={sold} color="#EF4444" />
          </div>

          {/* Search & filter */}
          <div className="bg-white px-4 py-3 border-b border-slate-200 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search plot number..."
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#F4F6FB] text-sm outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {['All', 'Available', 'Booked', 'Sold', 'Reserved'].map((s) => {
                const active = filter === s;
                const col = s === 'All' ? '#3B7BF6' : statusColor(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setFilter(s)}
                    className="px-3.5 py-1 rounded-full text-xs font-semibold border shrink-0"
                    style={
                      active
                        ? { backgroundColor: `${col}1F`, borderColor: col, color: col }
                        : { backgroundColor: '#F4F6FB', borderColor: '#E2E8F0', color: '#64748B' }
                    }
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grid */}
          <div className="p-4">
            {visible.length === 0 ? (
              <EmptyState
                icon={<Layers className="w-8 h-8" />}
                title="No plots yet"
                subtitle='Tap "Add Plot" to start'
              />
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2.5">
                {visible.map((p) => {
                  const col = statusColor(p.status);
                  return (
                    <button
                      key={p.srNo}
                      type="button"
                      onClick={() => setEditingPlot(p)}
                      className="rounded-xl border overflow-hidden text-center hover:shadow-md transition"
                      style={{ backgroundColor: `${col}10`, borderColor: `${col}48` }}
                    >
                      <div className="h-1 w-full" style={{ backgroundColor: col }} />
                      <div className="p-2.5">
                        <p className="text-sm font-extrabold" style={{ color: col }}>
                          {p.plotNo}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-1">{p.area.toFixed(0)} m²</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={openAddPlot}
            className="fixed bottom-20 lg:bottom-6 right-6 inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-[#1A237E] hover:bg-[#283593] text-white font-semibold text-sm shadow-lg"
          >
            <Plus className="w-5 h-5" />
            <span>Add Plot</span>
          </button>
        </div>
      )}

      {/* Add Plot Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={handleAddPlot}
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Add Plot</h3>
              <button type="button" onClick={() => setAddOpen(false)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Plot No</label>
                <input
                  type="text"
                  required
                  value={newPlotNo}
                  onChange={(e) => setNewPlotNo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Sr No</label>
                <input
                  type="text"
                  required
                  value={newSrNo}
                  onChange={(e) => setNewSrNo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Area (m²)</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={newArea}
                  onChange={(e) => setNewArea(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Dimensions</label>
                <input
                  type="text"
                  placeholder="30 x 40"
                  value={newDimensions}
                  onChange={(e) => setNewDimensions(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Status</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {['Available', 'Booked', 'Sold', 'Reserved'].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Facing</label>
                <select
                  value={newFacing}
                  onChange={(e) => setNewFacing(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {['North', 'South', 'East', 'West', 'North-East', 'North-West', 'South-East', 'South-West'].map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Owner Name</label>
                <input
                  type="text"
                  value={newOwner}
                  onChange={(e) => setNewOwner(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Phone</label>
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Notes</label>
              <textarea
                rows={2}
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#1A237E] text-white font-semibold text-sm"
            >
              Add Plot
            </button>
          </form>
        </div>
      )}

      {editingPlot && (
        <PlotEditModal
          plot={editingPlot}
          onClose={() => setEditingPlot(null)}
          onUpdate={async (updated) => {
            setPlots((prev) => prev.map((p) => (p.srNo === updated.srNo ? updated : p)));
          }}
          onDelete={() => {
            setPlots((prev) => prev.filter((p) => p.srNo !== editingPlot.srNo));
            showToast('Plot deleted', 'success');
          }}
        />
      )}

      <ConfirmModal
        open={confirmSaveOpen}
        title="Save Layout"
        message={`Save "${layoutName.trim()}" with ${plots.length} plot${plots.length === 1 ? '' : 's'}?`}
        confirmLabel="Save"
        onCancel={() => setConfirmSaveOpen(false)}
        onConfirm={() => void handleSaveLayout()}
      />
    </div>
  );
};

const ChipStat: React.FC<{ label: string; count: number; color: string }> = ({
  label,
  count,
  color,
}) => (
  <div
    className="py-2 rounded-xl border text-center"
    style={{ backgroundColor: `${color}12`, borderColor: `${color}33` }}
  >
    <p className="text-base font-bold" style={{ color }}>
      {count}
    </p>
    <p className="text-[10px] text-slate-500">{label}</p>
  </div>
);
