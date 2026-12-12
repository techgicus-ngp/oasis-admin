import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  LockOpen,
  Search,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { authService, type SiteSummary } from '../services/authService';
import type { UserModel } from '../types/models';
import { formatDateShort } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { ConfirmModal, EmptyState, Spinner } from '../components/ui';

const ROLE_OPTIONS = ['employee', 'accountant', 'admin'];

export const EmployeeListPage: React.FC = () => {
  const { showToast } = useAuth();
  const [employees, setEmployees] = useState<UserModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [togglingUids, setTogglingUids] = useState<Set<string>>(new Set());

  // Modals
  const [accessTarget, setAccessTarget] = useState<UserModel | null>(null);
  const [roleTarget, setRoleTarget] = useState<{ emp: UserModel; newRole: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserModel | null>(null);
  const [sitesTarget, setSitesTarget] = useState<UserModel | null>(null);
  const [allSites, setAllSites] = useState<SiteSummary[]>([]);
  const [selectedSiteIds, setSelectedSiteIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const unsub = authService.subscribeEmployees(
      (list) => {
        setEmployees(list);
        setLoading(false);
      },
      (err) => {
        showToast(err.message, 'error');
        setLoading(false);
      },
    );
    return () => unsub();
  }, [showToast]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q),
    );
  }, [employees, search]);

  const grantedCount = useMemo(
    () => filtered.filter((e) => e.isAccessGranted).length,
    [filtered],
  );
  const revokedCount = filtered.length - grantedCount;

  const confirmToggleAccess = async () => {
    if (!accessTarget) return;
    const emp = accessTarget;
    const newState = !emp.isAccessGranted;
    setAccessTarget(null);
    setTogglingUids((prev) => new Set(prev).add(emp.uid));
    try {
      await authService.setEmployeeAccess(emp.uid, newState);
      showToast(
        `Access ${newState ? 'granted' : 'revoked'} for ${emp.name}`,
        newState ? 'success' : 'error',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error updating access', 'error');
    } finally {
      setTogglingUids((prev) => {
        const next = new Set(prev);
        next.delete(emp.uid);
        return next;
      });
    }
  };

  const confirmRoleChange = async () => {
    if (!roleTarget) return;
    const { emp, newRole } = roleTarget;
    setRoleTarget(null);
    try {
      await authService.setEmployeeRole(emp.uid, newRole);
      showToast(`${emp.name} is now ${newRole}`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error updating role', 'error');
    }
  };

  const openSitesModal = async (emp: UserModel) => {
    setSitesTarget(emp);
    setSelectedSiteIds(new Set(emp.assignedSiteIds));
    try {
      const sites = await authService.getSitesOnce();
      setAllSites(sites);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error loading sites', 'error');
    }
  };

  const saveSites = async () => {
    if (!sitesTarget) return;
    const emp = sitesTarget;
    setSitesTarget(null);
    try {
      await authService.setAssignedSites(emp.uid, Array.from(selectedSiteIds));
      showToast(`Sites updated for ${emp.name}`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error saving sites', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const emp = deleteTarget;
    setDeleteTarget(null);
    try {
      await authService.deleteEmployee(emp.uid);
      showToast(`${emp.name} deleted`, 'error');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error deleting employee', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F4FF]">
      <header className="bg-[#1565C0] text-white px-5 py-4 shadow-sm">
        <h1 className="text-lg font-bold">Employee Management</h1>
      </header>

      <div className="bg-white px-4 py-3 border-b border-slate-100">
        <div className="max-w-6xl mx-auto relative">
          <Search className="w-4.5 h-4.5 text-[#1565C0] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employees..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5F9FF] text-sm outline-none focus:ring-2 focus:ring-[#1565C0]/20"
          />
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
              Access Granted
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
              Access Revoked
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500 mr-1">
              {filtered.length} Employee{filtered.length === 1 ? '' : 's'}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-green-50 text-green-700 border border-green-200 text-[11px] font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {grantedCount} Granted
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 text-[11px] font-semibold">
              <XCircle className="w-3.5 h-3.5" />
              {revokedCount} Revoked
            </span>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="w-8 h-8" />}
            title={search ? 'No employees match your search' : 'No employees registered yet'}
          />
        ) : (
          <div className="bg-white rounded-2xl shadow-sm overflow-x-auto border border-slate-100">
            <table className="w-full text-left border-collapse min-w-[740px]">
              <thead>
                <tr className="bg-[#1565C0] text-white text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3 px-3 text-center w-10">#</th>
                  <th className="py-3 px-3">Name</th>
                  <th className="py-3 px-3">Email</th>
                  <th className="py-3 px-3">Joined</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Sites</th>
                  <th className="py-3 px-3">Access</th>
                  <th className="py-3 px-3 text-center">Del</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((emp, idx) => {
                  const isToggling = togglingUids.has(emp.uid);
                  const roleVal = ROLE_OPTIONS.includes(emp.role) ? emp.role : 'employee';
                  return (
                    <tr
                      key={emp.uid}
                      className={idx % 2 === 0 ? 'bg-white' : 'bg-[#F5F9FF]'}
                    >
                      <td className="py-3 px-3 text-center text-xs text-slate-600">{idx + 1}</td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 ${
                              emp.isAccessGranted ? 'bg-[#1565C0]' : 'bg-slate-400'
                            }`}
                          >
                            {emp.name ? emp.name[0].toUpperCase() : 'E'}
                          </span>
                          <div className="min-w-0">
                            <span
                              className={`block text-xs font-semibold ${
                                emp.isAccessGranted ? 'text-slate-800' : 'text-slate-400'
                              }`}
                            >
                              {emp.name}
                            </span>
                            {emp.groupName && (
                              <span className="block text-[10px] text-slate-400 truncate">
                                {emp.groupName}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600">{emp.email}</td>
                      <td className="py-3 px-3 text-xs text-slate-600">
                        {formatDateShort(emp.createdDate)}
                      </td>
                      <td className="py-3 px-3">
                        <select
                          value={roleVal}
                          onChange={(e) => {
                            const newRole = e.target.value;
                            if (newRole !== emp.role) {
                              setRoleTarget({ emp, newRole });
                            }
                          }}
                          className="text-xs bg-transparent border border-slate-200 rounded-lg px-2 py-1 text-slate-700 outline-none focus:border-[#1565C0]"
                        >
                          {ROLE_OPTIONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => void openSitesModal(emp)}
                          className="text-xs font-semibold text-[#1565C0] hover:underline"
                        >
                          {emp.assignedSiteIds.length === 0
                            ? 'Assign'
                            : `${emp.assignedSiteIds.length} site${emp.assignedSiteIds.length === 1 ? '' : 's'}`}
                        </button>
                      </td>
                      <td className="py-3 px-3">
                        {isToggling ? (
                          <Spinner className="w-5 h-5" />
                        ) : (
                          <button
                            type="button"
                            onClick={() => setAccessTarget(emp)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                              emp.isAccessGranted
                                ? 'bg-green-50 text-green-700 border-green-500'
                                : 'bg-red-50 text-red-700 border-red-500'
                            }`}
                          >
                            {emp.isAccessGranted ? (
                              <LockOpen className="w-3 h-3" />
                            ) : (
                              <Lock className="w-3 h-3" />
                            )}
                            <span>{emp.isAccessGranted ? 'ON' : 'OFF'}</span>
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(emp)}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition"
                          title="Delete employee"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Access Modal */}
      <ConfirmModal
        open={Boolean(accessTarget)}
        title={accessTarget?.isAccessGranted ? 'Revoke Access' : 'Grant Access'}
        message={
          accessTarget?.isAccessGranted
            ? `Revoke access for "${accessTarget.name}"? They will be blocked from logging in.`
            : `Grant app access to "${accessTarget?.name}"? They will be able to log in.`
        }
        confirmLabel={accessTarget?.isAccessGranted ? 'Revoke' : 'Grant'}
        confirmColor={accessTarget?.isAccessGranted ? 'red' : 'green'}
        onCancel={() => setAccessTarget(null)}
        onConfirm={() => void confirmToggleAccess()}
      />

      {/* Role Modal */}
      <ConfirmModal
        open={Boolean(roleTarget)}
        title="Change Role"
        message={`Change "${roleTarget?.emp.name}"'s role to "${roleTarget?.newRole}"?`}
        confirmLabel="Change"
        onCancel={() => setRoleTarget(null)}
        onConfirm={() => void confirmRoleChange()}
      />

      {/* Delete Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Employee"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        confirmColor="red"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />

      {/* Assign Sites Modal */}
      {sitesTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
            <h3 className="text-lg font-bold text-slate-900">
              Assign Sites to {sitesTarget.name}
            </h3>
            <div className="mt-4 max-h-64 overflow-y-auto space-y-2">
              {allSites.length === 0 ? (
                <p className="text-sm text-slate-500">No sites (layouts) created yet.</p>
              ) : (
                allSites.map((site) => {
                  const checked = selectedSiteIds.has(site.id);
                  return (
                    <label
                      key={site.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const next = new Set(selectedSiteIds);
                          if (e.target.checked) next.add(site.id);
                          else next.delete(site.id);
                          setSelectedSiteIds(next);
                        }}
                        className="w-4 h-4 accent-[#1565C0]"
                      />
                      <span className="text-sm font-medium text-slate-800">{site.name}</span>
                    </label>
                  );
                })
              )}
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSitesTarget(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void saveSites()}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#1565C0] hover:bg-[#0D47A1]"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
