import { useState } from 'react';
import { ClipboardList, Clock, Gift, Minus, Plus } from 'lucide-react';
import { SHIFTS } from '../constants/ward';
import type { PatientPlan, PatientStats, ShiftId } from '../types/bmp';
import { getCueColorObj, getFrequencyLabel, getLocalDateStr } from '../utils/helpers';

interface ScoringTabProps {
  patient: PatientPlan;
  stats: PatientStats;
  onLogMission: (
    patientId: string,
    missionId: string,
    date: string,
    shift: ShiftId,
    note: string
  ) => void;
  onRedeemReward: (patientId: string, rewardId: string, date: string, shift: ShiftId) => void;
}

export function ScoringTab({
  patient,
  stats,
  onLogMission,
  onRedeemReward,
}: ScoringTabProps) {
  const [scoreDate, setScoreDate] = useState<string>(() => getLocalDateStr(0));
  const [scoreShift, setScoreShift] = useState<ShiftId>('A');
  const [scoreNote, setScoreNote] = useState<string>('');

  const handleScore = (missionId: string) => {
    onLogMission(patient.id, missionId, scoreDate || getLocalDateStr(0), scoreShift, scoreNote.trim());
    setScoreNote('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Mission Quick Scoring */}
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-clinical-600" />
            行為任務快速評分 (Quick Mission Log)
          </h3>

          {/* Date, Shift & Objective Note Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                日期 (Date)
              </label>
              <input
                type="date"
                value={scoreDate}
                onChange={(e) => setScoreDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm outline-none focus:ring-2 focus:ring-clinical-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                更次 / 時段 (Shift / Slot)
              </label>
              <select
                value={scoreShift}
                onChange={(e) => setScoreShift(e.target.value as ShiftId)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm outline-none focus:ring-2 focus:ring-clinical-500"
              >
                {SHIFTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                簡短客觀備註 (Optional Staff Note • 請勿輸入真實姓名)
              </label>
              <input
                type="text"
                value={scoreNote}
                onChange={(e) => setScoreNote(e.target.value)}
                placeholder="例如：需口頭提示一次後完成、主動配合..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm outline-none focus:ring-2 focus:ring-clinical-500"
              />
            </div>
          </div>

          {/* Mission List */}
          <div className="space-y-3">
            {patient.missions.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">
                此計劃尚未設定行為任務，請到「修改計劃」新增。
              </p>
            ) : (
              patient.missions.map((m) => {
                const isNegative = m.points < 0;
                const cObj = getCueColorObj(m.color, isNegative);
                return (
                  <div
                    key={m.id}
                    className={`p-4 rounded-xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isNegative
                        ? 'border-rose-200 bg-rose-50/40'
                        : 'border-slate-200 bg-white hover:border-clinical-300'
                    }`}
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-xl ${cObj.bg} ${cObj.border} border flex items-center justify-center text-2xl shrink-0`}
                      >
                        {m.cue || (isNegative ? '⚠️' : '⭐')}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="font-bold text-slate-800 text-sm">{m.title}</span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium">
                            <Clock className="w-3 h-3" />
                            {getFrequencyLabel(m.frequency)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {m.criteria || '依照病房標準評核'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleScore(m.id)}
                      className={`shrink-0 px-4 py-2.5 rounded-xl font-bold text-sm shadow-xs transition flex items-center justify-center gap-1.5 min-h-[44px] ${
                        isNegative
                          ? 'bg-rose-600 hover:bg-rose-700 text-white'
                          : 'bg-clinical-600 hover:bg-clinical-700 text-white'
                      }`}
                    >
                      {isNegative ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      <span>{isNegative ? `${m.points} 分` : `+${m.points} 分`}</span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Right Column: Incentive Redemption */}
      <div className="lg:col-span-5 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Gift className="w-5 h-5 text-amber-500" />
              獎勵兌換清單 (Incentives)
            </h3>
            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800">
              可用: {stats.balance} 分
            </span>
          </div>

          <div className="space-y-3">
            {patient.rewards.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">尚未設定獎勵項目。</p>
            ) : (
              patient.rewards.map((r) => {
                const canAfford = stats.balance >= r.cost;
                const pct = Math.min(100, Math.max(0, Math.round((stats.balance / r.cost) * 100)));
                return (
                  <div
                    key={r.id}
                    className={`p-4 rounded-xl border transition ${
                      canAfford
                        ? 'border-amber-200 bg-amber-50/30'
                        : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-xl shrink-0">
                          {r.icon || '🎁'}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-800 text-sm">{r.name}</h4>
                          {r.desc && <p className="text-xs text-slate-500 mt-0.5">{r.desc}</p>}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-sm font-extrabold text-amber-600">{r.cost} 分</span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            canAfford ? 'bg-amber-500' : 'bg-slate-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onRedeemReward(patient.id, r.id, scoreDate || getLocalDateStr(0), scoreShift)
                        }
                        disabled={!canAfford}
                        className={`px-3.5 py-2 rounded-lg text-xs font-bold transition min-h-[38px] ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-xs'
                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? '立即兌換' : `尚欠 ${r.cost - stats.balance} 分`}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
