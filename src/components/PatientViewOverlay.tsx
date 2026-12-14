import { CheckCircle2, Gift, Lock, Rocket, Sparkles, Star } from 'lucide-react';
import type { PatientPlan } from '../types/bmp';
import { getCueColorObj, getLocalDateStr, getPatientStats } from '../utils/helpers';

interface PatientViewOverlayProps {
  patient: PatientPlan;
  onRequestExit: () => void;
}

export function PatientViewOverlay({ patient, onRequestExit }: PatientViewOverlayProps) {
  const stats = getPatientStats(patient);
  const positiveMissions = patient.missions.filter((m) => m.points > 0);
  const todayStr = getLocalDateStr(0);

  return (
    <div
      id="patient-view-overlay"
      className="fixed inset-0 z-40 bg-gradient-to-br from-indigo-50 via-amber-50/40 to-teal-50 overflow-y-auto"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 min-h-screen flex flex-col">
        {/* Subtle Staff Exit Top Bar */}
        <div className="flex items-center justify-between mb-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/85 border border-indigo-100 text-indigo-700 text-xs font-bold shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
            我的星星挑戰榜 (My Star Board)
          </div>
          <button
            type="button"
            onClick={onRequestExit}
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-500 hover:text-slate-800 border border-slate-200 text-xs font-semibold transition flex items-center gap-1.5"
          >
            <Lock className="w-3.5 h-3.5" />
            職員退出 (Staff Exit)
          </button>
        </div>

        {/* Kid-Friendly Hero Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-md border-2 border-indigo-100 mb-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-3xl bg-indigo-50 border-2 border-indigo-200 flex items-center justify-center text-5xl shadow-inner shrink-0">
              {patient.avatar || '⭐'}
            </div>
            <div>
              <div className="text-sm font-bold text-indigo-500 uppercase tracking-wide">加油！</div>
              <h1 className="text-3xl font-extrabold text-slate-800">{patient.caseCode}</h1>
              <p className="text-sm text-slate-500 mt-1">
                今日已完成{' '}
                <strong className="text-indigo-600">
                  {stats.todayCompletedCount} / {stats.positiveMissionCount}
                </strong>{' '}
                項挑戰！
              </p>
            </div>
          </div>

          {/* Big Star Balance */}
          <div className="bg-gradient-to-br from-amber-400 to-orange-400 text-white rounded-3xl px-8 py-5 text-center shadow-lg min-w-[180px]">
            <div className="text-xs font-bold uppercase tracking-wider opacity-90">
              我現有的星星
            </div>
            <div className="text-4xl sm:text-5xl font-black mt-1 flex items-center justify-center gap-2">
              <Star className="w-9 h-9 fill-yellow-200 text-yellow-200" />
              <span>{stats.balance}</span>
            </div>
          </div>
        </div>

        {/* Two Column Kid-Friendly Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1">
          {/* My Missions */}
          <div className="bg-white/90 rounded-3xl p-6 shadow-sm border border-teal-100">
            <h2 className="text-lg font-extrabold text-teal-800 mb-4 flex items-center gap-2">
              <Rocket className="w-5 h-5 text-teal-500" />
              我的每日任務 (My Missions)
            </h2>
            <div className="space-y-3">
              {positiveMissions.map((m) => {
                const doneToday = patient.logs.some(
                  (l) => l.type === 'mission' && l.refId === m.id && l.date === todayStr
                );
                const cObj = getCueColorObj(m.color, false);
                return (
                  <div
                    key={m.id}
                    className={`p-4 rounded-2xl border-2 flex items-center justify-between gap-3 ${
                      doneToday
                        ? 'border-emerald-300 bg-emerald-50/70'
                        : `${cObj.border} ${cObj.bg}`
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200/80 flex items-center justify-center text-3xl shrink-0 shadow-xs">
                        {m.cue || '⭐'}
                      </div>
                      <div>
                        <div className="font-bold text-slate-800 text-sm sm:text-base">
                          {m.title}
                        </div>
                        {doneToday && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 mt-0.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            今日已完成
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="shrink-0 px-3 py-1 rounded-full bg-amber-100 text-amber-800 font-extrabold text-xs">
                      +{m.points} ⭐
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* My Rewards Progress */}
          <div className="bg-white/90 rounded-3xl p-6 shadow-sm border border-amber-100">
            <h2 className="text-lg font-extrabold text-amber-800 mb-4 flex items-center gap-2">
              <Gift className="w-5 h-5 text-amber-500" />
              我的夢想獎勵 (My Rewards)
            </h2>
            <div className="space-y-4">
              {patient.rewards.map((r) => {
                const pct = Math.min(100, Math.max(0, Math.round((stats.balance / r.cost) * 100)));
                const ready = stats.balance >= r.cost;
                return (
                  <div
                    key={r.id}
                    className={`p-4 rounded-2xl border-2 ${
                      ready ? 'border-amber-300 bg-amber-50/60' : 'border-slate-100 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl">{r.icon || '🎁'}</span>
                        <span className="font-bold text-slate-800 text-sm sm:text-base">
                          {r.name}
                        </span>
                      </div>
                      <span
                        className={`text-xs font-extrabold ${
                          ready
                            ? 'text-emerald-600 bg-emerald-100 px-2.5 py-1 rounded-full'
                            : 'text-amber-700'
                        }`}
                      >
                        {ready ? '🎉 可以兌換！' : `${stats.balance} / ${r.cost} ⭐`}
                      </span>
                    </div>
                    <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          ready
                            ? 'bg-gradient-to-r from-emerald-400 to-teal-500'
                            : 'bg-gradient-to-r from-amber-400 to-orange-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
