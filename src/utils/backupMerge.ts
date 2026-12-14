import {
  DEFAULT_SETTINGS,
  IDLE_LOCK_OPTIONS,
  MAX_PATIENTS,
  SCHEMA_VERSION,
} from '../constants/ward';
import type {
  ActivityLog,
  AppSettings,
  AppState,
  CueColorId,
  IdleLockMinutes,
  ImportPreviewSummary,
  MatchedPatientPreview,
  MergeMetadataStrategy,
  Mission,
  MissionFrequency,
  PatientPlan,
  Reward,
  ShiftId,
  SmartMergeResult,
  WardZone,
} from '../types/bmp';
import {
  getLocalDateStr,
  normalizeAgeGroup,
  normalizeWardZone,
  uid,
} from './helpers';

const VALID_FREQUENCIES: MissionFrequency[] = ['shift', 'hourly', 'daily', 'session', 'prn'];
const VALID_COLORS: CueColorId[] = ['teal', 'sky', 'amber', 'indigo', 'emerald', 'rose'];
const VALID_SHIFTS: ShiftId[] = ['A', 'P', 'N', 'S'];
const VALID_IDLE_MINUTES = new Set<number>(IDLE_LOCK_OPTIONS.map((o) => o.value));

export function normalizeSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  const requirePin = Boolean(obj.requirePin);
  const staffPin =
    typeof obj.staffPin === 'string' && /^\d{4}$/.test(obj.staffPin.trim())
      ? obj.staffPin.trim()
      : DEFAULT_SETTINGS.staffPin;
  const idleRaw = Number(obj.idleLockMinutes);
  const idleLockMinutes = (
    VALID_IDLE_MINUTES.has(idleRaw) ? idleRaw : DEFAULT_SETTINGS.idleLockMinutes
  ) as IdleLockMinutes;

  return { requirePin, staffPin, idleLockMinutes };
}

function normalizeMission(raw: unknown): Mission | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  if (!title) return null;
  const points = Number(obj.points);
  const safePoints = Number.isFinite(points) ? points : 1;
  const freqRaw = String(obj.frequency ?? 'shift') as MissionFrequency;
  const frequency = VALID_FREQUENCIES.includes(freqRaw) ? freqRaw : 'shift';
  const colorRaw = String(obj.color ?? (safePoints < 0 ? 'rose' : 'teal')) as CueColorId;
  const color = VALID_COLORS.includes(colorRaw) ? colorRaw : safePoints < 0 ? 'rose' : 'teal';

  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : uid('m'),
    cue: typeof obj.cue === 'string' && obj.cue ? obj.cue : safePoints < 0 ? '⚠️' : '⭐',
    color,
    title,
    criteria: typeof obj.criteria === 'string' ? obj.criteria : '',
    points: safePoints,
    frequency,
  };
}

function normalizeReward(raw: unknown): Reward | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (!name) return null;
  const cost = Math.max(1, Number(obj.cost) || 1);

  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : uid('r'),
    name,
    cost,
    icon: typeof obj.icon === 'string' && obj.icon ? obj.icon : '🎁',
    desc: typeof obj.desc === 'string' ? obj.desc : '',
  };
}

function normalizeLog(raw: unknown): ActivityLog | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const type = obj.type === 'redemption' ? 'redemption' : 'mission';
  const points = Number(obj.points);
  if (!Number.isFinite(points)) return null;
  const shiftRaw = String(obj.shift ?? 'A') as ShiftId;
  const shift = VALID_SHIFTS.includes(shiftRaw) ? shiftRaw : 'A';
  const date =
    typeof obj.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.date)
      ? obj.date
      : getLocalDateStr(0);
  const timestamp =
    typeof obj.timestamp === 'string' && !Number.isNaN(Date.parse(obj.timestamp))
      ? obj.timestamp
      : new Date().toISOString();

  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : uid('log'),
    type,
    refId: typeof obj.refId === 'string' ? obj.refId : '',
    title: typeof obj.title === 'string' ? obj.title : '',
    points,
    date,
    shift,
    note: typeof obj.note === 'string' ? obj.note : '',
    timestamp,
  };
}

export function normalizePatient(raw: unknown): PatientPlan | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const caseCode = typeof obj.caseCode === 'string' ? obj.caseCode.trim() : '';
  if (!caseCode) return null;

  const missions = Array.isArray(obj.missions)
    ? obj.missions.map(normalizeMission).filter((m): m is Mission => m !== null)
    : [];
  const rewards = Array.isArray(obj.rewards)
    ? obj.rewards.map(normalizeReward).filter((r): r is Reward => r !== null)
    : [];
  const logs = Array.isArray(obj.logs)
    ? obj.logs.map(normalizeLog).filter((l): l is ActivityLog => l !== null)
    : [];

  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : uid('pt'),
    isDemo: Boolean(obj.isDemo),
    caseCode,
    avatar: typeof obj.avatar === 'string' && obj.avatar ? obj.avatar : '⭐',
    ageGroup: normalizeAgeGroup(typeof obj.ageGroup === 'string' ? obj.ageGroup : undefined),
    wardZone: normalizeWardZone(
      typeof obj.wardZone === 'string' ? obj.wardZone : undefined,
      caseCode
    ),
    purpose: typeof obj.purpose === 'string' ? obj.purpose : '',
    timeframe: typeof obj.timeframe === 'string' ? obj.timeframe : '',
    active: obj.active === undefined ? true : Boolean(obj.active),
    missions,
    rewards,
    logs,
  };
}

export function parseBackupPayload(rawJson: string): AppState {
  const parsed = JSON.parse(rawJson) as unknown;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('備份檔案格式無效（非 JSON 物件）');
  }
  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.patients)) {
    throw new Error('備份檔案缺少個案資料陣列 (patients)');
  }

  const patients = obj.patients
    .map(normalizePatient)
    .filter((p): p is PatientPlan => p !== null);

  return {
    schemaVersion: SCHEMA_VERSION,
    settings: normalizeSettings(obj.settings),
    patients,
  };
}

function findMatchingPatientIndex(
  localPatients: PatientPlan[],
  incoming: PatientPlan
): number {
  const byId = localPatients.findIndex((p) => p.id === incoming.id);
  if (byId !== -1) return byId;

  const targetCode = incoming.caseCode.trim().toLowerCase();
  return localPatients.findIndex(
    (p) =>
      p.caseCode.trim().toLowerCase() === targetCode &&
      p.wardZone === incoming.wardZone
  );
}

function mergeLogsById(localLogs: ActivityLog[], incomingLogs: ActivityLog[]): {
  merged: ActivityLog[];
  addedCount: number;
} {
  const seenIds = new Set(localLogs.map((l) => l.id));
  const merged = [...localLogs];
  let addedCount = 0;

  for (const log of incomingLogs) {
    if (!seenIds.has(log.id)) {
      seenIds.add(log.id);
      merged.push(log);
      addedCount += 1;
    }
  }

  merged.sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  return { merged, addedCount };
}

function hasMetadataDifference(localP: PatientPlan, incomingP: PatientPlan): boolean {
  const stripLogs = (p: PatientPlan) => ({
    caseCode: p.caseCode,
    avatar: p.avatar,
    ageGroup: p.ageGroup,
    wardZone: p.wardZone,
    purpose: p.purpose,
    timeframe: p.timeframe,
    missions: p.missions,
    rewards: p.rewards,
  });
  return JSON.stringify(stripLogs(localP)) !== JSON.stringify(stripLogs(incomingP));
}

export function analyzeImportPreview(
  currentPatients: PatientPlan[],
  incomingPatients: PatientPlan[],
  wardFilter: WardZone | 'ALL' = 'ALL'
): ImportPreviewSummary {
  const filteredIncoming =
    wardFilter === 'ALL'
      ? incomingPatients
      : incomingPatients.filter((p) => p.wardZone === wardFilter);

  const newPatients: PatientPlan[] = [];
  const matchedPatients: MatchedPatientPreview[] = [];
  let totalNewLogs = 0;

  for (const incoming of filteredIncoming) {
    const matchIdx = findMatchingPatientIndex(currentPatients, incoming);
    if (matchIdx === -1) {
      newPatients.push(incoming);
      totalNewLogs += incoming.logs.length;
    } else {
      const localPatient = currentPatients[matchIdx];
      const { addedCount } = mergeLogsById(localPatient.logs, incoming.logs);
      matchedPatients.push({
        localPatient,
        incomingPatient: incoming,
        newLogsCount: addedCount,
        metadataDiffers: hasMetadataDifference(localPatient, incoming),
      });
      totalNewLogs += addedCount;
    }
  }

  const maxNewAllowed = Math.max(0, MAX_PATIENTS - currentPatients.length);
  const skippedForCapacity = Math.max(0, newPatients.length - maxNewAllowed);

  return {
    totalIncoming: incomingPatients.length,
    filteredIncoming,
    newPatients,
    matchedPatients,
    totalNewLogs,
    exceedsCapacity: skippedForCapacity > 0,
    maxNewAllowed,
    skippedForCapacity,
  };
}

export function applySmartMerge(
  currentPatients: PatientPlan[],
  incomingPatients: PatientPlan[],
  options: {
    metadataStrategy: MergeMetadataStrategy;
    wardFilter?: WardZone | 'ALL';
  }
): SmartMergeResult {
  const wardFilter = options.wardFilter ?? 'ALL';
  const filteredIncoming =
    wardFilter === 'ALL'
      ? incomingPatients
      : incomingPatients.filter((p) => p.wardZone === wardFilter);

  const nextPatients = currentPatients.map((p) => ({
    ...p,
    missions: [...p.missions],
    rewards: [...p.rewards],
    logs: [...p.logs],
  }));

  let addedCount = 0;
  let mergedCount = 0;
  let addedLogsCount = 0;
  let skippedForCapacityCount = 0;

  for (const incoming of filteredIncoming) {
    const matchIdx = findMatchingPatientIndex(nextPatients, incoming);
    if (matchIdx === -1) {
      if (nextPatients.length >= MAX_PATIENTS) {
        skippedForCapacityCount += 1;
        continue;
      }
      nextPatients.push({
        ...incoming,
        missions: [...incoming.missions],
        rewards: [...incoming.rewards],
        logs: [...incoming.logs],
      });
      addedCount += 1;
      addedLogsCount += incoming.logs.length;
    } else {
      const localPatient = nextPatients[matchIdx];
      const { merged, addedCount: deltaLogs } = mergeLogsById(
        localPatient.logs,
        incoming.logs
      );

      if (options.metadataStrategy === 'adopt_imported') {
        nextPatients[matchIdx] = {
          ...incoming,
          id: localPatient.id, // preserve local primary key stability
          missions: [...incoming.missions],
          rewards: [...incoming.rewards],
          logs: merged,
        };
      } else {
        nextPatients[matchIdx] = {
          ...localPatient,
          logs: merged,
        };
      }

      mergedCount += 1;
      addedLogsCount += deltaLogs;
    }
  }

  return {
    patients: nextPatients,
    addedCount,
    mergedCount,
    addedLogsCount,
    skippedForCapacityCount,
  };
}
