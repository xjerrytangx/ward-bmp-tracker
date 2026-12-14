export type WardZone = 'K2 (女童病房)' | 'L2 (男童病房)';

export type AgeGroup = '兒童 (6-12歲)' | '青少年 (13-17歲)';

export type MissionFrequency = 'shift' | 'hourly' | 'daily' | 'session' | 'prn';

export type CueColorId = 'teal' | 'sky' | 'amber' | 'indigo' | 'emerald' | 'rose';

export type ShiftId = 'A' | 'P' | 'N' | 'S';

export type IdleLockMinutes = 0 | 3 | 5 | 10;

export interface Mission {
  id: string;
  cue: string;
  color: CueColorId;
  title: string;
  criteria: string;
  points: number;
  frequency: MissionFrequency;
}

export interface Reward {
  id: string;
  name: string;
  cost: number;
  icon: string;
  desc: string;
}

export type ActivityLogType = 'mission' | 'redemption';

export interface ActivityLog {
  id: string;
  type: ActivityLogType;
  refId: string;
  title: string;
  points: number;
  date: string; // YYYY-MM-DD local date
  shift: ShiftId;
  note: string;
  timestamp: string; // ISO string
}

export interface PatientPlan {
  id: string;
  isDemo?: boolean;
  caseCode: string;
  avatar: string;
  ageGroup: AgeGroup;
  wardZone: WardZone;
  purpose: string;
  timeframe: string;
  active: boolean;
  missions: Mission[];
  rewards: Reward[];
  logs: ActivityLog[];
}

export interface AppSettings {
  requirePin: boolean;
  staffPin: string;
  idleLockMinutes: IdleLockMinutes;
}

export interface AppState {
  schemaVersion: number;
  settings: AppSettings;
  patients: PatientPlan[];
}

export interface PatientStats {
  balance: number;
  totalEarned: number;
  rewardsRedeemedCount: number;
  todayCompletionPct: number;
  todayCompletedCount: number;
  positiveMissionCount: number;
}

export type MergeMetadataStrategy = 'keep_local' | 'adopt_imported';

export interface MatchedPatientPreview {
  localPatient: PatientPlan;
  incomingPatient: PatientPlan;
  newLogsCount: number;
  metadataDiffers: boolean;
}

export interface ImportPreviewSummary {
  totalIncoming: number;
  filteredIncoming: PatientPlan[];
  newPatients: PatientPlan[];
  matchedPatients: MatchedPatientPreview[];
  totalNewLogs: number;
  exceedsCapacity: boolean;
  maxNewAllowed: number;
  skippedForCapacity: number;
}

export interface SmartMergeResult {
  patients: PatientPlan[];
  addedCount: number;
  mergedCount: number;
  addedLogsCount: number;
  skippedForCapacityCount: number;
}

export type PrintMode = 'cue_sheet' | 'doctor_report';
export type PrintGridMode = 'none' | 'shift' | '7day';
export type ReportDaysOption = 7 | 14 | 0;

export type ToastType = 'success' | 'info' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}
