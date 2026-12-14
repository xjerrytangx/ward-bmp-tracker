import { describe, expect, it } from 'vitest';
import type { PatientPlan } from '../../types/bmp';
import {
  analyzeImportPreview,
  applySmartMerge,
  parseBackupPayload,
} from '../backupMerge';

function makePatient(overrides: Partial<PatientPlan> = {}): PatientPlan {
  return {
    id: 'pt_k2_01',
    caseCode: 'K2-01',
    avatar: '🦊',
    ageGroup: '兒童 (6-12歲)',
    wardZone: 'K2 (女童病房)',
    purpose: '情緒調節',
    timeframe: '2 星期檢討',
    active: true,
    missions: [
      {
        id: 'm1',
        cue: '🧘',
        color: 'teal',
        title: '冷靜深呼吸',
        criteria: '5 分鐘',
        points: 3,
        frequency: 'shift',
      },
    ],
    rewards: [
      { id: 'r1', name: '繪畫時間', cost: 10, icon: '🎨', desc: '15 分鐘' },
    ],
    logs: [
      {
        id: 'log_1',
        type: 'mission',
        refId: 'm1',
        title: '冷靜深呼吸',
        points: 3,
        date: '2026-12-12',
        shift: 'A',
        note: '主動配合',
        timestamp: '2026-12-12T08:00:00.000Z',
      },
    ],
    ...overrides,
  };
}

describe('backupMerge utilities', () => {
  it('parses legacy single-file HTML v1 backups and migrates legacy ward zones', () => {
    const legacyJson = JSON.stringify({
      settings: { requirePin: true, staffPin: '1234' },
      patients: [
        {
          id: 'old_1',
          caseCode: 'L2-05',
          wardZone: '男童病房',
          ageGroup: '兒童 (6-12歲)',
          purpose: '課堂專注',
          missions: [{ id: 'm1', title: '安坐', points: 2, frequency: 'shift' }],
          rewards: [{ id: 'r1', name: '貼紙', cost: 5 }],
          logs: [],
        },
      ],
    });

    const parsed = parseBackupPayload(legacyJson);
    expect(parsed.settings.requirePin).toBe(true);
    expect(parsed.settings.staffPin).toBe('1234');
    expect(parsed.settings.idleLockMinutes).toBe(0);
    expect(parsed.patients).toHaveLength(1);
    expect(parsed.patients[0].wardZone).toBe('L2 (男童病房)');
  });

  it('merges logs by id without duplicates and respects keep_local vs adopt_imported metadata', () => {
    const local = [makePatient({ purpose: '本地目的' })];
    const incoming = [
      makePatient({
        purpose: '匯入新目的',
        logs: [
          // Duplicate log_1 should not be duplicated
          local[0].logs[0],
          // New log_2 should be added
          {
            id: 'log_2',
            type: 'mission',
            refId: 'm1',
            title: '冷靜深呼吸',
            points: 3,
            date: '2026-12-13',
            shift: 'P',
            note: '午更完成',
            timestamp: '2026-12-13T14:00:00.000Z',
          },
        ],
      }),
      makePatient({
        id: 'pt_l2_02',
        caseCode: 'L2-02',
        wardZone: 'L2 (男童病房)',
        logs: [],
      }),
    ];

    const preview = analyzeImportPreview(local, incoming, 'ALL');
    expect(preview.newPatients).toHaveLength(1);
    expect(preview.matchedPatients).toHaveLength(1);
    expect(preview.matchedPatients[0].newLogsCount).toBe(1);
    expect(preview.matchedPatients[0].metadataDiffers).toBe(true);
    expect(preview.totalNewLogs).toBe(1);

    const mergedKeepLocal = applySmartMerge(local, incoming, {
      metadataStrategy: 'keep_local',
      wardFilter: 'ALL',
    });
    expect(mergedKeepLocal.patients).toHaveLength(2);
    expect(mergedKeepLocal.patients[0].purpose).toBe('本地目的');
    expect(mergedKeepLocal.patients[0].logs).toHaveLength(2);
    expect(mergedKeepLocal.addedCount).toBe(1);
    expect(mergedKeepLocal.mergedCount).toBe(1);
    expect(mergedKeepLocal.addedLogsCount).toBe(1);

    const mergedAdopt = applySmartMerge(local, incoming, {
      metadataStrategy: 'adopt_imported',
      wardFilter: 'ALL',
    });
    expect(mergedAdopt.patients[0].purpose).toBe('匯入新目的');
    expect(mergedAdopt.patients[0].logs).toHaveLength(2);
  });

  it('filters smart merge by ward zone and enforces 24-patient capacity cap', () => {
    const existing = Array.from({ length: 23 }, (_, i) =>
      makePatient({
        id: `pt_${i}`,
        caseCode: `K2-${String(i + 1).padStart(2, '0')}`,
        wardZone: 'K2 (女童病房)',
        logs: [],
      })
    );

    const incoming = [
      makePatient({ id: 'new_l2_1', caseCode: 'L2-01', wardZone: 'L2 (男童病房)', logs: [] }),
      makePatient({ id: 'new_l2_2', caseCode: 'L2-02', wardZone: 'L2 (男童病房)', logs: [] }),
      makePatient({ id: 'new_k2_99', caseCode: 'K2-99', wardZone: 'K2 (女童病房)', logs: [] }),
    ];

    const previewL2 = analyzeImportPreview(existing, incoming, 'L2 (男童病房)');
    expect(previewL2.filteredIncoming).toHaveLength(2);
    expect(previewL2.exceedsCapacity).toBe(true);
    expect(previewL2.maxNewAllowed).toBe(1);
    expect(previewL2.skippedForCapacity).toBe(1);

    const res = applySmartMerge(existing, incoming, {
      metadataStrategy: 'keep_local',
      wardFilter: 'L2 (男童病房)',
    });
    expect(res.patients).toHaveLength(24);
    expect(res.addedCount).toBe(1);
    expect(res.skippedForCapacityCount).toBe(1);
  });
});
