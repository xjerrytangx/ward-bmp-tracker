import {
  AGE_GROUPS,
  CUE_COLORS,
  FREQUENCIES,
  WARD_ZONES,
  type CueColorOption,
} from '../constants/ward';
import type {
  AgeGroup,
  CueColorId,
  MissionFrequency,
  PatientPlan,
  PatientStats,
  WardZone,
} from '../types/bmp';

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getLocalDateStr(daysOffset = 0, baseDate = new Date()): string {
  const d = new Date(baseDate.getTime());
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getFrequencyLabel(freqId: MissionFrequency | string): string {
  const found = FREQUENCIES.find((f) => f.id === freqId);
  return found ? found.label : freqId;
}

export function getCueColorObj(colorId?: CueColorId | string, isNeg = false): CueColorOption {
  if (isNeg && !colorId) {
    return CUE_COLORS.find((c) => c.id === 'rose') ?? CUE_COLORS[5];
  }
  return CUE_COLORS.find((c) => c.id === colorId) ?? CUE_COLORS[0];
}

export function normalizeWardZone(rawWard?: string, caseCode?: string): WardZone {
  if (rawWard && (WARD_ZONES as string[]).includes(rawWard)) {
    return rawWard as WardZone;
  }
  const isBoyWard =
    rawWard === '男童病房' ||
    /^L2/i.test(caseCode ?? '') ||
    /^M/i.test(caseCode ?? '');
  return isBoyWard ? 'L2 (男童病房)' : 'K2 (女童病房)';
}

export function normalizeAgeGroup(rawAge?: string): AgeGroup {
  if (rawAge && (AGE_GROUPS as string[]).includes(rawAge)) {
    return rawAge as AgeGroup;
  }
  return AGE_GROUPS[0];
}

export function getPatientStats(patient: PatientPlan, todayStr = getLocalDateStr(0)): PatientStats {
  const logs = patient.logs ?? [];
  let balance = 0;
  let totalEarned = 0;
  let rewardsRedeemedCount = 0;
  const todayCompletedMissionIds = new Set<string>();

  for (const log of logs) {
    const pts = Number(log.points) || 0;
    balance += pts;
    if (log.type === 'mission' && pts > 0) {
      totalEarned += pts;
      if (log.date === todayStr) {
        todayCompletedMissionIds.add(log.refId);
      }
    } else if (log.type === 'redemption') {
      rewardsRedeemedCount += 1;
    }
  }

  const positiveMissions = (patient.missions ?? []).filter((m) => m.points > 0);
  const todayCompletionPct =
    positiveMissions.length > 0
      ? Math.round((todayCompletedMissionIds.size / positiveMissions.length) * 100)
      : 0;

  return {
    balance,
    totalEarned,
    rewardsRedeemedCount,
    todayCompletionPct,
    todayCompletedCount: todayCompletedMissionIds.size,
    positiveMissionCount: positiveMissions.length,
  };
}

export function formatDateTimeHK(date = new Date()): string {
  return date.toLocaleString('zh-HK', { hour12: false });
}
