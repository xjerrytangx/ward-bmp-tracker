import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Database,
  Download,
  GitMerge,
  HardDrive,
  KeyRound,
  RefreshCw,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import { IDLE_LOCK_OPTIONS, MAX_PATIENTS, WARD_ZONES } from '../constants/ward';
import type { PwaStatus } from '../hooks/usePwaStatus';
import type { StorageDiagnostics } from '../storage/db';
import type {
  AppSettings,
  AppState,
  IdleLockMinutes,
  MergeMetadataStrategy,
  PatientPlan,
  WardZone,
} from '../types/bmp';
import { analyzeImportPreview, parseBackupPayload } from '../utils/backupMerge';

interface SettingsModalProps {
  settings: AppSettings;
  patients: PatientPlan[];
  storageDiagnostics: StorageDiagnostics;
  pwa: PwaStatus;
  onSaveSettings: (nextSettings: AppSettings) => void;
  onExportBackup: () => void;
  onImportOverwrite: (parsed: AppState) => void;
  onImportSmartMerge: (
    parsed: AppState,
    options: { metadataStrategy: MergeMetadataStrategy; wardFilter: WardZone | 'ALL' }
  ) => void;
  onError: (msg: string) => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  patients,
  storageDiagnostics,
  pwa,
  onSaveSettings,
  onExportBackup,
  onImportOverwrite,
  onImportSmartMerge,
  onError,
  onClose,
}: SettingsModalProps) {
  const [requirePin, setRequirePin] = useState(settings.requirePin);
  const [staffPin, setStaffPin] = useState(settings.staffPin);
  const [idleLockMinutes, setIdleLockMinutes] = useState<IdleLockMinutes>(
    settings.idleLockMinutes
  );

  // Import staging & smart merge state
  const [stagedBackup, setStagedBackup] = useState<AppState | null>(null);
  const [stagedFileName, setStagedFileName] = useState<string>('');
  const [importMode, setImportMode] = useState<'merge' | 'overwrite'>('merge');
  const [wardFilter, setWardFilter] = useState<WardZone | 'ALL'>('ALL');
  const [metadataStrategy, setMetadataStrategy] =
    useState<MergeMetadataStrategy>('keep_local');

  const mergePreview = useMemo(() => {
    if (!stagedBackup) return null;
    return analyzeImportPreview(patients, stagedBackup.patients, wardFilter);
  }, [patients, stagedBackup, wardFilter]);

  const hasAnyMetadataDiff = Boolean(
    mergePreview?.matchedPatients.some((m) => m.metadataDiffers)
  );

  const handleSaveSecurity = () => {
    const trimmedPin = staffPin.trim();
    if (requirePin && !/^\d{4}$/.test(trimmedPin)) {
      onError('請輸入 4 位數字密碼');
      return;
    }
    onSaveSettings({
      requirePin,
      staffPin: /^\d{4}$/.test(trimmedPin) ? trimmedPin : '0000',
      idleLockMinutes,
    });
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = String(e.target?.result ?? '');
        const parsed = parseBackupPayload(text);
        setStagedBackup(parsed);
        setStagedFileName(file.name);
        setImportMode('merge');
        setWardFilter('ALL');
        setMetadataStrategy('keep_local');
      } catch (err) {
        onError(err instanceof Error ? err.message : '無法讀取該 JSON 檔案');
      }
    };
    reader.readAsText(file);
  };

  const handleExecuteImport = () => {
    if (!stagedBackup) return;
    if (importMode === 'overwrite') {
      onImportOverwrite(stagedBackup);
    } else {
      onImportSmartMerge(stagedBackup, { metadataStrategy, wardFilter });
    }
    setStagedBackup(null);
    onClose();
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
        className="bg-white rounded-2xl shadow-xl w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 my-auto"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <h3 className="text-base font-bold text-slate-800">
            系統設定與本機備份 (Settings &amp; Backup)
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto">
          {/* 1. Privacy PIN & Idle Auto-Lock */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-clinical-600" />
              私隱遮蔽、密碼與閒置鎖屏 (Privacy &amp; Idle Lock)
            </h4>

            <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-700">啟用 4 位數字密碼解鎖</div>
                <div className="text-xs text-slate-500">
                  解除私隱遮蔽或退出「病人視角」時需輸入密碼
                </div>
              </div>
              <input
                type="checkbox"
                checked={requirePin}
                onChange={(e) => setRequirePin(e.target.checked)}
                className="w-5 h-5 accent-clinical-600 rounded shrink-0"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  自訂 4 位職員密碼 (預設 0000)
                </label>
                <input
                  type="text"
                  maxLength={4}
                  inputMode="numeric"
                  value={staffPin}
                  onChange={(e) => setStaffPin(e.target.value)}
                  className="w-36 px-3 py-2 rounded-xl border border-slate-300 text-center font-bold tracking-widest outline-none focus:ring-2 focus:ring-clinical-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-clinical-600" />
                  閒置自動啟動私隱遮蔽
                </label>
                <select
                  value={idleLockMinutes}
                  onChange={(e) =>
                    setIdleLockMinutes(Number(e.target.value) as IdleLockMinutes)
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-medium outline-none focus:ring-2 focus:ring-clinical-500"
                >
                  {IDLE_LOCK_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveSecurity}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold transition"
            >
              儲存安全與鎖屏設定
            </button>
          </div>

          <hr className="border-slate-200" />

          {/* 2. Local JSON Export & Smart Merge Import */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Database className="w-4 h-4 text-clinical-600" />
                更次交接本機備份與合併 (Backup &amp; Smart Merge)
              </h4>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                <HardDrive className="w-3 h-3" />
                {storageDiagnostics.engine === 'indexeddb' ? 'IndexedDB' : 'LocalStorage'}
                {storageDiagnostics.persisted ? ' • 持久化' : ''}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              所有資料僅存於此裝置本機。支援匯出 JSON 備份，並可選擇「按個案/病房合併匯入」(例如合併
              K2 與 L2 平板資料出巡房總表) 或「整機覆蓋還原」，同時相容舊版單檔 HTML 備份。
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onExportBackup}
                className="py-2.5 px-3 rounded-xl bg-clinical-50 hover:bg-clinical-100 text-clinical-800 border border-clinical-200 text-xs font-bold transition flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                匯出備份 (.json)
              </button>
              <label className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer">
                <Upload className="w-4 h-4" />
                選擇匯入檔 (.json)
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {/* Interactive Import Preview Panel */}
            {stagedBackup && mergePreview && (
              <div className="mt-3 p-4 rounded-xl bg-slate-50 border-2 border-clinical-200 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-clinical-800 flex items-center gap-1.5">
                      <GitMerge className="w-4 h-4" />
                      匯入預覽：{stagedFileName}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      檔案內含共 {stagedBackup.patients.length} 位個案
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStagedBackup(null)}
                    className="text-xs text-slate-400 hover:text-slate-700"
                  >
                    取消
                  </button>
                </div>

                {/* Mode Tabs: Smart Merge vs Overwrite */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setImportMode('merge')}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      importMode === 'merge'
                        ? 'border-clinical-600 bg-clinical-50 text-clinical-900'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <div className="text-xs font-bold">按個案／病房合併 (推薦)</div>
                    <div className="text-[11px] opacity-80 mt-0.5">
                      自動按紀錄 ID 合併，不遺漏雙方評分
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('overwrite')}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      importMode === 'overwrite'
                        ? 'border-rose-500 bg-rose-50 text-rose-900'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <div className="text-xs font-bold">整機覆蓋還原</div>
                    <div className="text-[11px] opacity-80 mt-0.5">
                      以備份檔完全取代本機現有個案
                    </div>
                  </button>
                </div>

                {importMode === 'merge' ? (
                  <div className="space-y-3">
                    {/* Optional Ward Filter for Merge */}
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-semibold text-slate-600">匯入範圍：</span>
                      <button
                        type="button"
                        onClick={() => setWardFilter('ALL')}
                        className={`px-2.5 py-1 rounded-lg font-semibold ${
                          wardFilter === 'ALL'
                            ? 'bg-slate-800 text-white'
                            : 'bg-white border border-slate-200 text-slate-600'
                        }`}
                      >
                        全部病房 ({stagedBackup.patients.length})
                      </button>
                      {WARD_ZONES.map((z) => {
                        const cnt = stagedBackup.patients.filter((p) => p.wardZone === z).length;
                        return (
                          <button
                            key={z}
                            type="button"
                            onClick={() => setWardFilter(z)}
                            className={`px-2.5 py-1 rounded-lg font-semibold ${
                              wardFilter === z
                                ? 'bg-clinical-600 text-white'
                                : 'bg-white border border-slate-200 text-slate-600'
                            }`}
                          >
                            {z} ({cnt})
                          </button>
                        );
                      })}
                    </div>

                    {/* Preview Summary Metrics */}
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-white rounded-lg border border-slate-200 p-2">
                        <div className="text-[10px] text-slate-500">新增個案</div>
                        <div className="text-base font-bold text-clinical-700">
                          +{Math.min(mergePreview.newPatients.length, mergePreview.maxNewAllowed)}
                        </div>
                      </div>
                      <div className="bg-white rounded-lg border border-slate-200 p-2">
                        <div className="text-[10px] text-slate-500">合併現有個案</div>
                        <div className="text-base font-bold text-indigo-600">
                          {mergePreview.matchedPatients.length}
                        </div>
                      </div>
                      <div className="bg-white rounded-lg border border-slate-200 p-2">
                        <div className="text-[10px] text-slate-500">新增評分/兌換紀錄</div>
                        <div className="text-base font-bold text-emerald-600">
                          +{mergePreview.totalNewLogs}
                        </div>
                      </div>
                    </div>

                    {mergePreview.exceedsCapacity && (
                      <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          本機上限為 {MAX_PATIENTS} 位個案，超出的 {mergePreview.skippedForCapacity}{' '}
                          位新個案將略過，現有個案的日誌仍會完整合併。
                        </span>
                      </div>
                    )}

                    {/* Matched Case Plan Metadata Strategy */}
                    {mergePreview.matchedPatients.length > 0 && (
                      <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-2">
                        <div className="text-xs font-bold text-slate-700">
                          重疊個案處理方式（雙方評分日誌一律自動合併不遺漏）：
                        </div>
                        {hasAnyMetadataDiff ? (
                          <div className="space-y-1.5 text-xs">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="radio"
                                name="metaStrategy"
                                checked={metadataStrategy === 'keep_local'}
                                onChange={() => setMetadataStrategy('keep_local')}
                                className="accent-clinical-600"
                              />
                              <span>保留本機的任務／獎勵設定（只補入匯入檔的新評分紀錄）</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="radio"
                                name="metaStrategy"
                                checked={metadataStrategy === 'adopt_imported'}
                                onChange={() => setMetadataStrategy('adopt_imported')}
                                className="accent-clinical-600"
                              />
                              <span>採用匯入檔的最新任務／獎勵設定（同時保留雙方全部紀錄）</span>
                            </label>
                          </div>
                        ) : (
                          <p className="text-[11px] text-emerald-700 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            重疊個案的計劃內容完全一致，將直接安全合併新紀錄。
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      覆蓋還原將會取代本機現有的 {patients.length} 位個案，載入備份檔內的{' '}
                      {Math.min(stagedBackup.patients.length, MAX_PATIENTS)} 位個案。
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleExecuteImport}
                  className={`w-full py-2.5 rounded-xl text-white text-xs font-bold transition ${
                    importMode === 'overwrite'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-clinical-600 hover:bg-clinical-700'
                  }`}
                >
                  {importMode === 'overwrite'
                    ? '確認覆蓋還原'
                    : '確認執行智慧合併匯入'}
                </button>
              </div>
            )}
          </div>

          <hr className="border-slate-200" />

          {/* 3. Offline PWA Status & Tablet Install Guide */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-clinical-600" />
              離線安裝與平板使用指引 (Offline PWA)
            </h4>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700">運作模式：</span>
                <span className="font-bold text-emerald-700">
                  {pwa.isStandalone ? '已安裝獨立 App 模式 (Standalone)' : '瀏覽器模式'}
                </span>
              </div>
              {!pwa.isStandalone && pwa.canPromptInstall && (
                <button
                  type="button"
                  onClick={() => void pwa.triggerInstall()}
                  className="w-full py-2 rounded-lg bg-clinical-600 hover:bg-clinical-700 text-white font-bold transition flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  立即安裝至裝置主畫面
                </button>
              )}
              {!pwa.isStandalone && (
                <div className="pt-1 leading-relaxed text-[11px] text-slate-500">
                  <strong className="text-slate-700">iPad / iPhone (Safari) 離線安裝步驟：</strong>
                  點擊瀏覽器工具列的「分享」圖示 → 選擇「加入主畫面 (Add to Home Screen)」→
                  完成後從主畫面開啟即可 100% 無網絡獨立運作。
                </div>
              )}
              {pwa.needRefresh && (
                <button
                  type="button"
                  onClick={() => void pwa.applyUpdate()}
                  className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  發現新版本，點擊重新載入更新
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
