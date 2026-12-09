import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Bookmark,
  CheckCircle2,
  Compass,
  Edit3,
  Search,
  SearchX,
  SquareDot,
  X,
} from 'lucide-react';
import { mapService } from '../services/mapService';
import type { PlotData } from '../types/models';
import { useAuth } from '../context/AuthContext';
import { EmptyState, Spinner } from '../components/ui';

function statusColor(s: string): string {
  switch (s) {
    case 'Available':
      return '#22C55E';
    case 'Booked':
      return '#F59E0B';
    case 'Sold':
      return '#EF4444';
    case 'Reserved':
      return '#8B5CF6';
    default:
      return '#64748B';
  }
}

export const StatusUpdatePage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useAuth();

  const [mode, setMode] = useState<'update' | 'summary'>('update');
  const [searchText, setSearchText] = useState('');
  const [searching, setSearching] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);

  const [foundPlot, setFoundPlot] = useState<PlotData | null>(null);
  const [foundMapId, setFoundMapId] = useState<string | null>(null);
  const [foundMapName, setFoundMapName] = useState<string>('');
  const [foundIndex, setFoundIndex] = useState<number>(-1);

  const [selectedStatus, setSelectedStatus] = useState('Available');
  const [ownerName, setOwnerName] = useState('');
  const [notes, setNotes] = useState('');

  // Summary state
  const [allPlots, setAllPlots] = useState<PlotData[]>([]);
  const [summaryLoaded, setSummaryLoaded] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [summaryFilter, setSummaryFilter] = useState('All');
  const [summarySearch, setSummarySearch] = useState('');

  const switchMode = async (next: 'update' | 'summary') => {
    setMode(next);
    if (next === 'summary' && !summaryLoaded) {
      setLoadingSummary(true);
      try {
        const list = await mapService.getAllPlotEntries();
        setAllPlots(list);
        setSummaryLoaded(true);
      } catch (err) {
        showToast(`Error loading: ${err instanceof Error ? err.message : err}`, 'error');
      } finally {
        setLoadingSummary(false);
      }
    }
  };

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!searchText.trim()) return;
    setSearching(true);
    setNotFound(false);
    setFoundPlot(null);
    try {
      const res = await mapService.findPlotAcrossMaps(searchText.trim());
      if (!res) {
        setNotFound(true);
      } else {
        setFoundPlot(res.plot);
        setFoundMapId(res.mapId);
        setFoundMapName(res.mapName);
        setFoundIndex(res.index);
        setOwnerName(res.plot.ownerName);
        setNotes(res.plot.notes);
        setSelectedStatus(
          res.plot.status === 'Available' || res.plot.status === 'Booked'
            ? res.plot.status
            : 'Available',
        );
      }
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    } finally {
      setSearching(false);
    }
  };

  const resetForm = () => {
    setSearchText('');
    setFoundPlot(null);
    setFoundMapId(null);
    setFoundIndex(-1);
    setOwnerName('');
    setNotes('');
    setNotFound(false);
  };

  const handleSave = async () => {
    if (!foundPlot || !foundMapId) return;
    setSaving(true);
    try {
      const updated: PlotData = {
        ...foundPlot,
        status: selectedStatus,
        ownerName: ownerName.trim(),
        notes: notes.trim(),
      };
      if (foundIndex >= 0) {
        await mapService.updateSinglePlot(
          foundMapId,
          foundMapName,
          foundPlot,
          updated,
          foundIndex,
        );
      }
      showToast(`Plot ${updated.plotNo} → ${selectedStatus}`, 'success');
      setSummaryLoaded(false);
      resetForm();
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const filteredSummary = useMemo(() => {
    const q = summarySearch.trim().toLowerCase();
    return allPlots.filter((p) => {
      const matchQ =
        !q ||
        p.plotNo.toLowerCase().includes(q) ||
        p.srNo.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q);
      const matchF = summaryFilter === 'All' || p.status === summaryFilter;
      return matchQ && matchF;
    });
  }, [allPlots, summarySearch, summaryFilter]);

  return (
    <div className="min-h-screen bg-[#F1F5F9]">
      {/* Header */}
      <header className="bg-white px-5 pt-4 pb-3 border-b border-slate-100">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
            >
              <ArrowLeft className="w-4.5 h-4.5" />
            </button>
            <div className="flex-1">
              <h1 className="text-xl font-extrabold text-slate-900">Status Update</h1>
              <p className="text-xs text-slate-400">Search &amp; update plot status</p>
            </div>
            {foundPlot && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 text-red-500 text-xs font-semibold"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>

          <div className="mt-3 p-1 rounded-2xl bg-[#F1F5F9] grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => void switchMode('update')}
              className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                mode === 'update' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400'
              }`}
            >
              <Edit3 className="w-4 h-4 text-[#3B82F6]" />
              <span>Update</span>
            </button>
            <button
              type="button"
              onClick={() => void switchMode('summary')}
              className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                mode === 'summary' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400'
              }`}
            >
              <BarChart3 className="w-4 h-4 text-[#3B82F6]" />
              <span>Summary</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto p-4">
        {mode === 'update' ? (
          <div className="space-y-4">
            <form
              onSubmit={handleSearch}
              className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100"
            >
              <label className="block text-xs font-bold text-slate-600 mb-2">
                Find Plot
              </label>
              <div className="flex gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder="Plot No or Sr No..."
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none focus:border-[#3B82F6]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching}
                  className="px-5 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-blue-600 text-white text-sm font-bold disabled:opacity-60"
                >
                  {searching ? '...' : 'Search'}
                </button>
              </div>
            </form>

            {notFound && (
              <div className="bg-white rounded-2xl p-8 text-center shadow-sm">
                <div className="w-14 h-14 rounded-full bg-red-50 text-red-400 flex items-center justify-center mx-auto mb-3">
                  <SearchX className="w-7 h-7" />
                </div>
                <p className="font-bold text-slate-800">No Plot Found</p>
                <p className="text-xs text-slate-400 mt-1">
                  Check the Plot No or Sr No and try again.
                </p>
              </div>
            )}

            {foundPlot && (
              <>
                <div
                  className="rounded-2xl p-4 bg-white border-2 shadow-sm"
                  style={{ borderColor: `${statusColor(foundPlot.status)}44` }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="p-2.5 rounded-xl"
                      style={{
                        backgroundColor: `${statusColor(foundPlot.status)}22`,
                        color: statusColor(foundPlot.status),
                      }}
                    >
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-base font-extrabold text-slate-900">
                        Plot {foundPlot.plotNo}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Sr No: {foundPlot.srNo} • {foundMapName}
                      </p>
                    </div>
                    <span
                      className="px-3 py-1 rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: statusColor(foundPlot.status) }}
                    >
                      {foundPlot.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 mt-4">
                    <div className="bg-slate-50 rounded-xl p-2.5 text-center">
                      <SquareDot className="w-4 h-4 text-slate-400 mx-auto mb-1" />
                      <p className="text-xs font-bold text-slate-800">
                        {foundPlot.areaSqFt.toFixed(0)} ft²
                      </p>
                      <p className="text-[10px] text-slate-400">Area</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-2.5 text-center">
                      <Compass className="w-4 h-4 text-slate-400 mx-auto mb-1" />
                      <p className="text-xs font-bold text-slate-800">
                        {foundPlot.facing || '—'}
                      </p>
                      <p className="text-[10px] text-slate-400">Facing</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-2.5 text-center">
                      <p className="text-xs font-bold text-slate-800 mt-5">
                        {foundPlot.area.toFixed(0)} m²
                      </p>
                      <p className="text-[10px] text-slate-400">Area m²</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
                  <p className="text-xs font-bold text-slate-600">Set Status</p>
                  <div className="grid grid-cols-2 gap-3">
                    {(['Available', 'Booked'] as const).map((s) => {
                      const active = selectedStatus === s;
                      const col = statusColor(s);
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setSelectedStatus(s)}
                          className="py-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition"
                          style={
                            active
                              ? { backgroundColor: `${col}18`, borderColor: col, color: col }
                              : { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0', color: '#64748B' }
                          }
                        >
                          {s === 'Available' ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <Bookmark className="w-4 h-4" />
                          )}
                          <span>{s}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
                  <p className="text-xs font-bold text-slate-600">Details</p>
                  <input
                    type="text"
                    placeholder="Associate Name"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none focus:border-[#3B82F6]"
                  />
                  <textarea
                    rows={3}
                    placeholder="Notes / Remarks"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none focus:border-[#3B82F6]"
                  />
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave()}
                  className="w-full py-3.5 rounded-2xl text-white font-bold text-sm shadow-lg transition disabled:opacity-60"
                  style={{ backgroundColor: statusColor(selectedStatus) }}
                >
                  {saving ? 'Saving...' : `Mark as ${selectedStatus}`}
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={summarySearch}
                  onChange={(e) => setSummarySearch(e.target.value)}
                  placeholder="Search by plot no, sr no, associate..."
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                />
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {['All', 'Available', 'Booked', 'Sold', 'Reserved'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSummaryFilter(s)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border shrink-0 ${
                      summaryFilter === s
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {loadingSummary ? (
              <div className="flex justify-center py-14">
                <Spinner />
              </div>
            ) : filteredSummary.length === 0 ? (
              <EmptyState icon={<SearchX className="w-8 h-8" />} title="No plots found" />
            ) : (
              <div className="space-y-2.5">
                {filteredSummary.map((p, i) => {
                  const col = statusColor(p.status);
                  return (
                    <div
                      key={`${p.srNo}-${p.plotNo}-${i}`}
                      className="bg-white rounded-2xl p-4 shadow-sm flex items-center justify-between border border-slate-100"
                    >
                      <div>
                        <p className="font-bold text-sm text-slate-900">
                          Plot {p.plotNo}{' '}
                          <span className="text-xs font-normal text-slate-400">
                            (Sr {p.srNo})
                          </span>
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {p.areaSqFt.toFixed(0)} ft² • {p.facing || '—'}
                          {p.ownerName ? ` • ${p.ownerName}` : ''}
                        </p>
                      </div>
                      <span
                        className="px-3 py-1 rounded-full text-xs font-bold"
                        style={{ backgroundColor: `${col}18`, color: col }}
                      >
                        {p.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
