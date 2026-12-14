import {
  ArrowLeft,
  ChartLine,
  ClipboardCheck,
  Clock,
  Printer,
  SlidersHorizontal,
  Sparkles,
  Star,
} from 'lucide-react';
import type { PatientPlan, ShiftId } from '../types/bmp';
import { getPatientStats } from '../utils/helpers';
import { ManageTab } from './ManageTab';
import { ScoringTab } from './ScoringTab';
import { TrackingTab } from './TrackingTab';

export type DetailTab = 'scoring' | 'tracking' | 'manage';

interface PatientDetailProps {
  patient: PatientPlan;
  activeTab: DetailTab;
  trackingDays: 7 | 14 | 30;
  onBack: () => void;
  onSwitchTab: (tab: DetailTab) => void;
  onSetTrackingDays: (days: 7 | 14 | 30) => void;
  onOpenPrintCenter: (patientId: string) => void;
  onOpenPatientView: (patientId: string) => void;
  onLogMission: (
    patientId: string,
    missionId: string,
    date: string,
    shift: ShiftId,
    note: string
  ) => void;
  onRedeemReward: (patientId: string, rewardId: string, date: string, shift: ShiftId) => void;
  onDeleteLog: (patientId: string, logId: string) => void;
  onEditPlan: (patientId: string) => void;
  onConfirmDischarge: (patientId: string) => void;
}

export function PatientDetail({
  patient,
  activeTab,
  trackingDays,
  onBack,
  onSwitchTab,
  onSetTrackingDays,
  onOpenPrintCenter,
  onOpenPatientView,
  onLogMission,
  onRedeemReward,
  onDeleteLog,
  onEditPlan,
  onConfirmDischarge,
}: PatientDetailProps) {
  const stats = getPatientStats(patient);

  return (
    <div>
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition w-fit py-1"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>返回病房總覽 (Back to Ward)</span>
        </button>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenPrintCenter(patient.id)}
            className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs sm:text-sm font-semibold transition flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4 text-clinical-600" />
            <span>列印 / 紙本表格 (Print)</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenPatientView(patient.id)}
            className="px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            <span>進入病人視角 (Patient View)</span>
          </button>
        </div>
      </div>

      {/* Patient Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-3xl shrink-0">
            {patient.avatar || '⭐'}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-bold text-slate-800">{patient.caseCode}</h2>
              <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                {patient.wardZone}
              </span>
              <span className="px-2.5 py-0.5 rounded-lg bg-clinical-50 text-clinical-700 text-xs font-semibold">
                {patient.ageGroup}
              </span>
            </div>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
              <strong className="text-slate-700">計劃目的：</strong>
              {patient.purpose}
            </p>
            {patient.timeframe && (
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                <span>檢討週期：{patient.timeframe}</span>
              </p>
            )}
          </div>
        </div>

        {/* Live Balance Box */}
        <div className="flex items-center gap-4 bg-amber-50 border border-amber-200 rounded-2xl px-5 py-3.5 shrink-0">
          <div>
            <div className="text-xs font-semibold text-amber-700">現有可用積分</div>
            <div className="text-3xl font-extrabold text-amber-600 flex items-center gap-1.5">
              <Star className="w-6 h-6 fill-amber-500 text-amber-500" />
              <span>{stats.balance}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 mb-6 overflow-x-auto">
        <button
          type="button"
          onClick={() => onSwitchTab('scoring')}
          className={`px-4 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'scoring'
              ? 'border-clinical-600 text-clinical-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          評分記錄與獎勵兌換 (Log &amp; Redeem)
        </button>
        <button
          type="button"
          onClick={() => onSwitchTab('tracking')}
          className={`px-4 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'tracking'
              ? 'border-clinical-600 text-clinical-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ChartLine className="w-4 h-4" />
          表現追蹤與圖表 (Analytics)
        </button>
        <button
          type="button"
          onClick={() => onSwitchTab('manage')}
          className={`px-4 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'manage'
              ? 'border-clinical-600 text-clinical-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          修改計劃 / 出院清除 (Manage)
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'scoring' && (
        <ScoringTab
          patient={patient}
          stats={stats}
          onLogMission={onLogMission}
          onRedeemReward={onRedeemReward}
        />
      )}
      {activeTab === 'tracking' && (
        <TrackingTab
          patient={patient}
          stats={stats}
          trackingDays={trackingDays}
          onSetTrackingDays={onSetTrackingDays}
          onDeleteLog={onDeleteLog}
        />
      )}
      {activeTab === 'manage' && (
        <ManageTab
          patient={patient}
          onEditPlan={onEditPlan}
          onConfirmDischarge={onConfirmDischarge}
        />
      )}
    </div>
  );
}
