import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  MapPin,
  StickyNote,
  Phone,
  Search,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { env } from '../config/env';
import { authService } from '../services/authService';
import { mapService } from '../services/mapService';
import { siteVisitService } from '../services/siteVisitService';
import type { SiteVisitModel, UserModel } from '../types/models';
import { formatDateTime } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { ConfirmModal, EmptyState, Spinner } from '../components/ui';

export const AdminSiteVisitsPage: React.FC = () => {
  const { showToast } = useAuth();
  const [visits, setVisits] = useState<SiteVisitModel[]>([]);
  const [employees, setEmployees] = useState<UserModel[]>([]);
  const [allowedProjectNames, setAllowedProjectNames] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('all');
  const [selectedProject, setSelectedProject] = useState('all');
  const [plotFilter, setPlotFilter] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<SiteVisitModel | null>(null);

  useEffect(() => {
    void authService.getEmployeesOnce().then(setEmployees);
    void mapService.getAllMaps().then((maps) => {
      setAllowedProjectNames(
        new Set(maps.map((m) => m.name.trim().toLowerCase()).filter(Boolean)),
      );
    });
    const unsub = siteVisitService.subscribeAllVisits((list) => {
      setVisits(list);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const scopedVisits = useMemo(() => {
    if (env.maps.ids.length === 0) return visits;
    const empIds = new Set(employees.map((e) => e.uid));
    return visits.filter(
      (v) =>
        empIds.has(v.employeeId) ||
        allowedProjectNames.has(v.projectInterest.trim().toLowerCase()),
    );
  }, [visits, employees, allowedProjectNames]);

  const projects = useMemo(() => {
    const set = new Set<string>();
    scopedVisits.forEach((v) => {
      if (v.projectInterest) set.add(v.projectInterest);
    });
    return Array.from(set).sort();
  }, [scopedVisits]);

  const activeEmployeeCount = useMemo(() => {
    return new Set(scopedVisits.map((v) => v.employeeId).filter(Boolean)).size;
  }, [scopedVisits]);

  const employeeNameFor = (empId: string, fallbackName: string): string => {
    const match = employees.find((e) => e.uid === empId);
    return match?.name || fallbackName || 'Unknown';
  };

  const filteredVisits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const pq = plotFilter.trim().toLowerCase();
    return scopedVisits.filter((v) => {
      if (selectedEmployeeId !== 'all' && v.employeeId !== selectedEmployeeId) return false;
      if (selectedProject !== 'all' && v.projectInterest !== selectedProject) return false;
      if (pq && !v.plotNumber.toLowerCase().includes(pq)) return false;
      if (!q) return true;
      return (
        v.customerName.toLowerCase().includes(q) ||
        v.customerPhone.includes(searchQuery.trim()) ||
        v.projectInterest.toLowerCase().includes(q) ||
        v.plotNumber.toLowerCase().includes(q) ||
        v.employeeName.toLowerCase().includes(q)
      );
    });
  }, [scopedVisits, selectedEmployeeId, selectedProject, plotFilter, searchQuery]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await siteVisitService.deleteVisit(target.id);
      showToast('Visit deleted successfully', 'success');
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : err}`, 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FF] pb-24">
      <header className="lg:hidden bg-gradient-to-r from-[#1A237E] to-[#3949AB] text-white px-5 py-4 flex items-center gap-3 shadow-sm">
        <MapPin className="w-6 h-6" />
        <h1 className="text-lg font-bold">Site Visits</h1>
      </header>

      {/* Filter Bar */}
      <div className="bg-white p-4 shadow-sm border-b border-slate-100 space-y-3">
        <div className="max-w-5xl mx-auto space-y-3">
          <div className="relative">
            <Search className="w-4.5 h-4.5 text-[#1A237E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by customer, phone, project, plot or employee..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#F5F7FF] border border-[#E8ECF4] text-sm outline-none focus:border-[#1A237E]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Employee filter chips */}
          <div className="flex gap-2 overflow-x-auto pb-0.5">
            <FilterChip
              label="All Employees"
              selected={selectedEmployeeId === 'all'}
              onClick={() => setSelectedEmployeeId('all')}
            />
            {employees.map((emp) => (
              <FilterChip
                key={emp.uid}
                label={emp.name}
                selected={selectedEmployeeId === emp.uid}
                onClick={() => setSelectedEmployeeId(emp.uid)}
              />
            ))}
          </div>

          {/* Project filter chips */}
          {projects.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-0.5">
              <FilterChip
                label="All Projects"
                selected={selectedProject === 'all'}
                onClick={() => setSelectedProject('all')}
              />
              {projects.map((p) => (
                <FilterChip
                  key={p}
                  label={p}
                  selected={selectedProject === p}
                  onClick={() => setSelectedProject(p)}
                />
              ))}
            </div>
          )}

          {/* Plot filter */}
          <div className="relative">
            <LayoutGrid className="w-4 h-4 text-[#1A237E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={plotFilter}
              onChange={(e) => setPlotFilter(e.target.value)}
              placeholder="Filter by Plot Number..."
              className="w-full pl-9 pr-9 py-2 rounded-xl bg-[#F5F7FF] border border-[#E8ECF4] text-xs outline-none focus:border-[#1A237E]"
            />
            {plotFilter && (
              <button
                type="button"
                onClick={() => setPlotFilter('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="max-w-5xl mx-auto px-4 pt-3 flex flex-wrap gap-3">
        <div className="px-3.5 py-2 rounded-xl bg-[#1A237E]/10 border border-[#1A237E]/20 text-[#1A237E] flex items-center gap-2 text-xs">
          <MapPin className="w-4 h-4" />
          <span className="font-medium">Total Visits</span>
          <span className="font-extrabold text-sm">{scopedVisits.length}</span>
        </div>
        <div className="px-3.5 py-2 rounded-xl bg-[#00897B]/10 border border-[#00897B]/20 text-[#00897B] flex items-center gap-2 text-xs">
          <Users className="w-4 h-4" />
          <span className="font-medium">Active Employees</span>
          <span className="font-extrabold text-sm">{activeEmployeeCount}</span>
        </div>
      </div>

      {/* Visits List */}
      <div className="max-w-5xl mx-auto p-4">
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : filteredVisits.length === 0 ? (
          <EmptyState
            icon={<MapPin className="w-8 h-8" />}
            title={
              searchQuery ||
              selectedEmployeeId !== 'all' ||
              selectedProject !== 'all' ||
              plotFilter
                ? 'No matching visits found'
                : 'No site visits yet'
            }
            subtitle="Visits will appear here once employees add them"
          />
        ) : (
          <div className="space-y-3.5">
            {filteredVisits.map((v) => {
              const empName = employeeNameFor(v.employeeId, v.employeeName);
              const expanded = expandedIds.has(v.id);
              const selfieSrc = v.selfieBase64
                ? v.selfieBase64.startsWith('data:')
                  ? v.selfieBase64
                  : `data:image/jpeg;base64,${v.selfieBase64}`
                : '';

              return (
                <div
                  key={v.id}
                  className="bg-white rounded-2xl border border-[#E8ECF4] shadow-sm overflow-hidden"
                >
                  <div className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1A237E] to-[#3949AB] text-white flex items-center justify-center font-bold text-lg shrink-0">
                        {empName ? empName[0].toUpperCase() : 'E'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[15px] font-extrabold text-[#1A1A2E] truncate">
                          {v.customerName}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#7C7F9E] mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <User className="w-3 h-3" /> {empName}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {v.customerPhone}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {formatDateTime(v.visitDate)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(v)}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleExpand(v.id)}
                        className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
                      >
                        {expanded ? (
                          <ChevronUp className="w-5 h-5" />
                        ) : (
                          <ChevronDown className="w-5 h-5" />
                        )}
                      </button>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {v.projectInterest && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EEF2FF] text-[#1A237E] text-[11px] font-bold">
                          <Building2 className="w-3 h-3" />
                          <span>{v.projectInterest}</span>
                        </span>
                      )}
                      {v.plotNumber && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold">
                          <LayoutGrid className="w-3 h-3" />
                          <span>Plot {v.plotNumber}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {expanded && (
                    <div className="border-t border-[#E8ECF4] p-4 space-y-3 bg-slate-50/50">
                      <div className="flex items-start gap-2 text-xs text-slate-600">
                        <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>
                          {v.locationAddress ||
                            `${v.latitude.toFixed(5)}, ${v.longitude.toFixed(5)}`}
                        </span>
                      </div>
                      {v.remarks && (
                        <div className="flex items-start gap-2 text-xs text-slate-600">
                          <StickyNote className="w-4 h-4 text-[#1A237E] shrink-0 mt-0.5" />
                          <span>{v.remarks}</span>
                        </div>
                      )}
                      {selfieSrc && (
                        <div>
                          <p className="text-xs font-semibold text-[#1A237E] mb-1.5">
                            Visit Selfie
                          </p>
                          <img
                            src={selfieSrc}
                            alt="Visit selfie"
                            className="w-full max-w-md h-56 object-cover rounded-2xl border border-slate-200"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Site Visit"
        message={`Remove visit for ${deleteTarget?.customerName}? This action cannot be undone.`}
        confirmLabel="Delete"
        confirmColor="red"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
};

const FilterChip: React.FC<{
  label: string;
  selected: boolean;
  onClick: () => void;
}> = ({ label, selected, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`px-3 py-1.5 rounded-full text-xs shrink-0 border transition ${
      selected
        ? 'bg-[#1A237E] text-white border-[#1A237E] font-semibold'
        : 'bg-white text-[#1A237E] border-[#E8ECF4] hover:bg-slate-50'
    }`}
  >
    {label}
  </button>
);
