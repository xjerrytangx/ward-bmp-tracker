import { describe, expect, it } from 'vitest';
import type { PatientPlan } from '../../types/bmp';
import { getPatientStats, normalizeWardZone } from '../helpers';

describe('clinical helpers', () => {
  it('computes balance, total earned, redemptions, and today completion accurately', () => {
    const patient: PatientPlan = {
      id: 'p1',
      caseCode: 'K2-01',
      avatar: '🦊',
      ageGroup: '兒童 (6-12歲)',
      wardZone: 'K2 (女童病房)',
      purpose: '情緒管理',
      timeframe: '2 星期',
      active: true,
      missions: [
        { id: 'm1', cue: '🧘', color: 'teal', title: '深呼吸', criteria: '', points: 3, frequency: 'shift' },
        { id: 'm2', cue: '💊', color: 'indigo', title: '準時服藥', criteria: '', points: 2, frequency: 'daily' },
        { id: 'm3', cue: '⚠️', color: 'rose', title: '扣分項', criteria: '', points: -3, frequency: 'prn' },
      ],
      rewards: [{ id: 'r1', name: '繪畫', cost: 4, icon: '🎨', desc: '' }],
      logs: [
        { id: 'l1', type: 'mission', refId: 'm1', title: '深呼吸', points: 3, date: '2026-12-14', shift: 'A', note: '', timestamp: '2026-12-14T08:00:00Z' },
        { id: 'l2', type: 'mission', refId: 'm1', title: '深呼吸', points: 3, date: '2026-12-14', shift: 'P', note: '', timestamp: '2026-12-14T14:00:00Z' },
        { id: 'l3', type: 'mission', refId: 'm3', title: '扣分項', points: -3, date: '2026-12-14', shift: 'P', note: '', timestamp: '2026-12-14T15:00:00Z' },
        { id: 'l4', type: 'redemption', refId: 'r1', title: '兌換獎勵：繪畫', points: -4, date: '2026-12-13', shift: 'P', note: '', timestamp: '2026-12-13T16:00:00Z' },
      ],
    };

    const stats = getPatientStats(patient, '2026-12-14');
    expect(stats.totalEarned).toBe(6);
    expect(stats.balance).toBe(-1); // 3 + 3 - 3 - 4
    expect(stats.rewardsRedeemedCount).toBe(1);
    expect(stats.todayCompletedCount).toBe(1); // m1 done twice today counts as 1 distinct positive mission
    expect(stats.positiveMissionCount).toBe(2);
    expect(stats.todayCompletionPct).toBe(50);
  });

  it('normalizes legacy ward zone strings cleanly', () => {
    expect(normalizeWardZone('K2 (女童病房)', 'K2-01')).toBe('K2 (女童病房)');
    expect(normalizeWardZone('男童病房', 'M-01')).toBe('L2 (男童病房)');
    expect(normalizeWardZone('舊分區', 'L2-03')).toBe('L2 (男童病房)');
    expect(normalizeWardZone(undefined, 'K2-08')).toBe('K2 (女童病房)');
  });
});
