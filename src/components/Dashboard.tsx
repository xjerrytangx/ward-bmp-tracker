import {
  Brush,
  ChartLine,
  ClipboardCheck,
  FolderOpen,
  Plus,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import { MAX_PATIENTS, WARD_ZONES } from '../constants/ward';
import type { PatientPlan, WardZone } from '../types/bmp';
import { getPatientStats } from '../utils/helpers';

interface DashboardProps {
  patients: PatientPlan[];
  activeWardFilter: WardZone | 'ALL';
  searchQuery: string;
  onSetWardFilter: (zone: WardZone | 'ALL') => void;
  onSetSearchQuery: (query: string) => void;
  onOpenNewPlan: () => void;
  onConfirmClearDemo: () => void;
  onSelectPatient: (patientId: string, tab: 'scoring' | 'tracking') => void;
  onOpenPatientView: (patientId: string) => void;
}

export function Dashboard({
  patients,
  activeWardFilter,
  searchQuery,
  onSetWardFilter,
  onSetSearchQuery,
  onOpenNewPlan,
  onConfirmClearDemo,
  onSelectPatient,
  onOpenPatientView,
}: DashboardProps) {
  const hasDemo = patients.some((p) => p.isDemo);
  const canAddMore = patients.length < MAX_PATIENTS;

  const filtered = patients.filter((p) => {
    const matchWard = activeWardFilter === 'ALL' || p.wardZone === activeWardFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.caseCode.toLowerCase().includes(q) ||
      p.purpose.toLowerCase().includes(q);
    return matchWard && matchSearch;
  });

  return (
    <div>
      {/* Top Action & Summary Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            病房個案總覽
            <span className="text-sm font-semibold px-2.5 py-0.5 rounded-full bg-clinical-100 text-clinical-800">
              {patients.length} / {MAX_PATIENTS}
            </span>
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Ward Overview • 點擊個案進行快速評分、進度追蹤或切換至病人視角
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasDemo && (
            <button
              type="button"
              onClick={onConfirmClearDemo}
              className="px-3.5 py-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs sm:text-sm font-semibold transition flex items-center gap-1.5"
            >
              <Brush className="w-4 h-4" />
              <span>清除示範資料</span>
            </button>
          )}
          <button
            type="button"
            onClick={canAddMore ? onOpenNewPlan : undefined}
            disabled={!canAddMore}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
              canAddMore
                ? 'bg-clinical-600 hover:bg-clinical-700 text-white shadow-xs'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>新增個案計劃 (New Plan)</span>
          </button>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs mb-6 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Ward Zone Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          <button
            type="button"
            onClick={() => onSetWardFilter('ALL')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
              activeWardFilter === 'ALL'
                ? 'bg-slate-800 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            全部 ({patients.length})
          </button>
          {WARD_ZONES.map((zone) => {
            const count = patients.filter((p) => p.wardZone === zone).length;
            return (
              <button
                key={zone}
                type="button"
                onClick={() => onSetWardFilter(zone)}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                  activeWardFilter === zone
                    ? 'bg-clinical-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {zone} ({count})
              </button>
            );
          })}
        </div>

        {/* Search Box */}
        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSetSearchQuery(e.target.value)}
            placeholder="搜尋床號/代號 (如 K2-01, L2-02)..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-clinical-500 focus:border-clinical-500 text-sm outline-none transition"
          />
        </div>
      </div>

      {/* Patient Cards Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
            <FolderOpen className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-700 mb-1">未有符合條件的個案計劃</h3>
          <p className="text-sm text-slate-500 mb-5">
            您可以點擊「新增個案計劃」建立新的匿名行為修正計劃，或調整篩選條件。
          </p>
          {canAddMore && (
            <button
              type="button"
              onClick={onOpenNewPlan}
              className="px-5 py-2.5 rounded-xl bg-clinical-600 hover:bg-clinical-700 text-white text-sm font-semibold transition inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              建立首個個案計劃
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((p) => {
            const stats = getPatientStats(p);
            return (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-clinical-300 transition flex flex-col overflow-hidden"
              >
                {/* Card Header */}
                <div className="p-5 pb-4 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-2xl shrink-0">
                      {p.avatar || '⭐'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-800 truncate">{p.caseCode}</h3>
                        {p.isDemo && (
                          <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-800 rounded">
                            示範
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-xs text-slate-500">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                          {p.wardZone}
                        </span>
                        <span>•</span>
                        <span>{p.ageGroup}</span>
                      </div>
                    </div>
                  </div>

                  {/* Current Balance Badge */}
                  <div className="text-right shrink-0 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                    <div className="text-[10px] font-semibold text-amber-700 uppercase">
                      現有積分
                    </div>
                    <div className="text-lg font-bold text-amber-600 leading-tight flex items-center justify-end gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      {stats.balance}
                    </div>
                  </div>
                </div>

                {/* Plan Purpose */}
                <div className="px-5 pb-4 flex-1">
                  <div className="text-xs font-semibold text-slate-400 mb-1">
                    計劃目的 (Purpose)
                  </div>
                  <p className="text-sm text-slate-700 line-clamp-2 leading-relaxed">{p.purpose}</p>

                  {/* Today's Progress Bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-600">
                        今日任務完成度 ({stats.todayCompletedCount}/{stats.positiveMissionCount})
                      </span>
                      <span className="font-bold text-clinical-700">
                        {stats.todayCompletionPct}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-clinical-500 rounded-full transition-all duration-500"
                        style={{ width: `${stats.todayCompletionPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Quick Action Footer */}
                <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectPatient(p.id, 'scoring')}
                    className="py-2.5 px-2 rounded-xl bg-clinical-600 hover:bg-clinical-700 text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 min-h-[42px]"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>評分</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectPatient(p.id, 'tracking')}
                    className="py-2.5 px-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold transition flex items-center justify-center gap-1.5 min-h-[42px]"
                  >
                    <ChartLine className="w-3.5 h-3.5 text-clinical-600" />
                    <span>追蹤</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPatientView(p.id)}
                    className="py-2.5 px-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold transition flex items-center justify-center gap-1.5 min-h-[42px]"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>病人視角</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
