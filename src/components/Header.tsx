import {
  ClipboardCheck,
  Download,
  EyeOff,
  Printer,
  Settings,
  ShieldCheck,
  Users,
  WifiOff,
} from 'lucide-react';
import { MAX_PATIENTS } from '../constants/ward';

interface HeaderProps {
  patientCount: number;
  isOnline: boolean;
  isStandalone: boolean;
  canPromptInstall: boolean;
  onGoHome: () => void;
  onOpenWardRoundPrint: () => void;
  onOpenSettings: () => void;
  onActivatePrivacy: () => void;
  onInstallApp: () => void;
}

export function Header({
  patientCount,
  isOnline,
  isStandalone,
  canPromptInstall,
  onGoHome,
  onOpenWardRoundPrint,
  onOpenSettings,
  onActivatePrivacy,
  onInstallApp,
}: HeaderProps) {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs pt-[env(safe-area-inset-top)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand & Offline Privacy Badge */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2.5 text-left group focus:outline-none min-w-0"
          >
            <div className="w-10 h-10 rounded-xl bg-clinical-600 text-white flex items-center justify-center shadow-xs group-hover:bg-clinical-700 transition shrink-0">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div className="truncate">
              <h1 className="text-base sm:text-lg font-bold text-slate-800 leading-tight truncate">
                病房行為修正計劃系統
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="hidden sm:inline">Ward Behavioral Modification Plan</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium text-[11px]">
                  {isOnline ? (
                    <ShieldCheck className="w-3 h-3 shrink-0" />
                  ) : (
                    <WifiOff className="w-3 h-3 shrink-0" />
                  )}
                  {isOnline ? '本機離線儲存 • 零雲端上傳' : '離線運作中 • 本機儲存正常'}
                </span>
              </div>
            </div>
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Capacity Pill */}
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200">
            <Users className="w-3.5 h-3.5 text-clinical-600" />
            <span>
              {patientCount} / {MAX_PATIENTS} 個案
            </span>
          </div>

          {/* Install PWA CTA when available and not yet standalone */}
          {!isStandalone && canPromptInstall && (
            <button
              type="button"
              onClick={onInstallApp}
              title="安裝至平板 / 桌面以供永久離線使用"
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-clinical-50 hover:bg-clinical-100 text-clinical-800 border border-clinical-200 text-xs font-semibold transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>安裝離線 App</span>
            </button>
          )}

          {/* Print All Cases Ward Round Summary */}
          <button
            type="button"
            onClick={onOpenWardRoundPrint}
            title="列印全病房巡房總表 (Print Ward Round Summary)"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs sm:text-sm font-semibold transition min-h-[40px]"
          >
            <Printer className="w-4 h-4 text-clinical-600" />
            <span className="hidden md:inline">巡房總表</span>
          </button>

          {/* Settings / Backup Button */}
          <button
            type="button"
            onClick={onOpenSettings}
            title="系統設定與備份 (Settings & Backup)"
            className="p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition border border-transparent hover:border-slate-200 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Quick Privacy Blur Button */}
          <button
            type="button"
            onClick={onActivatePrivacy}
            title="即時私隱遮蔽 (快捷鍵: Esc)"
            className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs sm:text-sm font-semibold shadow-xs transition min-h-[40px]"
          >
            <EyeOff className="w-4 h-4" />
            <span className="hidden sm:inline">私隱遮蔽</span>
            <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[10px] bg-slate-700 text-slate-200 rounded">
              Esc
            </kbd>
          </button>
        </div>
      </div>
    </header>
  );
}
