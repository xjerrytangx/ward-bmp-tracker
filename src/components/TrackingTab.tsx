import { useEffect, useMemo, useRef } from 'react';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { CheckCircle2, Gift, MinusCircle, Trash2 } from 'lucide-react';
import type { PatientPlan, PatientStats } from '../types/bmp';
import { getLocalDateStr } from '../utils/helpers';

Chart.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
  Tooltip,
  LineController,
  BarController
);

interface TrackingTabProps {
  patient: PatientPlan;
  stats: PatientStats;
  trackingDays: 7 | 14 | 30;
  onSetTrackingDays: (days: 7 | 14 | 30) => void;
  onDeleteLog: (patientId: string, logId: string) => void;
}

export function TrackingTab({
  patient,
  stats,
  trackingDays,
  onSetTrackingDays,
  onDeleteLog,
}: TrackingTabProps) {
  const trendCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const missionCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const { dateLabels, dailyEarnedMap, missionEntries, avgDaily, sortedLogs } = useMemo(() => {
    const labels: string[] = [];
    const earnedMap: Record<string, number> = {};
    for (let i = trackingDays - 1; i >= 0; i--) {
      const dStr = getLocalDateStr(-i);
      labels.push(dStr);
      earnedMap[dStr] = 0;
    }

    const mMap: Record<string, { title: string; count: number; isNeg: boolean }> = {};
    patient.missions.forEach((m) => {
      mMap[m.id] = { title: m.title, count: 0, isNeg: m.points < 0 };
    });

    let periodEarnedTotal = 0;
    patient.logs.forEach((log) => {
      if (log.type === 'mission') {
        if (Object.prototype.hasOwnProperty.call(earnedMap, log.date) && log.points > 0) {
          earnedMap[log.date] += Number(log.points);
          periodEarnedTotal += Number(log.points);
        }
        if (Object.prototype.hasOwnProperty.call(earnedMap, log.date) && mMap[log.refId]) {
          mMap[log.refId].count += 1;
        }
      }
    });

    const sorted = [...patient.logs].sort(
      (a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)
    );

    return {
      dateLabels: labels,
      dailyEarnedMap: earnedMap,
      missionEntries: Object.values(mMap),
      avgDaily: (periodEarnedTotal / trackingDays).toFixed(1),
      sortedLogs: sorted,
    };
  }, [patient.logs, patient.missions, trackingDays]);

  useEffect(() => {
    const trendCanvas = trendCanvasRef.current;
    const missionCanvas = missionCanvasRef.current;
    if (!trendCanvas || !missionCanvas) return;

    const shortLabels = dateLabels.map((d) => d.slice(5));
    const trendData = dateLabels.map((d) => dailyEarnedMap[d]);

    const trendChart = new Chart(trendCanvas, {
      type: 'line',
      data: {
        labels: shortLabels,
        datasets: [
          {
            label: '獲得積分',
            data: trendData,
            borderColor: '#0d9488',
            backgroundColor: 'rgba(20, 184, 166, 0.15)',
            borderWidth: 2.5,
            fill: true,
            tension: 0.35,
            pointBackgroundColor: '#0d9488',
            pointRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#f1f5f9' } },
          x: { grid: { display: false } },
        },
      },
    });

    const missionChart = new Chart(missionCanvas, {
      type: 'bar',
      data: {
        labels: missionEntries.map((m) =>
          m.title.length > 14 ? `${m.title.slice(0, 14)}…` : m.title
        ),
        datasets: [
          {
            label: '記錄次數',
            data: missionEntries.map((m) => m.count),
            backgroundColor: missionEntries.map((m) => (m.isNeg ? '#f43f5e' : '#14b8a6')),
            borderRadius: 6,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#f1f5f9' } },
          y: { grid: { display: false } },
        },
      },
    });

    return () => {
      trendChart.destroy();
      missionChart.destroy();
    };
  }, [dateLabels, dailyEarnedMap, missionEntries]);

  return (
    <div>
      {/* Period Selector & KPIs */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="text-base font-bold text-slate-800">臨床表現數據總覽 (Clinical KPIs)</h3>
        <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
          {([7, 14, 30] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onSetTrackingDays(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                trackingDays === d
                  ? 'bg-white text-slate-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              過去 {d} 日
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">累計總獲得積分</div>
          <div className="text-2xl font-bold text-clinical-700 mt-1">{stats.totalEarned}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">現有可用結餘</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{stats.balance}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">過去 {trackingDays} 日日均得分</div>
          <div className="text-2xl font-bold text-indigo-600 mt-1">{avgDaily}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">已兌換獎勵次數</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">
            {stats.rewardsRedeemedCount}
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <h4 className="text-sm font-bold text-slate-800 mb-3">
            每日獲得積分趨勢 (Daily Points Trend)
          </h4>
          <div className="relative h-64 w-full">
            <canvas ref={trendCanvasRef} />
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <h4 className="text-sm font-bold text-slate-800 mb-3">
            各項任務完成次數分佈 (過去 {trackingDays} 日)
          </h4>
          <div className="relative h-64 w-full">
            <canvas ref={missionCanvasRef} />
          </div>
        </div>
      </div>

      {/* Chronological Activity & Redemption Log */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h4 className="text-sm font-bold text-slate-800">
            詳細評分與兌換紀錄 (Activity Log • 共 {sortedLogs.length} 筆)
          </h4>
        </div>
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          {sortedLogs.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">暫無評分或兌換紀錄。</p>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 text-xs text-slate-500 sticky top-0">
                <tr>
                  <th className="py-3 px-4 font-semibold">日期 / 更次</th>
                  <th className="py-3 px-4 font-semibold">項目 (任務 / 獎勵)</th>
                  <th className="py-3 px-4 font-semibold">客觀備註</th>
                  <th className="py-3 px-4 font-semibold text-right">分數變動</th>
                  <th className="py-3 px-4 font-semibold text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {sortedLogs.map((log) => {
                  const isRedeem = log.type === 'redemption';
                  const isPos = log.points > 0;
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-600">
                        <div className="font-semibold text-slate-700">{log.date}</div>
                        <div className="text-slate-400">更次: {log.shift}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium ${
                            isRedeem ? 'text-amber-700' : 'text-slate-800'
                          }`}
                        >
                          {isRedeem ? (
                            <Gift className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          ) : isPos ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-clinical-500 shrink-0" />
                          ) : (
                            <MinusCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          )}
                          <span>{log.title}</span>
                        </span>
                      </td>
                      <td
                        className="py-3 px-4 text-xs text-slate-500 max-w-xs truncate"
                        title={log.note}
                      >
                        {log.note || '—'}
                      </td>
                      <td
                        className={`py-3 px-4 text-right whitespace-nowrap font-bold ${
                          isPos
                            ? 'text-clinical-600'
                            : isRedeem
                              ? 'text-amber-600'
                              : 'text-rose-600'
                        }`}
                      >
                        {isPos ? `+${log.points}` : log.points}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onDeleteLog(patient.id, log.id)}
                          title="撤銷此紀錄 (Undo)"
                          className="text-slate-400 hover:text-rose-600 p-2 rounded-lg hover:bg-rose-50 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
