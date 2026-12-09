import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  CheckSquare,
  Edit3,
  Layers,
  Power,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Square,
  X,
} from 'lucide-react';
import { bookingService } from '../services/bookingService';
import { mapService } from '../services/mapService';
import type { BookingModel, MapLayoutDoc, PlotData } from '../types/models';
import { useAuth } from '../context/AuthContext';
import { ConfirmModal, EmptyState, Spinner } from '../components/ui';
import { PlotEditModal } from '../components/PlotEditModal';

function statusColor(s: string): string {
  switch (s) {
    case 'Available':
      return '#10B981';
    case 'Booked':
      return '#F59E0B';
    case 'Reserved':
      return '#06B6D4';
    case 'Sold':
      return '#EF4444';
    default:
      return '#3B7BF6';
  }
}

function isHiddenType(p: PlotData): boolean {
  const t = (p.type ?? '').toLowerCase().trim();
  if (
    t === 'road' ||
    t === 'open space' ||
    t === 'openspace' ||
    t.startsWith('road') ||
    t.startsWith('open')
  ) {
    return true;
  }
  const n = p.plotNo.toLowerCase().trim();
  return (
    n.startsWith('road') ||
    n.startsWith('open') ||
    n.includes('open space') ||
    n.includes('openspace') ||
    n === 'road'
  );
}

function numericPlotNo(plotNo: string): number {
  const n = parseInt(plotNo.trim(), 10);
  return Number.isNaN(n) ? 999999 : n;
}

export const LayoutDashboardPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useAuth();
  const navState = (location.state as { mapId?: string; mapName?: string } | null) ?? null;

  const [selectedMapId, setSelectedMapId] = useState<string | null>(navState?.mapId ?? null);
  const [selectedMapName, setSelectedMapName] = useState<string>(
    navState?.mapName ?? 'Select a Map',
  );
  const [plots, setPlots] = useState<PlotData[]>([]);
  const [mapBookings, setMapBookings] = useState<BookingModel[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMapEnabled, setIsMapEnabled] = useState(true);
  const [isTogglingMap, setIsTogglingMap] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [sortBy, setSortBy] = useState<'plotNo' | 'area' | 'status'>('plotNo');

  const [selectMode, setSelectMode] = useState(false);
  const [selectedSrNos, setSelectedSrNos] = useState<Set<string>>(new Set());
  const [isBulkSaving, setIsBulkSaving] = useState(false);

  // Modals
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [allMaps, setAllMaps] = useState<MapLayoutDoc[]>([]);
  const [loadingMaps, setLoadingMaps] = useState(false);
  const [editingPlot, setEditingPlot] = useState<PlotData | null>(null);
  const [deletePlotTarget, setDeletePlotTarget] = useState<PlotData | null>(null);
  const [disableMapConfirm, setDisableMapConfirm] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameText, setRenameText] = useState('');
  const [bulkAreaOpen, setBulkAreaOpen] = useState(false);
  const [bulkAreaText, setBulkAreaText] = useState('');

  const loadMap = useCallback(
    async (mapId: string, mapName?: string) => {
      setIsLoading(true);
      setSelectedMapId(mapId);
      if (mapName) setSelectedMapName(mapName);
      setSelectMode(false);
      setSelectedSrNos(new Set());
      try {
        const doc = await mapService.getMapById(mapId);
        if (doc) {
          setSelectedMapName(doc.name);
          setPlots(doc.plots);
          setIsMapEnabled(doc.isEnabled);
        }
      } catch (err) {
        showToast(`Error loading map: ${err instanceof Error ? err.message : err}`, 'error');
      } finally {
        setIsLoading(false);
      }
    },
    [showToast],
  );

  useEffect(() => {
    if (navState?.mapId) {
      void loadMap(navState.mapId, navState.mapName);
    } else {
      (async () => {
        setIsLoading(true);
        try {
          const def = await mapService.getDefaultMap();
          if (def) {
            setSelectedMapId(def.id);
            setSelectedMapName(def.name);
            setPlots(def.plots);
            setIsMapEnabled(def.isEnabled);
          }
        } catch (err) {
          showToast(`Error loading map: ${err instanceof Error ? err.message : err}`, 'error');
        } finally {
          setIsLoading(false);
        }
      })();
    }
  }, [navState?.mapId, navState?.mapName, loadMap, showToast]);

  useEffect(() => {
    if (!selectedMapId) {
      setMapBookings([]);
      return;
    }
    const unsubMap = mapService.subscribeMapById(selectedMapId, (doc) => {
      if (doc) {
        setSelectedMapName(doc.name);
        setPlots(doc.plots);
        setIsMapEnabled(doc.isEnabled);
      }
    });
    const unsubBookings = bookingService.subscribeBookingsForSites(
      [selectedMapId],
      setMapBookings,
    );
    return () => {
      unsubMap();
      unsubBookings();
    };
  }, [selectedMapId]);

  const editingPlotBooking = useMemo(() => {
    if (!editingPlot) return null;
    const targetNo = editingPlot.plotNo.trim().toLowerCase();
    if (!targetNo) return null;
    return (
      mapBookings.find(
        (b) =>
          b.status !== 'cancelled' &&
          b.plotNumber.trim().toLowerCase() === targetNo,
      ) ?? null
    );
  }, [editingPlot, mapBookings]);

  const handleDeletePlotBooking = async (booking: BookingModel) => {
    if (!booking.id) return;
    await bookingService.deleteBooking(booking.id);
    if (selectedMapId) {
      await loadMap(selectedMapId, selectedMapName);
    }
    showToast('Booking deleted and plot reset to Available', 'success');
  };

  const openMapPicker = async () => {
    setMapPickerOpen(true);
    setLoadingMaps(true);
    try {
      const list = await mapService.getAllMaps();
      setAllMaps(list);
    } catch (err) {
      showToast(`Error loading maps: ${err instanceof Error ? err.message : err}`, 'error');
    } finally {
      setLoadingMaps(false);
    }
  };

  const toggleMapEnabled = async () => {
    if (!selectedMapId || isTogglingMap) return;
    const newState = !isMapEnabled;
    setIsTogglingMap(true);
    try {
      await mapService.toggleMapEnabled(selectedMapId, newState);
      setIsMapEnabled(newState);
      if (!newState) {
        setSelectMode(false);
        setSelectedSrNos(new Set());
      }
      showToast(
        newState ? `Map "${selectedMapName}" enabled` : `Map "${selectedMapName}" disabled`,
        'success',
      );
    } catch (err) {
      showToast(`Error updating map status: ${err instanceof Error ? err.message : err}`, 'error');
    } finally {
      setIsTogglingMap(false);
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMapId || !renameText.trim()) return;
    const nextName = renameText.trim();
    setRenameOpen(false);
    try {
      await mapService.renameMap(selectedMapId, nextName);
      setSelectedMapName(nextName);
      showToast(`Map renamed to "${nextName}"`, 'success');
    } catch (err) {
      showToast(`Error renaming map: ${err instanceof Error ? err.message : err}`, 'error');
    }
  };

  const handleUpdatePlot = async (updated: PlotData) => {
    if (!selectedMapId) return;
    const idx = plots.findIndex((p) => p.srNo === updated.srNo);
    if (idx === -1) return;
    const old = plots[idx];
    const nextPlots = [...plots];
    nextPlots[idx] = updated;
    setPlots(nextPlots);
    await mapService.updateSinglePlot(selectedMapId, selectedMapName, old, updated, idx);
    showToast('Plot updated successfully', 'success');
  };

  const handleDeletePlot = async () => {
    if (!selectedMapId || !deletePlotTarget) return;
    const target = deletePlotTarget;
    setDeletePlotTarget(null);
    try {
      setPlots((prev) => prev.filter((p) => p.srNo !== target.srNo));
      await mapService.deleteSinglePlot(selectedMapId, target);
      showToast(`Plot ${target.plotNo} deleted`, 'success');
    } catch (err) {
      showToast(`Error deleting plot: ${err instanceof Error ? err.message : err}`, 'error');
    }
  };

  const visiblePlots = useMemo(() => plots.filter((p) => !isHiddenType(p)), [plots]);

  const filteredPlots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = visiblePlots.filter((p) => {
      const matchSearch = !q || p.plotNo.toLowerCase().includes(q);
      const matchStatus = filterStatus === 'All' || p.status === filterStatus;
      return matchSearch && matchStatus;
    });
    list.sort((a, b) => {
      if (sortBy === 'area') return b.area - a.area;
      if (sortBy === 'status') return a.status.localeCompare(b.status);
      const an = numericPlotNo(a.plotNo);
      const bn = numericPlotNo(b.plotNo);
      return an !== bn ? an - bn : a.plotNo.localeCompare(b.plotNo);
    });
    return list;
  }, [visiblePlots, searchQuery, filterStatus, sortBy]);

  const stats = useMemo(() => {
    let available = 0;
    let booked = 0;
    let sold = 0;
    let reserved = 0;
    for (const p of visiblePlots) {
      if (p.status === 'Available') available++;
      else if (p.status === 'Booked') booked++;
      else if (p.status === 'Sold') sold++;
      else if (p.status === 'Reserved') reserved++;
    }
    return { total: visiblePlots.length, available, booked, sold, reserved };
  }, [visiblePlots]);

  const toggleSelectMode = () => {
    if (!isMapEnabled) {
      showToast('Enable the map first to edit plots', 'error');
      return;
    }
    setSelectMode((v) => !v);
    setSelectedSrNos(new Set());
  };

  const runBulkStatus = async (status: string) => {
    if (!selectedMapId || selectedSrNos.size === 0 || isBulkSaving) return;
    setIsBulkSaving(true);
    try {
      const changed = new Set<number>();
      const nos: string[] = [];
      const newPlots = plots.map((p, i) => {
        if (selectedSrNos.has(p.srNo)) {
          changed.add(i);
          nos.push(p.plotNo);
          return { ...p, status };
        }
        return p;
      });
      await mapService.bulkUpdatePlots({
        mapId: selectedMapId,
        mapName: selectedMapName,
        newPlots,
        changedIndices: changed,
        notification: ['Booked', 'Sold', 'Reserved'].includes(status)
          ? {
              title: `Plots ${status}`,
              body: `${nos.length} plot${nos.length === 1 ? '' : 's'} marked ${status} in ${selectedMapName}`,
              plotNos: nos,
            }
          : undefined,
      });
      setPlots(newPlots);
      setSelectedSrNos(new Set());
      showToast(`${changed.size} plot${changed.size === 1 ? '' : 's'} marked ${status}`, 'success');
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    } finally {
      setIsBulkSaving(false);
    }
  };

  const runBulkRlStatus = async (rlStatus: 'Pending' | 'Approved') => {
    if (!selectedMapId || selectedSrNos.size === 0 || isBulkSaving) return;
    setIsBulkSaving(true);
    try {
      const changed = new Set<number>();
      const nos: string[] = [];
      const newPlots = plots.map((p, i) => {
        if (selectedSrNos.has(p.srNo)) {
          changed.add(i);
          nos.push(p.plotNo);
          return { ...p, rlStatus };
        }
        return p;
      });
      await mapService.bulkUpdatePlots({
        mapId: selectedMapId,
        mapName: selectedMapName,
        newPlots,
        changedIndices: changed,
        notification: {
          title: 'RL status updated',
          body: `RL status set to ${rlStatus} for ${nos.length} plot${nos.length === 1 ? '' : 's'} in ${selectedMapName}`,
          plotNos: nos,
        },
      });
      setPlots(newPlots);
      setSelectedSrNos(new Set());
      showToast(`RL status set to ${rlStatus} on ${changed.size} plots`, 'success');
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    } finally {
      setIsBulkSaving(false);
    }
  };

  const runBulkArea = async (e: React.FormEvent) => {
    e.preventDefault();
    const areaVal = parseFloat(bulkAreaText);
    if (!selectedMapId || selectedSrNos.size === 0 || Number.isNaN(areaVal) || areaVal <= 0) return;
    setBulkAreaOpen(false);
    setIsBulkSaving(true);
    try {
      const changed = new Set<number>();
      const newPlots = plots.map((p, i) => {
        if (selectedSrNos.has(p.srNo)) {
          changed.add(i);
          return { ...p, area: areaVal, areaSqFt: areaVal * 10.7639 };
        }
        return p;
      });
      await mapService.bulkUpdatePlots({
        mapId: selectedMapId,
        mapName: selectedMapName,
        newPlots,
        changedIndices: changed,
      });
      setPlots(newPlots);
      setSelectedSrNos(new Set());
      showToast(`Area set to ${areaVal} m² on ${changed.size} plots`, 'success');
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    } finally {
      setIsBulkSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6FB] flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex flex-wrap items-center gap-3 sticky top-0 z-20">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
        >
          <ArrowLeft className="w-4.5 h-4.5" />
        </button>

        <button
          type="button"
          onClick={() => void openMapPicker()}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#3B7BF6]/10 text-[#3B7BF6] font-bold text-sm hover:bg-[#3B7BF6]/15 transition"
        >
          <Layers className="w-4 h-4" />
          <span className="truncate max-w-[180px] sm:max-w-xs">{selectedMapName}</span>
          <span className="text-xs opacity-70">▼</span>
        </button>

        <div className="ml-auto flex items-center gap-2">
          {selectedMapId && (
            <>
              <button
                type="button"
                onClick={() => {
                  setRenameText(selectedMapName);
                  setRenameOpen(true);
                }}
                title="Rename Map"
                className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={isTogglingMap}
                onClick={() => {
                  if (!isMapEnabled) void toggleMapEnabled();
                  else setDisableMapConfirm(true);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                  isMapEnabled
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-300'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                <span>{isMapEnabled ? 'Enabled' : 'Disabled'}</span>
              </button>
              <button
                type="button"
                onClick={() => void loadMap(selectedMapId, selectedMapName)}
                title="Refresh"
                className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </header>

      {!isMapEnabled && selectedMapId && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-center justify-between text-xs text-amber-800">
          <span>
            Map <strong>{selectedMapName}</strong> is disabled. Plot edits are locked.
          </span>
          <button
            type="button"
            onClick={() => void toggleMapEnabled()}
            className="px-3 py-1 rounded-lg bg-amber-600 text-white font-semibold hover:bg-amber-700"
          >
            Enable
          </button>
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Sidebar Filters & Stats */}
        <aside className="lg:w-72 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-4 lg:p-5 space-y-6 shrink-0">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#3B7BF6]" />
              <span>Filters</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Available', 'Booked', 'Sold', 'Reserved'].map((s) => {
                const active = filterStatus === s;
                const col = s === 'All' ? '#3B7BF6' : statusColor(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setFilterStatus(s)}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold border transition"
                    style={
                      active
                        ? { backgroundColor: `${col}1F`, borderColor: col, color: col }
                        : { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0', color: '#64748B' }
                    }
                  >
                    {s}
                  </button>
                );
              })}
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Sort By</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'plotNo' | 'area' | 'status')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white outline-none focus:border-[#3B7BF6]"
              >
                <option value="plotNo">Plot No (Numeric)</option>
                <option value="area">Area (Largest First)</option>
                <option value="status">Status</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              <BarChart3 className="w-3.5 h-3.5 text-[#3B7BF6]" />
              <span>Overview</span>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
              <OverviewStatRow label="Total Plots" value={stats.total} color="#3B7BF6" />
              <OverviewStatRow label="Available" value={stats.available} color="#10B981" />
              <OverviewStatRow label="Booked" value={stats.booked} color="#F59E0B" />
              <OverviewStatRow label="Sold" value={stats.sold} color="#EF4444" />
              <OverviewStatRow label="Reserved" value={stats.reserved} color="#06B6D4" />
            </div>
          </div>
        </aside>

        {/* Main Grid Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Search + Select Bar */}
          <div className="bg-white border-b border-slate-200 px-4 py-3 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                disabled={!isMapEnabled}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search plot number..."
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#F4F6FB] text-sm outline-none focus:ring-2 focus:ring-[#3B7BF6]/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={toggleSelectMode}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                selectMode
                  ? 'bg-[#3B7BF6] text-white border-[#3B7BF6]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {selectMode ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
              <span>{selectMode ? 'Cancel Select' : 'Bulk Edit'}</span>
            </button>

            <span className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
              {filteredPlots.length} plot{filteredPlots.length === 1 ? '' : 's'}
            </span>
          </div>

          {/* Grid */}
          <div className="flex-1 p-4 overflow-y-auto">
            {isLoading ? (
              <div className="flex justify-center py-20">
                <Spinner />
              </div>
            ) : filteredPlots.length === 0 ? (
              <EmptyState
                icon={<Layers className="w-8 h-8" />}
                title="No plots found"
                subtitle={
                  searchQuery || filterStatus !== 'All'
                    ? 'Try clearing your search or filter.'
                    : 'Select another layout or create one.'
                }
                action={
                  (searchQuery || filterStatus !== 'All') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setFilterStatus('All');
                      }}
                      className="px-4 py-2 rounded-xl bg-[#3B7BF6] text-white text-xs font-semibold"
                    >
                      Clear Filters
                    </button>
                  )
                }
              />
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-8 xl:grid-cols-10 gap-2.5">
                {filteredPlots.map((p) => {
                  const col = statusColor(p.status);
                  const isSel = selectedSrNos.has(p.srNo);
                  const isSold = p.status === 'Sold';
                  return (
                    <button
                      key={`${p.srNo}-${p.plotNo}`}
                      type="button"
                      onClick={() => {
                        if (selectMode) {
                          setSelectedSrNos((prev) => {
                            const next = new Set(prev);
                            if (next.has(p.srNo)) next.delete(p.srNo);
                            else next.add(p.srNo);
                            return next;
                          });
                        } else {
                          if (!isMapEnabled) {
                            showToast('Enable the map first to edit plots', 'error');
                            return;
                          }
                          setEditingPlot(p);
                        }
                      }}
                      className="relative flex flex-col rounded-xl border text-center transition hover:shadow-md overflow-hidden bg-white"
                      style={{
                        backgroundColor: isSel ? `${col}22` : `${col}0F`,
                        borderColor: isSel ? col : `${col}48`,
                        borderWidth: isSel ? 2 : 1,
                      }}
                    >
                      <div className="h-1 w-full" style={{ backgroundColor: col }} />
                      <div className="p-2 flex flex-col items-center justify-center flex-1 min-h-[76px]">
                        {selectMode && (
                          <span className="absolute top-2 right-1.5">
                            {isSel ? (
                              <CheckSquare className="w-3.5 h-3.5" style={{ color: col }} />
                            ) : (
                              <Square className="w-3.5 h-3.5 text-slate-300" />
                            )}
                          </span>
                        )}
                        <span
                          className={`text-sm font-extrabold tracking-tight ${
                            isSold ? 'line-through opacity-65' : ''
                          }`}
                          style={{ color: col }}
                        >
                          {p.plotNo || p.srNo}
                        </span>
                        <span className="text-[10px] text-slate-500 mt-1">
                          {p.area.toFixed(0)} m²
                        </span>
                        <span
                          className="text-[9px] font-bold uppercase mt-1 px-1.5 py-0.5 rounded-full"
                          style={{ backgroundColor: `${col}1F`, color: col }}
                        >
                          {p.rlStatus}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bulk Action Bar */}
          {selectMode && (
            <div className="bg-white border-t border-slate-200 px-4 py-3 shadow-lg flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-700 mr-2">
                {selectedSrNos.size} selected
              </span>
              <button
                type="button"
                onClick={() => setSelectedSrNos(new Set(filteredPlots.map((p) => p.srNo)))}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setSelectedSrNos(new Set())}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                Clear
              </button>

              <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />

              {['Available', 'Booked', 'Sold', 'Reserved'].map((st) => (
                <button
                  key={st}
                  type="button"
                  disabled={isBulkSaving || selectedSrNos.size === 0}
                  onClick={() => void runBulkStatus(st)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-white disabled:opacity-40"
                  style={{ backgroundColor: statusColor(st) }}
                >
                  {st}
                </button>
              ))}

              <button
                type="button"
                disabled={isBulkSaving || selectedSrNos.size === 0}
                onClick={() => void runBulkRlStatus('Approved')}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white disabled:opacity-40"
              >
                RL: Approved
              </button>
              <button
                type="button"
                disabled={isBulkSaving || selectedSrNos.size === 0}
                onClick={() => void runBulkRlStatus('Pending')}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-600 text-white disabled:opacity-40"
              >
                RL: Pending
              </button>
              <button
                type="button"
                disabled={isBulkSaving || selectedSrNos.size === 0}
                onClick={() => {
                  setBulkAreaText('');
                  setBulkAreaOpen(true);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#3B7BF6] text-white disabled:opacity-40"
              >
                Set Area
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Map Selector Modal */}
      {mapPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Select Layout</h3>
              <button
                type="button"
                onClick={() => setMapPickerOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {loadingMaps ? (
              <div className="flex justify-center py-8">
                <Spinner />
              </div>
            ) : allMaps.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No layouts found.</p>
            ) : (
              <div className="max-h-72 overflow-y-auto space-y-2">
                {allMaps.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMapPickerOpen(false);
                      void loadMap(m.id, m.name);
                    }}
                    className={`w-full text-left px-4 py-3 rounded-xl border transition flex items-center justify-between ${
                      m.id === selectedMapId
                        ? 'border-[#3B7BF6] bg-[#3B7BF6]/10 text-[#3B7BF6]'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span className="font-semibold text-sm">{m.name}</span>
                    <span className="text-xs text-slate-500">{m.plots.length} plots</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Plot Edit Modal */}
      {editingPlot && (
        <PlotEditModal
          plot={editingPlot}
          existingBooking={editingPlotBooking}
          onClose={() => setEditingPlot(null)}
          onUpdate={handleUpdatePlot}
          onDelete={() => setDeletePlotTarget(editingPlot)}
          onBook={(draftPlot) =>
            navigate('/bookings/new', {
              state: {
                prefilledPlot: draftPlot,
                prefilledMapId: selectedMapId ?? '',
                prefilledMapName: selectedMapName,
              },
            })
          }
          onViewBooking={(booking) =>
            navigate(`/bookings/${booking.id}`, { state: { booking } })
          }
          onDeleteBooking={handleDeletePlotBooking}
        />
      )}

      {/* Delete Plot Confirm */}
      <ConfirmModal
        open={Boolean(deletePlotTarget)}
        title="Delete Plot"
        message={`Delete Plot ${deletePlotTarget?.plotNo}? This cannot be undone.`}
        confirmLabel="Delete"
        confirmColor="red"
        onCancel={() => setDeletePlotTarget(null)}
        onConfirm={() => void handleDeletePlot()}
      />

      {/* Disable Map Confirm */}
      <ConfirmModal
        open={disableMapConfirm}
        title="Disable Map"
        message={`Disable "${selectedMapName}"? Plot editing will be locked until re-enabled.`}
        confirmLabel="Disable"
        confirmColor="red"
        onCancel={() => setDisableMapConfirm(false)}
        onConfirm={() => {
          setDisableMapConfirm(false);
          void toggleMapEnabled();
        }}
      />

      {/* Rename Map Modal */}
      {renameOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={handleRenameSubmit}
            className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6"
          >
            <h3 className="text-lg font-bold text-slate-900">Rename Layout</h3>
            <input
              type="text"
              required
              autoFocus
              value={renameText}
              onChange={(e) => setRenameText(e.target.value)}
              className="mt-4 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#3B7BF6]"
            />
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setRenameOpen(false)}
                className="px-4 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#3B7BF6] hover:bg-blue-700"
              >
                Rename
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk Area Modal */}
      {bulkAreaOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={runBulkArea}
            className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6"
          >
            <h3 className="text-lg font-bold text-slate-900">
              Set Area for {selectedSrNos.size} Plots
            </h3>
            <input
              type="number"
              step="any"
              required
              autoFocus
              placeholder="Area in m²"
              value={bulkAreaText}
              onChange={(e) => setBulkAreaText(e.target.value)}
              className="mt-4 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#3B7BF6]"
            />
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setBulkAreaOpen(false)}
                className="px-4 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#3B7BF6]"
              >
                Apply
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

const OverviewStatRow: React.FC<{ label: string; value: number; color: string }> = ({
  label,
  value,
  color,
}) => (
  <div
    className="flex items-center justify-between px-3 py-2 rounded-xl border"
    style={{ backgroundColor: `${color}0D`, borderColor: `${color}28` }}
  >
    <span className="text-xs font-medium text-slate-600">{label}</span>
    <span className="text-sm font-bold" style={{ color }}>
      {value}
    </span>
  </div>
);
