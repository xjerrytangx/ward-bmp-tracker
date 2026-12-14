import { useRef } from 'react';
import { CheckCircle2, Download, Loader2, Printer, Share2, X } from 'lucide-react';
import { usePdfPrintExport } from '../hooks/usePdfPrintExport';
import type { PatientPlan } from '../types/bmp';
import { formatDateTimeHK, getLocalDateStr, getPatientStats } from '../utils/helpers';

interface WardRoundPrintModalProps {
  patients: PatientPlan[];
  onClose: () => void;
}

export function WardRoundPrintModal({ patients, onClose }: WardRoundPrintModalProps) {
  const printContentRef = useRef<HTMLDivElement | null>(null);
  const {
    iosStandalone,
    isGenerating,
    readyPdf,
    statusHint,
    errorMsg,
    generateAndSharePdf,
    triggerShareReadyPdf,
  } = usePdfPrintExport();

  const nowStr = formatDateTimeHK();
  const cutoff7 = getLocalDateStr(-6);
  const pdfFilename = `WardBMP_WardRoundSummary_${getLocalDateStr(0)}.pdf`;
  const pdfShareTitle = `全病房巡房總表 (${getLocalDateStr(0)})`;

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
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 no-print">
          <h3 className="text-base font-bold text-slate-800">
            全病房巡房總表 (Ward Round Summary - All Cases)
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isGenerating}
              onClick={() =>
                void generateAndSharePdf(printContentRef.current, pdfFilename, pdfShareTitle)
              }
              className="px-4 py-2 rounded-xl bg-clinical-600 hover:bg-clinical-700 disabled:opacity-60 text-white text-xs font-bold transition flex items-center gap-1.5 min-h-[38px]"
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

        <div
          id="print-report-content"
          ref={printContentRef}
          className="p-6 sm:p-8 overflow-y-auto bg-white text-slate-900 text-xs flex-1"
        >
          <div className="border-b-2 border-slate-900 pb-3 mb-4 flex items-end justify-between">
            <div>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                ANONYMIZED WARD ROUND SUMMARY
              </div>
              <h2 className="text-xl font-extrabold mt-0.5">
                病房行為修正計劃巡房總表 (共 {patients.length} 位個案)
              </h2>
            </div>
            <div className="text-right text-[11px] text-slate-600">列印時間: {nowStr}</div>
          </div>

          <table className="w-full text-left border-collapse border border-slate-300 text-[11px]">
            <thead className="bg-slate-100">
              <tr>
                <th className="p-2 border border-slate-300">代號 / 病房</th>
                <th className="p-2 border border-slate-300">計劃目的 (Purpose)</th>
                <th className="p-2 border border-slate-300 text-center">近7日得分</th>
                <th className="p-2 border border-slate-300 text-center">現有結餘</th>
                <th className="p-2 border border-slate-300">最新臨床備註 (Latest Note)</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((p) => {
                const stats = getPatientStats(p);
                const earned7 = p.logs
                  .filter((l) => l.type === 'mission' && l.date >= cutoff7 && l.points > 0)
                  .reduce((s, l) => s + Number(l.points), 0);
                const latestLog = [...p.logs]
                  .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
                  .find((l) => l.note && l.note.trim());

                return (
                  <tr key={p.id}>
                    <td className="p-2 border border-slate-300 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{p.caseCode}</div>
                      <div className="text-[10px] text-slate-500">{p.wardZone}</div>
                    </td>
                    <td className="p-2 border border-slate-300 max-w-xs">{p.purpose}</td>
                    <td className="p-2 border border-slate-300 text-center font-bold">
                      +{earned7}
                    </td>
                    <td className="p-2 border border-slate-300 text-center font-bold">
                      {stats.balance}
                    </td>
                    <td className="p-2 border border-slate-300 text-slate-600">
                      {latestLog ? `${latestLog.date}: ${latestLog.note}` : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="text-[10px] text-slate-500 pt-3 mt-4 border-t border-slate-300 flex justify-between font-semibold">
            <span>CONFIDENTIAL - ANONYMIZED RECORD (不含個人識別資料)</span>
            <span>Local Offline Ward BMP System (PWA)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
