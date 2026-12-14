import { useCallback, useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { ConfirmModal } from './components/ConfirmModal';
import { Dashboard } from './components/Dashboard';
import { Header } from './components/Header';
import { PatientDetail, type DetailTab } from './components/PatientDetail';
import { PatientViewOverlay } from './components/PatientViewOverlay';
import { PlanBuilderModal } from './components/PlanBuilderModal';
import { PrintCenterModal } from './components/PrintCenterModal';
import { PrivacyOverlay } from './components/PrivacyOverlay';
import { PwaUpdateBanner } from './components/PwaUpdateBanner';
import { SettingsModal } from './components/SettingsModal';
import { ToastContainer } from './components/ToastContainer';
import { WardRoundPrintModal } from './components/WardRoundPrintModal';
import { DEFAULT_SETTINGS, MAX_PATIENTS, SCHEMA_VERSION } from './constants/ward';
import { useIdleLock } from './hooks/useIdleLock';
import { usePwaStatus } from './hooks/usePwaStatus';
import { loadAppState, saveAppState, type StorageDiagnostics } from './storage/db';
import type {
  AppSettings,
  AppState,
  MergeMetadataStrategy,
  PatientPlan,
  ShiftId,
  ToastItem,
  ToastType,
  WardZone,
} from './types/bmp';
import { applySmartMerge } from './utils/backupMerge';
import { getLocalDateStr, getPatientStats, uid } from './utils/helpers';
import { exportJsonBackupFile, initNativeShell } from './utils/nativeBridge';

type ActiveModal =
  | { type: 'none' }
  | { type: 'plan_builder'; editPatientId: string | null }
  | { type: 'print_center'; patientId: string }
  | { type: 'ward_round_print' }
  | { type: 'settings' }
  | {
      type: 'confirm';
      title: string;
      message: string;
      confirmText: string;
      confirmVariant: 'danger' | 'warning';
      onConfirm: () => void;
    };

export default function App() {
  const [appState, setAppState] = useState<AppState>({
    schemaVersion: SCHEMA_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    patients: [],
  });
  const [isLoaded, setIsLoaded] = useState(false);
  const [storageDiagnostics, setStorageDiagnostics] = useState<StorageDiagnostics>({
    engine: 'indexeddb',
    persisted: false,
    migratedFromLegacy: false,
  });

  // Navigation & Filter state
  const [currentView, setCurrentView] = useState<'dashboard' | 'patient_detail'>('dashboard');
  const [activePatientId, setActivePatientId] = useState<string | null>(null);
  const [activeDetailTab, setActiveDetailTab] = useState<DetailTab>('scoring');
  const [activeWardFilter, setActiveWardFilter] = useState<WardZone | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [trackingDays, setTrackingDays] = useState<7 | 14 | 30>(7);

  // Overlays & Modals
  const [isPrivacyLocked, setIsPrivacyLocked] = useState(false);
  const [lockReason, setLockReason] = useState<string | undefined>(undefined);
  const [patientViewId, setPatientViewId] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>({ type: 'none' });
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pwa = usePwaStatus();

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = uid('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Load initial state from IndexedDB (with automatic legacy localStorage migration)
  useEffect(() => {
    void initNativeShell();
    let active = true;
    loadAppState().then(({ state, diagnostics }) => {
      if (!active) return;
      setAppState(state);
      setStorageDiagnostics(diagnostics);
      setIsLoaded(true);
      if (diagnostics.migratedFromLegacy) {
        showToast('已自動從舊版瀏覽器資料升級至 IndexedDB 離線儲存', 'info');
      }
    });
    return () => {
      active = false;
    };
  }, [showToast]);

  // Persist helper
  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setAppState((prev) => {
      const next = updater(prev);
      void saveAppState(next);
      return next;
    });
  }, []);

  // Sync body privacy-blurred class
  useEffect(() => {
    document.body.classList.toggle('privacy-blurred', isPrivacyLocked);
    return () => {
      document.body.classList.remove('privacy-blurred');
    };
  }, [isPrivacyLocked]);

  // Global Esc key shortcut for instant privacy blur
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPrivacyLocked && !patientViewId) {
        setLockReason(undefined);
        setIsPrivacyLocked(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPrivacyLocked, patientViewId]);

  // Idle auto-lock (active on staff screens only)
  useIdleLock({
    idleMinutes: appState.settings.idleLockMinutes,
    disabled: !isLoaded || isPrivacyLocked || Boolean(patientViewId),
    onIdle: () => {
      setLockReason(
        `因超過 ${appState.settings.idleLockMinutes} 分鐘未有操作，系統已自動啟動私隱保護`
      );
      setIsPrivacyLocked(true);
    },
  });

  // Navigation helpers
  const navigateToDashboard = () => {
    setCurrentView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToPatient = (patientId: string, tab: DetailTab = 'scoring') => {
    setActivePatientId(patientId);
    setActiveDetailTab(tab);
    setCurrentView('patient_detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Clinical actions
  const handleLogMission = (
    patientId: string,
    missionId: string,
    date: string,
    shift: ShiftId,
    note: string
  ) => {
    const targetPatient = appState.patients.find((p) => p.id === patientId);
    const mission = targetPatient?.missions.find((m) => m.id === missionId);
    if (!targetPatient || !mission) return;

    updateState((prev) => ({
      ...prev,
      patients: prev.patients.map((p) =>
        p.id === patientId
          ? {
              ...p,
              logs: [
                ...p.logs,
                {
                  id: uid('log'),
                  type: 'mission',
                  refId: mission.id,
                  title: mission.title,
                  points: Number(mission.points),
                  date,
                  shift,
                  note,
                  timestamp: new Date().toISOString(),
                },
              ],
            }
          : p
      ),
    }));

    showToast(
      `已記錄「${mission.title}」(${mission.points > 0 ? `+${mission.points}` : mission.points} 分)`,
      mission.points > 0 ? 'success' : 'warning'
    );
  };

  const handleRedeemReward = (
    patientId: string,
    rewardId: string,
    date: string,
    shift: ShiftId
  ) => {
    const targetPatient = appState.patients.find((p) => p.id === patientId);
    const reward = targetPatient?.rewards.find((r) => r.id === rewardId);
    if (!targetPatient || !reward) return;

    const stats = getPatientStats(targetPatient);
    if (stats.balance < reward.cost) {
      showToast('積分不足，無法兌換此獎勵', 'error');
      return;
    }

    updateState((prev) => ({
      ...prev,
      patients: prev.patients.map((p) =>
        p.id === patientId
          ? {
              ...p,
              logs: [
                ...p.logs,
                {
                  id: uid('log'),
                  type: 'redemption',
                  refId: reward.id,
                  title: `兌換獎勵：${reward.name}`,
                  points: -Number(reward.cost),
                  date,
                  shift,
                  note: '已完成獎勵兌換',
                  timestamp: new Date().toISOString(),
                },
              ],
            }
          : p
      ),
    }));

    showToast(`成功兌換「${reward.name}」(-${reward.cost} 分)`, 'success');
  };

  const handleDeleteLog = (patientId: string, logId: string) => {
    updateState((prev) => ({
      ...prev,
      patients: prev.patients.map((p) =>
        p.id === patientId ? { ...p, logs: p.logs.filter((l) => l.id !== logId) } : p
      ),
    }));
    showToast('已撤銷該筆紀錄', 'info');
  };

  const handleSavePlan = (plan: PatientPlan, isEdit: boolean) => {
    if (!isEdit && appState.patients.length >= MAX_PATIENTS) {
      showToast(`已達病房上限 (${MAX_PATIENTS} 位個案)`, 'warning');
      return;
    }

    updateState((prev) => {
      if (isEdit) {
        return {
          ...prev,
          patients: prev.patients.map((p) => (p.id === plan.id ? plan : p)),
        };
      }
      return {
        ...prev,
        patients: [...prev.patients, plan],
      };
    });

    showToast(
      isEdit ? `已更新個案「${plan.caseCode}」的計劃` : `已建立新個案「${plan.caseCode}」`,
      'success'
    );
    setActiveModal({ type: 'none' });
  };

  const handleConfirmDischarge = (patientId: string) => {
    const p = appState.patients.find((x) => x.id === patientId);
    if (!p) return;
    setActiveModal({
      type: 'confirm',
      title: `確定為「${p.caseCode}」辦理出院並徹底清除資料？`,
      message: '此操作將永久從本機刪除該個案的所有行為計劃、評分紀錄及兌換歷史，無法復原。',
      confirmText: '確認徹底清除',
      confirmVariant: 'danger',
      onConfirm: () => {
        updateState((prev) => ({
          ...prev,
          patients: prev.patients.filter((x) => x.id !== patientId),
        }));
        setActiveModal({ type: 'none' });
        navigateToDashboard();
        showToast(`已徹底清除「${p.caseCode}」的所有資料`, 'info');
      },
    });
  };

  const handleConfirmClearDemo = () => {
    setActiveModal({
      type: 'confirm',
      title: '清除所有示範資料？',
      message: '這將移除系統預載的示範個案，但會保留您自行建立的個案計劃。',
      confirmText: '清除示範資料',
      confirmVariant: 'warning',
      onConfirm: () => {
        updateState((prev) => ({
          ...prev,
          patients: prev.patients.filter((p) => !p.isDemo),
        }));
        setActiveModal({ type: 'none' });
        showToast('已清除示範資料', 'info');
      },
    });
  };

  // Security & Backup handlers
  const handleSaveSettings = (nextSettings: AppSettings) => {
    updateState((prev) => ({ ...prev, settings: nextSettings }));
    showToast('已更新安全與閒置鎖屏設定', 'success');
    setActiveModal({ type: 'none' });
  };

  const handleExportBackup = () => {
    const dataStr = JSON.stringify(appState, null, 2);
    const filename = `ward_bmp_backup_${getLocalDateStr(0)}.json`;
    void exportJsonBackupFile(dataStr, filename)
      .then((outcome) => {
        showToast(
          outcome === 'shared' ? '已開啟系統分享以儲存備份檔 (.json)' : '已下載本機備份檔案 (.json)',
          'success'
        );
      })
      .catch(() => {
        showToast('匯出備份檔案時發生錯誤', 'error');
      });
  };

  const handleImportOverwrite = (parsed: AppState) => {
    const capped = parsed.patients.slice(0, MAX_PATIENTS);
    updateState((prev) => ({
      schemaVersion: SCHEMA_VERSION,
      settings: parsed.settings || prev.settings,
      patients: capped,
    }));
    navigateToDashboard();
    showToast(`已完成覆蓋還原（共 ${capped.length} 位個案）`, 'success');
  };

  const handleImportSmartMerge = (
    parsed: AppState,
    options: { metadataStrategy: MergeMetadataStrategy; wardFilter: WardZone | 'ALL' }
  ) => {
    const result = applySmartMerge(appState.patients, parsed.patients, options);
    updateState((prev) => ({
      ...prev,
      patients: result.patients,
    }));
    navigateToDashboard();
    const parts: string[] = [];
    if (result.addedCount > 0) parts.push(`新增 ${result.addedCount} 位個案`);
    if (result.mergedCount > 0) parts.push(`合併 ${result.mergedCount} 位個案`);
    parts.push(`補入 ${result.addedLogsCount} 筆紀錄`);
    if (result.skippedForCapacityCount > 0) {
      parts.push(`略過 ${result.skippedForCapacityCount} 位超出上限個案`);
    }
    showToast(`智慧合併完成：${parts.join('、')}`, 'success');
  };

  const handleExitPatientView = () => {
    setPatientViewId(null);
    if (appState.settings.requirePin) {
      setLockReason('已退出病人視角，請輸入職員密碼返回系統');
      setIsPrivacyLocked(true);
    }
  };

  const activePatient =
    currentView === 'patient_detail'
      ? appState.patients.find((p) => p.id === activePatientId) ?? null
      : null;

  const patientViewTarget = patientViewId
    ? appState.patients.find((p) => p.id === patientViewId) ?? null
    : null;

  const editingPatient =
    activeModal.type === 'plan_builder' && activeModal.editPatientId
      ? appState.patients.find((p) => p.id === activeModal.editPatientId) ?? null
      : null;

  const printPatient =
    activeModal.type === 'print_center'
      ? appState.patients.find((p) => p.id === activeModal.patientId) ?? null
      : null;

  return (
    <>
      <div id="app-container" className="min-h-screen flex flex-col transition-all duration-200">
        <Header
          patientCount={appState.patients.length}
          isOnline={pwa.isOnline}
          isStandalone={pwa.isStandalone}
          canPromptInstall={pwa.canPromptInstall}
          onGoHome={navigateToDashboard}
          onOpenWardRoundPrint={() => setActiveModal({ type: 'ward_round_print' })}
          onOpenSettings={() => setActiveModal({ type: 'settings' })}
          onActivatePrivacy={() => {
            setLockReason(undefined);
            setIsPrivacyLocked(true);
          }}
          onInstallApp={() => {
            void pwa.triggerInstall();
          }}
        />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {!isLoaded ? (
            <div className="py-20 text-center text-sm text-slate-500">
              正在載入本機離線資料庫...
            </div>
          ) : activePatient ? (
            <PatientDetail
              patient={activePatient}
              activeTab={activeDetailTab}
              trackingDays={trackingDays}
              onBack={navigateToDashboard}
              onSwitchTab={setActiveDetailTab}
              onSetTrackingDays={setTrackingDays}
              onOpenPrintCenter={(pid) => setActiveModal({ type: 'print_center', patientId: pid })}
              onOpenPatientView={(pid) => setPatientViewId(pid)}
              onLogMission={handleLogMission}
              onRedeemReward={handleRedeemReward}
              onDeleteLog={handleDeleteLog}
              onEditPlan={(pid) => setActiveModal({ type: 'plan_builder', editPatientId: pid })}
              onConfirmDischarge={handleConfirmDischarge}
            />
          ) : (
            <Dashboard
              patients={appState.patients}
              activeWardFilter={activeWardFilter}
              searchQuery={searchQuery}
              onSetWardFilter={setActiveWardFilter}
              onSetSearchQuery={setSearchQuery}
              onOpenNewPlan={() => setActiveModal({ type: 'plan_builder', editPatientId: null })}
              onConfirmClearDemo={handleConfirmClearDemo}
              onSelectPatient={navigateToPatient}
              onOpenPatientView={(pid) => setPatientViewId(pid)}
            />
          )}
        </main>

        <footer className="bg-white border-t border-slate-200 py-4 mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <p className="flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>
                私隱提示：所有資料僅儲存於此裝置本機 (IndexedDB)。請勿輸入病人真實姓名、身份證號碼或醫院編號
                (HN)。
              </span>
            </p>
            <p>100% Offline PWA • Zero Cloud Upload</p>
          </div>
        </footer>
      </div>

      {/* Overlays */}
      {isPrivacyLocked && (
        <PrivacyOverlay
          requirePin={appState.settings.requirePin}
          expectedPin={appState.settings.staffPin}
          lockReason={lockReason}
          onUnlock={() => {
            setIsPrivacyLocked(false);
            setLockReason(undefined);
          }}
        />
      )}

      {patientViewTarget && (
        <PatientViewOverlay patient={patientViewTarget} onRequestExit={handleExitPatientView} />
      )}

      {/* Modals */}
      {activeModal.type === 'plan_builder' && (
        <PlanBuilderModal
          existingPatient={editingPatient}
          defaultAvatarIndex={appState.patients.length}
          onClose={() => setActiveModal({ type: 'none' })}
          onSave={handleSavePlan}
          onError={(msg) => showToast(msg, 'error')}
        />
      )}

      {activeModal.type === 'print_center' && printPatient && (
        <PrintCenterModal
          patient={printPatient}
          onClose={() => setActiveModal({ type: 'none' })}
        />
      )}

      {activeModal.type === 'ward_round_print' && (
        <WardRoundPrintModal
          patients={appState.patients}
          onClose={() => setActiveModal({ type: 'none' })}
        />
      )}

      {activeModal.type === 'settings' && (
        <SettingsModal
          settings={appState.settings}
          patients={appState.patients}
          storageDiagnostics={storageDiagnostics}
          pwa={pwa}
          onSaveSettings={handleSaveSettings}
          onExportBackup={handleExportBackup}
          onImportOverwrite={handleImportOverwrite}
          onImportSmartMerge={handleImportSmartMerge}
          onError={(msg) => showToast(msg, 'error')}
          onClose={() => setActiveModal({ type: 'none' })}
        />
      )}

      {activeModal.type === 'confirm' && (
        <ConfirmModal
          title={activeModal.title}
          message={activeModal.message}
          confirmText={activeModal.confirmText}
          confirmVariant={activeModal.confirmVariant}
          onConfirm={activeModal.onConfirm}
          onCancel={() => setActiveModal({ type: 'none' })}
        />
      )}

      <PwaUpdateBanner
        offlineReady={pwa.offlineReady}
        needRefresh={pwa.needRefresh}
        onApplyUpdate={() => {
          void pwa.applyUpdate();
        }}
        onDismiss={pwa.dismissBanner}
      />

      <ToastContainer toasts={toasts} />
    </>
  );
}
