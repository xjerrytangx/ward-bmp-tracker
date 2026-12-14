import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Loader2,
  Printer,
  Share2,
  Sparkles,
  Stethoscope,
  X,
} from 'lucide-react';
import { usePdfPrintExport } from '../hooks/usePdfPrintExport';
import type { PatientPlan, PrintGridMode, PrintMode, ReportDaysOption } from '../types/bmp';
import {
  formatDateTimeHK,
  getCueColorObj,
  getFrequencyLabel,
  getLocalDateStr,
  getPatientStats,
} from '../utils/helpers';

interface PrintCenterModalProps {
  patient: PatientPlan;
  onClose: () => void;
}

function PrintSvgTrendChart({
  patient,
  daysCount,
}: {
  patient: PatientPlan;
  daysCount: ReportDaysOption;
}) {
  const numDays = daysCount > 0 ? daysCount : 14;
  const labels: string[] = [];
  const values: number[] = [];

  for (let i = numDays - 1; i >= 0; i--) {
    const dStr = getLocalDateStr(-i);
    labels.push(dStr.slice(5));
    const daySum = patient.logs
      .filter((l) => l.type === 'mission' && l.date === dStr && l.points > 0)
      .reduce((acc, l) => acc + Number(l.points), 0);
    values.push(daySum);
  }

  const maxVal = Math.max(5, ...values);
  const W = 640;
  const H = 160;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 26;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;
  const stepX = values.length > 1 ? chartW / (values.length - 1) : chartW;

  const points = values.map((v, i) => ({
    x: padL + i * stepX,
    y: padT + chartH - (v / maxVal) * chartH,
    v,
    label: labels[i],
  }));

  const polylineStr = points.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');
  const areaStr = `${padL},${padT + chartH} ${polylineStr} ${padL + (points.length - 1) * stepX},${padT + chartH}`;

  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto border border-slate-200 rounded-lg bg-white"
    >
      {[0, 0.5, 1].map((ratio) => {
        const y = padT + chartH * (1 - ratio);
        const val = Math.round(maxVal * ratio);
        return (
          <g key={ratio}>
            <line
              x1={padL}
              y1={y}
              x2={W - padR}
              y2={y}
              stroke="#e2e8f0"
              strokeWidth="1"
              strokeDasharray="3,3"
            />
            <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9" fill="#64748b">
              {val}
            </text>
          </g>
        );
      })}
      <polygon points={areaStr} fill="#ccfbf1" fillOpacity="0.5" />
      <polyline
        points={polylineStr}
        fill="none"
        stroke="#0f766e"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {points.map((pt, i) => (
        <g key={`${pt.label}-${i}`}>
          <circle cx={pt.x} cy={pt.y} r="3.5" fill="#0f766e" />
          <text
            x={pt.x}
            y={pt.y - 6}
            textAnchor="middle"
            fontSize="9"
            fontWeight="bold"
            fill="#0f172a"
          >
            {pt.v}
          </text>
          {(numDays <= 7 || i % 2 === 0 || i === points.length - 1) && (
            <text x={pt.x} y={H - 8} textAnchor="middle" fontSize="9" fill="#475569">
              {pt.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

const DAYS_HEADER = ['一 Mon', '二 Tue', '三 Wed', '四 Thu', '五 Fri', '六 Sat', '日 Sun'];

export function PrintCenterModal({ patient, onClose }: PrintCenterModalProps) {
  const [mode, setMode] = useState<PrintMode>('cue_sheet');
  const [gridMode, setGridMode] = useState<PrintGridMode>('7day');
  const [reportDays, setReportDays] = useState<ReportDaysOption>(7);
  const printContentRef = useRef<HTMLDivElement | null>(null);

  const {
    iosStandalone,
    isGenerating,
    readyPdf,
    statusHint,
    errorMsg,
    clearReadyPdf,
    generateAndSharePdf,
    triggerShareReadyPdf,
  } = usePdfPrintExport();

  const stats = getPatientStats(patient);
  const nowStr = formatDateTimeHK();
  const positiveMissions = patient.missions.filter((m) => m.points > 0);

  const cutoffDate = reportDays > 0 ? getLocalDateStr(-(reportDays - 1)) : '1970-01-01';
  const periodLogs = patient.logs
    .filter((l) => l.date >= cutoffDate)
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  const periodEarned = periodLogs
    .filter((l) => l.type === 'mission' && l.points > 0)
    .reduce((s, l) => s + Number(l.points), 0);
  const periodRedeemed = Math.abs(
    periodLogs
      .filter((l) => l.type === 'redemption')
      .reduce((s, l) => s + Number(l.points), 0)
  );
  const uniqueDates = Math.max(1, new Set(periodLogs.map((l) => l.date)).size);
  const avgDaily =
    reportDays > 0 ? (periodEarned / reportDays).toFixed(1) : (periodEarned / uniqueDates).toFixed(1);
  const periodLabel =
    reportDays > 0 ? `過去 ${reportDays} 日 (Last ${reportDays} Days)` : '全部紀錄 (All Time)';

  const safeCode = patient.caseCode.replace(/[^a-zA-Z0-9_-]/g, '_');
  const pdfFilename =
    mode === 'cue_sheet'
      ? `WardBMP_VisualCue_${safeCode}_${gridMode}_${getLocalDateStr(0)}.pdf`
      : `WardBMP_Report_${safeCode}_${reportDays || 'all'}d_${getLocalDateStr(0)}.pdf`;
  const pdfShareTitle =
    mode === 'cue_sheet'
      ? `病人視覺提示卡 - ${patient.caseCode}`
      : `醫生巡房報告 - ${patient.caseCode}`;

  const handleModeChange = (nextMode: PrintMode) => {
    setMode(nextMode);
    clearReadyPdf();
  };

  const handleGridModeChange = (nextGrid: PrintGridMode) => {
    setGridMode(nextGrid);
    clearReadyPdf();
  };

  const handleReportDaysChange = (nextDays: ReportDaysOption) => {
    setReportDays(nextDays);
    clearReadyPdf();
  };

  return (
    <div
      id="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      <div
        id="modal-content"
        className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 my-auto"
      >
        {/* Controls Bar (Hidden when printing) */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleModeChange('cue_sheet')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 ${
                mode === 'cue_sheet'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              病人視覺提示卡 (Visual Cue)
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('doctor_report')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 ${
                mode === 'doctor_report'
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5" />
              醫生巡房報告 (Doctor Report)
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Offline A4 PDF Export / iOS Share & AirPrint Button (works in iOS Standalone PWA!) */}
            <button
              type="button"
              disabled={isGenerating}
              onClick={() =>
                void generateAndSharePdf(printContentRef.current, pdfFilename, pdfShareTitle)
              }
              className="px-4 py-2 rounded-xl bg-clinical-600 hover:bg-clinical-700 disabled:opacity-60 text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5 min-h-[38px]"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>正在生成 A4 PDF...</span>
                </>
              ) : iosStandalone ? (
                <>
                  <Share2 className="w-4 h-4" />
                  <span>儲存 PDF / AirPrint 列印</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>匯出 / 分享 PDF (A4)</span>
                </>
              )}
            </button>

            {/* Browser Native Print (hidden on iOS Standalone PWA where WebKit blocks window.print) */}
            {!iosStandalone && (
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold transition flex items-center gap-1.5 min-h-[38px]"
              >
                <Printer className="w-4 h-4 text-clinical-600" />
                <span>直接列印</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-Options Bar (Hidden when printing) */}
        <div className="px-5 py-2.5 bg-slate-100/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 text-xs no-print">
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'cue_sheet' ? (
              <>
                <span className="font-bold text-slate-600">紙本貼紙/打剔格 (Check-off Grid):</span>
                {(
                  [
                    { id: 'none', label: '純海報 (無格子)' },
                    { id: 'shift', label: '今日三更 (AM/PM/Night)' },
                    { id: '7day', label: '一星期七日 (Mon–Sun)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleGridModeChange(opt.id)}
                    className={`px-2.5 py-1 rounded-lg font-semibold ${
                      gridMode === opt.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </>
            ) : (
              <>
                <span className="font-bold text-slate-600">報告統計週期 (Report Period):</span>
                {(
                  [
                    { id: 7, label: '過去 7 日' },
                    { id: 14, label: '過去 14 日' },
                    { id: 0, label: '全部紀錄 (All)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleReportDaysChange(opt.id)}
                    className={`px-2.5 py-1 rounded-lg font-semibold ${
                      reportDays === opt.id
                        ? 'bg-slate-800 text-white'
                        : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </>
            )}
          </div>
          {iosStandalone && (
            <span className="text-[11px] text-slate-500">
              iOS 主畫面模式：按「儲存 PDF / AirPrint」於分享選單選「列印」或「儲存到檔案」
            </span>
          )}
        </div>

        {/* Ready PDF / Status Bar (Zero-latency tap for iOS Share Sheet & Direct Download) */}
        {(readyPdf || errorMsg) && (
          <div className="px-5 py-2.5 bg-emerald-50 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs no-print">
            {errorMsg ? (
              <span className="text-rose-700 font-semibold">{errorMsg}</span>
            ) : (
              <>
                <span className="text-emerald-800 font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{statusHint || 'A4 PDF 已準備好！'}</span>
                </span>
                {readyPdf && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void triggerShareReadyPdf(pdfShareTitle)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      開啟分享 / 列印選單
                    </button>
                    <a
                      href={readyPdf.blobUrl}
                      download={readyPdf.file.name}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      下載 PDF
                    </a>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Live A4 Print Preview Area */}
        <div
          id="print-report-content"
          ref={printContentRef}
          className="p-6 sm:p-8 overflow-y-auto bg-white flex-1"
        >
          {mode === 'cue_sheet' ? (
            <div className="space-y-5 text-slate-900">
              {/* Bedside Header */}
              <div className="flex items-center justify-between border-b-2 border-slate-800 pb-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl border-2 border-slate-800 bg-slate-50 flex items-center justify-center text-4xl">
                    {patient.avatar || '⭐'}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      MY STAR CHALLENGE BOARD • 我的星星任務卡
                    </div>
                    <h2 className="text-2xl font-black text-slate-900">{patient.caseCode}</h2>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {patient.wardZone} • 日期 Date: ________________
                    </div>
                  </div>
                </div>
                <div className="border-2 border-amber-500 bg-amber-50 rounded-2xl px-5 py-2.5 text-center">
                  <div className="text-[11px] font-bold text-amber-800">現有星星 (Stars)</div>
                  <div className="text-2xl font-black text-amber-600">⭐ {stats.balance}</div>
                </div>
              </div>

              {/* Visual Cue Mission Cards */}
              <div>
                <h3 className="text-sm font-extrabold text-slate-700 mb-3 uppercase tracking-wide">
                  我的每日任務 (My Missions)
                </h3>
                <div className="space-y-3">
                  {positiveMissions.map((m) => {
                    const cObj = getCueColorObj(m.color, false);
                    return (
                      <div
                        key={m.id}
                        className={`print-avoid-break p-3.5 rounded-2xl border-2 ${cObj.border} ${cObj.bg} flex flex-col gap-2.5`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3.5">
                            <div className="w-14 h-14 rounded-xl bg-white border border-slate-300 flex items-center justify-center text-3xl shrink-0">
                              {m.cue || '⭐'}
                            </div>
                            <div>
                              <div className="text-base font-extrabold text-slate-900">
                                {m.title}
                              </div>
                              <div className="text-xs text-slate-600 mt-0.5">
                                頻率: {getFrequencyLabel(m.frequency)}
                              </div>
                            </div>
                          </div>
                          <div className="shrink-0 px-3.5 py-1.5 rounded-xl bg-white border-2 border-amber-400 text-amber-700 font-black text-sm">
                            +{m.points} ⭐
                          </div>
                        </div>

                        {gridMode === 'shift' && (
                          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-300/60">
                            {['早更 (AM)', '午更 (PM)', '夜更 (Night)'].map((s) => (
                              <div
                                key={s}
                                className="bg-white border border-slate-400 rounded-lg h-10 flex items-center justify-between px-2.5 text-xs font-bold text-slate-500"
                              >
                                <span>{s}</span>
                                <span className="w-5 h-5 rounded border border-slate-400 inline-block" />
                              </div>
                            ))}
                          </div>
                        )}

                        {gridMode === '7day' && (
                          <div className="grid grid-cols-7 gap-1.5 pt-2 border-t border-slate-300/60">
                            {DAYS_HEADER.map((d) => (
                              <div
                                key={d}
                                className="bg-white border border-slate-400 rounded-lg py-1.5 text-center"
                              >
                                <div className="text-[10px] font-bold text-slate-500">{d}</div>
                                <div className="h-6" />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Visual Rewards Strip */}
              <div className="print-avoid-break pt-3 border-t-2 border-dashed border-slate-300">
                <h3 className="text-sm font-extrabold text-slate-700 mb-2.5 uppercase tracking-wide">
                  🎁 我的獎勵目標 (My Rewards)
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  {patient.rewards.map((r) => (
                    <div
                      key={r.id}
                      className="p-3 rounded-xl border-2 border-amber-300 bg-amber-50/50 text-center"
                    >
                      <div className="text-2xl mb-1">{r.icon || '🎁'}</div>
                      <div className="text-xs font-extrabold text-slate-800">{r.name}</div>
                      <div className="text-xs font-black text-amber-700 mt-1">{r.cost} ⭐ 兌換</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5 text-slate-900 text-xs">
              {/* Formal Clinical Header */}
              <div className="border-b-2 border-slate-900 pb-3 flex items-start justify-between">
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    CHILD &amp; ADOLESCENT PSYCHIATRIC WARD • ANONYMIZED CLINICAL REPORT
                  </div>
                  <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
                    醫生 / 巡房行為修正計劃進度報告
                  </h2>
                </div>
                <div className="text-right text-[11px] text-slate-700 leading-snug">
                  <div>
                    個案代號 Case Code:{' '}
                    <strong className="text-sm text-slate-900">{patient.caseCode}</strong>
                  </div>
                  <div>
                    病房分區 Ward: <strong>{patient.wardZone}</strong> ({patient.ageGroup})
                  </div>
                  <div>
                    報告週期 Period: <strong>{periodLabel}</strong>
                  </div>
                  <div className="text-slate-500">列印時間 Printed: {nowStr}</div>
                </div>
              </div>

              {/* Section 1: Purpose & Token Summary */}
              <div className="grid grid-cols-12 gap-3 print-avoid-break">
                <div className="col-span-7 p-3 rounded-lg border border-slate-300 bg-slate-50">
                  <div className="font-bold text-slate-600 uppercase text-[10px] mb-1">
                    1. 計劃目的 (Clinical Purpose)
                  </div>
                  <p className="text-xs text-slate-900 leading-relaxed">{patient.purpose}</p>
                </div>
                <div className="col-span-5 grid grid-cols-2 gap-2">
                  <div className="p-2 rounded-lg border border-slate-300 text-center">
                    <div className="text-[10px] text-slate-500">期內獲得 (Earned)</div>
                    <div className="text-base font-bold">+{periodEarned}</div>
                  </div>
                  <div className="p-2 rounded-lg border border-slate-300 text-center">
                    <div className="text-[10px] text-slate-500">期內兌換 (Redeemed)</div>
                    <div className="text-base font-bold">-{periodRedeemed}</div>
                  </div>
                  <div className="p-2 rounded-lg border border-slate-300 text-center">
                    <div className="text-[10px] text-slate-500">現有結餘 (Net Balance)</div>
                    <div className="text-base font-bold">{stats.balance}</div>
                  </div>
                  <div className="p-2 rounded-lg border border-slate-300 text-center">
                    <div className="text-[10px] text-slate-500">日均得分 (Avg/Day)</div>
                    <div className="text-base font-bold">{avgDaily}</div>
                  </div>
                </div>
              </div>

              {/* Section 2: Active Behavioral Missions Table */}
              <div className="print-avoid-break">
                <h3 className="font-bold text-slate-800 uppercase text-[11px] mb-1.5">
                  2. 行為任務執行統計 (Active Behavioral Missions)
                </h3>
                <table className="w-full text-left border-collapse border border-slate-300">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="p-2 border border-slate-300 w-10 text-center">提示</th>
                      <th className="p-2 border border-slate-300">行為任務 (Mission)</th>
                      <th className="p-2 border border-slate-300">評分頻率 (Frequency)</th>
                      <th className="p-2 border border-slate-300 text-center">分數</th>
                      <th className="p-2 border border-slate-300 text-center">期內記錄次數</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patient.missions.map((m) => {
                      const cnt = periodLogs.filter(
                        (l) => l.type === 'mission' && l.refId === m.id
                      ).length;
                      return (
                        <tr key={m.id}>
                          <td className="p-2 border border-slate-300 text-center text-base">
                            {m.cue || '⭐'}
                          </td>
                          <td className="p-2 border border-slate-300 font-semibold">{m.title}</td>
                          <td className="p-2 border border-slate-300">
                            {getFrequencyLabel(m.frequency)}
                          </td>
                          <td className="p-2 border border-slate-300 text-center font-bold">
                            {m.points > 0 ? `+${m.points}` : m.points}
                          </td>
                          <td className="p-2 border border-slate-300 text-center font-bold">
                            {cnt} 次
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Section 3: Vector SVG Trend Chart */}
              <div className="print-avoid-break">
                <h3 className="font-bold text-slate-800 uppercase text-[11px] mb-1.5">
                  3. 每日獲得積分趨勢圖 (Daily Score Trend - Vector)
                </h3>
                <PrintSvgTrendChart patient={patient} daysCount={reportDays} />
              </div>

              {/* Section 4: Recent Logs & Clinical Observations */}
              <div className="print-avoid-break">
                <h3 className="font-bold text-slate-800 uppercase text-[11px] mb-1.5">
                  4. 近期臨床觀察與兌換紀錄 (Recent Logs &amp; Observations • 最新 12 筆)
                </h3>
                <table className="w-full text-left border-collapse border border-slate-300 text-[11px]">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="p-1.5 border border-slate-300">日期 / 更次</th>
                      <th className="p-1.5 border border-slate-300">項目</th>
                      <th className="p-1.5 border border-slate-300">臨床備註 (Observations)</th>
                      <th className="p-1.5 border border-slate-300 text-right">分數</th>
                    </tr>
                  </thead>
                  <tbody>
                    {periodLogs.slice(0, 12).map((l) => (
                      <tr key={l.id}>
                        <td className="p-1.5 border border-slate-300 whitespace-nowrap">
                          {l.date} ({l.shift})
                        </td>
                        <td className="p-1.5 border border-slate-300 font-medium">{l.title}</td>
                        <td className="p-1.5 border border-slate-300 text-slate-600">
                          {l.note || '—'}
                        </td>
                        <td className="p-1.5 border border-slate-300 text-right font-bold">
                          {l.points > 0 ? `+${l.points}` : l.points}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Section 5: Doctor / MDT Review Notes & Signature */}
              <div className="print-avoid-break border border-slate-400 rounded-lg p-3.5">
                <h3 className="font-bold text-slate-800 uppercase text-[11px] mb-2">
                  5. 醫生 / 跨專業團隊巡房檢討記錄 (Doctor / MDT Review Notes)
                </h3>
                <div className="space-y-5 mt-3">
                  <div className="border-b border-dotted border-slate-400 h-4" />
                  <div className="border-b border-dotted border-slate-400 h-4" />
                  <div className="border-b border-dotted border-slate-400 h-4" />
                </div>
                <div className="grid grid-cols-3 gap-6 mt-6 pt-2 text-[11px] text-slate-700">
                  <div>醫生/職員簽署 Signature: ________________</div>
                  <div>姓名/職級 Name/Rank: ________________</div>
                  <div>日期 Date: ________________</div>
                </div>
              </div>

              {/* Confidential Footer */}
              <div className="text-[10px] text-slate-500 pt-2 border-t border-slate-300 flex justify-between font-semibold">
                <span>CONFIDENTIAL - ANONYMIZED RECORD (不含個人識別資料)</span>
                <span>Ward Behavioral Modification Plan System</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
