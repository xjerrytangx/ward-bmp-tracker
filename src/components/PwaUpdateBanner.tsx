import { CheckCircle2, RefreshCw, X } from 'lucide-react';

interface PwaUpdateBannerProps {
  offlineReady: boolean;
  needRefresh: boolean;
  onApplyUpdate: () => void;
  onDismiss: () => void;
}

export function PwaUpdateBanner({
  offlineReady,
  needRefresh,
  onApplyUpdate,
  onDismiss,
}: PwaUpdateBannerProps) {
  if (!offlineReady && !needRefresh) return null;

  return (
    <div
      id="pwa-update-banner"
      className="fixed bottom-5 left-5 z-40 max-w-sm bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-3 text-xs no-print"
    >
      {needRefresh ? (
        <>
          <RefreshCw className="w-4 h-4 text-clinical-400 shrink-0" />
          <div className="flex-1">
            <div className="font-bold">有新版本可用</div>
            <div className="text-slate-300">建議完成目前編輯後點擊更新</div>
          </div>
          <button
            type="button"
            onClick={onApplyUpdate}
            className="px-3 py-1.5 rounded-lg bg-clinical-500 hover:bg-clinical-600 text-white font-bold shrink-0 transition"
          >
            更新
          </button>
        </>
      ) : (
        <>
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <div className="flex-1">
            <div className="font-bold">離線快取已就緒</div>
            <div className="text-slate-300">本系統現可於無網絡環境獨立運作</div>
          </div>
        </>
      )}
      <button
        type="button"
        onClick={onDismiss}
        className="p-1 text-slate-400 hover:text-white rounded-lg"
        aria-label="關閉提示"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
