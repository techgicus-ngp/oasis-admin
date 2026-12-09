import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Layers, MapPin, Plus, Trash2 } from 'lucide-react';
import { mapService } from '../services/mapService';
import type { MapLayoutDoc } from '../types/models';
import { formatDateShort } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { ConfirmModal, EmptyState, Spinner } from '../components/ui';

export const MapListPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useAuth();
  const [layouts, setLayouts] = useState<MapLayoutDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<MapLayoutDoc | null>(null);

  useEffect(() => {
    const unsub = mapService.subscribeLayouts(
      (list) => {
        setLayouts(list);
        setLoading(false);
      },
      (err) => {
        showToast(err.message, 'error');
        setLoading(false);
      },
    );
    return () => unsub();
  }, [showToast]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await mapService.deleteLayout(target.id);
      showToast(`Deleted "${target.name}"`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FF] pb-24">
      <header className="bg-[#1A237E] text-white px-5 py-4 flex items-center gap-3 shadow-sm">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-1.5 rounded-lg hover:bg-white/10"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-base font-semibold">Layouts</h1>
      </header>

      <div className="max-w-4xl mx-auto p-4">
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : layouts.length === 0 ? (
          <EmptyState
            icon={<MapPin className="w-8 h-8" />}
            title="No layouts yet"
            subtitle='Tap "New Layout" to create your first layout'
            action={
              <button
                type="button"
                onClick={() => navigate('/maps/new')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1A237E] text-white text-sm font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>Create Layout</span>
              </button>
            }
          />
        ) : (
          <div className="space-y-3">
            {layouts.map((layout) => {
              let available = 0;
              let booked = 0;
              let sold = 0;
              layout.plots.forEach((p) => {
                const s = p.status.toLowerCase();
                if (s === 'available') available++;
                else if (s === 'booked') booked++;
                else if (s === 'sold') sold++;
              });

              return (
                <div
                  key={layout.id}
                  onClick={() =>
                    navigate('/dashboard', {
                      state: { mapId: layout.id, mapName: layout.name },
                    })
                  }
                  className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 hover:shadow-md transition cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#1A237E]/10 flex items-center justify-center shrink-0">
                      <Layers className="w-5 h-5 text-[#1A237E]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-base font-bold text-slate-900 truncate">{layout.name}</p>
                      {layout.createdDate && (
                        <p className="text-xs text-slate-400">
                          Created {formatDateShort(layout.createdDate)}
                        </p>
                      )}
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                        layout.isEnabled
                          ? 'bg-green-50 text-green-700 border-green-300'
                          : 'bg-slate-100 text-slate-600 border-slate-300'
                      }`}
                    >
                      {layout.isEnabled ? 'Active' : 'Disabled'}
                    </span>
                  </div>

                  <div className="border-t border-slate-100 my-3" />

                  <div className="flex items-center gap-2 flex-wrap">
                    <StatPill count={layout.plots.length} label="Total" color="#1A237E" />
                    <StatPill count={available} label="Available" color="#10B981" />
                    <StatPill count={booked} label="Booked" color="#F59E0B" />
                    <StatPill count={sold} label="Sold" color="#EF4444" />

                    <div className="ml-auto flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(layout);
                        }}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => navigate('/maps/new')}
        className="fixed bottom-20 lg:bottom-6 right-6 inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-[#1A237E] hover:bg-[#283593] text-white font-semibold text-sm shadow-lg"
      >
        <Plus className="w-5 h-5" />
        <span>New Layout</span>
      </button>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Layout"
        message={`Delete "${deleteTarget?.name}"? This will remove all its plots.`}
        confirmLabel="Delete"
        confirmColor="red"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
};

const StatPill: React.FC<{ count: number; label: string; color: string }> = ({
  count,
  label,
  color,
}) => (
  <div
    className="px-2.5 py-1 rounded-lg text-center"
    style={{ backgroundColor: `${color}15`, color }}
  >
    <p className="text-sm font-bold leading-tight">{count}</p>
    <p className="text-[10px] leading-tight">{label}</p>
  </div>
);
