import { useState } from 'react';
import { Plus, Save, ShieldAlert, Trash2, X } from 'lucide-react';
import {
  AGE_GROUPS,
  AVATARS,
  CUE_COLORS,
  FREQUENCIES,
  VISUAL_CUES,
  WARD_ZONES,
} from '../constants/ward';
import type {
  AgeGroup,
  CueColorId,
  Mission,
  MissionFrequency,
  PatientPlan,
  Reward,
  WardZone,
} from '../types/bmp';
import { uid } from '../utils/helpers';

interface PlanBuilderModalProps {
  existingPatient: PatientPlan | null;
  defaultAvatarIndex: number;
  onClose: () => void;
  onSave: (plan: PatientPlan, isEdit: boolean) => void;
  onError: (msg: string) => void;
}

export function PlanBuilderModal({
  existingPatient,
  defaultAvatarIndex,
  onClose,
  onSave,
  onError,
}: PlanBuilderModalProps) {
  const isEdit = Boolean(existingPatient);

  const [draft, setDraft] = useState<PatientPlan>(() => {
    if (existingPatient) {
      return structuredClone(existingPatient);
    }
    return {
      id: '',
      isDemo: false,
      caseCode: '',
      avatar: AVATARS[defaultAvatarIndex % AVATARS.length],
      ageGroup: AGE_GROUPS[0],
      wardZone: WARD_ZONES[0],
      purpose: '',
      timeframe: '2 星期檢討',
      active: true,
      missions: [
        {
          id: uid('m'),
          cue: '⭐',
          color: 'teal',
          title: '',
          criteria: '',
          points: 2,
          frequency: 'shift',
        },
      ],
      rewards: [{ id: uid('r'), name: '', cost: 10, icon: '🎁', desc: '' }],
      logs: [],
    };
  });

  const updateMission = <K extends keyof Mission>(index: number, field: K, value: Mission[K]) => {
    setDraft((prev) => {
      const nextMissions = prev.missions.map((m, i) =>
        i === index ? { ...m, [field]: value } : m
      );
      return { ...prev, missions: nextMissions };
    });
  };

  const addMission = () => {
    setDraft((prev) => ({
      ...prev,
      missions: [
        ...prev.missions,
        {
          id: uid('m'),
          cue: '⭐',
          color: 'teal',
          title: '',
          criteria: '',
          points: 2,
          frequency: 'shift',
        },
      ],
    }));
  };

  const removeMission = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      missions: prev.missions.filter((_, i) => i !== index),
    }));
  };

  const updateReward = <K extends keyof Reward>(index: number, field: K, value: Reward[K]) => {
    setDraft((prev) => {
      const nextRewards = prev.rewards.map((r, i) => (i === index ? { ...r, [field]: value } : r));
      return { ...prev, rewards: nextRewards };
    });
  };

  const addReward = () => {
    setDraft((prev) => ({
      ...prev,
      rewards: [...prev.rewards, { id: uid('r'), name: '', cost: 10, icon: '🎁', desc: '' }],
    }));
  };

  const removeReward = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      rewards: prev.rewards.filter((_, i) => i !== index),
    }));
  };

  const handleSave = () => {
    const trimmedCode = draft.caseCode.trim();
    const trimmedPurpose = draft.purpose.trim();

    if (!trimmedCode) {
      onError('請輸入床號或匿名代號');
      return;
    }
    if (!trimmedPurpose) {
      onError('請輸入計劃目的');
      return;
    }

    const cleaned: PatientPlan = {
      ...draft,
      id: draft.id || uid('pt'),
      caseCode: trimmedCode,
      purpose: trimmedPurpose,
      timeframe: draft.timeframe.trim(),
      missions: draft.missions
        .filter((m) => m.title.trim() !== '')
        .map((m) => ({
          ...m,
          title: m.title.trim(),
          criteria: m.criteria.trim(),
          points: Number(m.points) || 0,
        })),
      rewards: draft.rewards
        .filter((r) => r.name.trim() !== '')
        .map((r) => ({
          ...r,
          name: r.name.trim(),
          cost: Math.max(1, Number(r.cost) || 1),
          icon: r.icon.trim() || '🎁',
        })),
    };

    onSave(cleaned, isEdit);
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
        className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 my-auto"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-lg font-bold text-slate-800">
              {isEdit ? '編輯行為修正計劃' : '新增匿名個案計劃'}
            </h3>
            <p className="text-xs text-slate-500">
              Customizable Behavioral Modification Plan Builder
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Privacy Warning Banner */}
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-800">
            <ShieldAlert className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
            <div>
              <strong className="font-bold">私隱保障提示 (No PII Policy)：</strong>
              請僅使用床號或匿名代號（如{' '}
              <code className="bg-amber-100 px-1 rounded">K2-01</code>、
              <code className="bg-amber-100 px-1 rounded">L2-05</code>
              ），切勿輸入病人真實姓名、身份證號碼或醫院編號 (HN)。
            </div>
          </div>

          {/* Section 1: Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                床號 / 匿名代號 *
              </label>
              <input
                type="text"
                value={draft.caseCode}
                onChange={(e) => setDraft((p) => ({ ...p, caseCode: e.target.value }))}
                placeholder="例如: K2-01 或 L2-05"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-clinical-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                病房 / 分區 (Ward Zone)
              </label>
              <select
                value={draft.wardZone}
                onChange={(e) => setDraft((p) => ({ ...p, wardZone: e.target.value as WardZone }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-clinical-500 outline-none bg-white"
              >
                {WARD_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                年齡組別 (Age Group)
              </label>
              <select
                value={draft.ageGroup}
                onChange={(e) => setDraft((p) => ({ ...p, ageGroup: e.target.value as AgeGroup }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-clinical-500 outline-none bg-white"
              >
                {AGE_GROUPS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Avatar Picker */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              選擇匿名頭像 (Non-identifying Avatar)
            </label>
            <div className="flex flex-wrap gap-2">
              {AVATARS.map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, avatar: av }))}
                  className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center border transition ${
                    draft.avatar === av
                      ? 'border-clinical-600 bg-clinical-50 ring-2 ring-clinical-500/30'
                      : 'border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {av}
                </button>
              ))}
            </div>
          </div>

          {/* Section 2: Purpose & Timeframe */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                計劃目的 (Therapeutic Purpose) *
              </label>
              <textarea
                rows={2}
                value={draft.purpose}
                onChange={(e) => setDraft((p) => ({ ...p, purpose: e.target.value }))}
                placeholder="簡述此行為修正計劃的臨床目標..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-clinical-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                檢討週期 (Timeframe)
              </label>
              <input
                type="text"
                value={draft.timeframe}
                onChange={(e) => setDraft((p) => ({ ...p, timeframe: e.target.value }))}
                placeholder="例如: 2 星期檢討"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-clinical-500 outline-none"
              />
            </div>
          </div>

          {/* Section 3: Missions */}
          <div className="border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h4 className="text-sm font-bold text-slate-800">
                  行為任務與評分頻率 (Missions &amp; Frequency)
                </h4>
                <p className="text-xs text-slate-500">可設定正向加分 (如 +2) 或負向扣分 (如 -3)</p>
              </div>
              <button
                type="button"
                onClick={addMission}
                className="px-3 py-1.5 rounded-lg bg-clinical-50 hover:bg-clinical-100 text-clinical-700 text-xs font-bold transition inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                新增任務
              </button>
            </div>
            <div className="space-y-3">
              {draft.missions.map((m, idx) => (
                <div
                  key={m.id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-start">
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        value={m.title}
                        onChange={(e) => updateMission(idx, 'title', e.target.value)}
                        placeholder="任務名稱 (如：準時服藥)"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold outline-none focus:border-clinical-500"
                      />
                      <input
                        type="text"
                        value={m.criteria}
                        onChange={(e) => updateMission(idx, 'criteria', e.target.value)}
                        placeholder="評核標準 (選填)"
                        className="w-full mt-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs outline-none focus:border-clinical-500"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <select
                        value={m.frequency}
                        onChange={(e) =>
                          updateMission(idx, 'frequency', e.target.value as MissionFrequency)
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs outline-none"
                      >
                        {FREQUENCIES.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <div className="flex items-center">
                        <input
                          type="number"
                          value={m.points}
                          onChange={(e) => updateMission(idx, 'points', Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-center outline-none"
                        />
                        <span className="text-xs text-slate-500 ml-1">分</span>
                      </div>
                    </div>
                    <div className="sm:col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => removeMission(idx)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Visual Cue & Color Picker Row */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70">
                    <span className="text-[11px] font-bold text-slate-500">
                      視覺提示 (Visual Cue):
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {VISUAL_CUES.map((vc) => (
                        <button
                          key={vc.icon}
                          type="button"
                          title={vc.label}
                          onClick={() => updateMission(idx, 'cue', vc.icon)}
                          className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center border transition ${
                            (m.cue || '⭐') === vc.icon
                              ? 'border-clinical-600 bg-clinical-100 scale-110'
                              : 'border-slate-200 bg-white hover:bg-slate-100'
                          }`}
                        >
                          {vc.icon}
                        </button>
                      ))}
                    </div>
                    <span className="text-[11px] font-bold text-slate-500 ml-1">色標:</span>
                    <div className="flex items-center gap-1">
                      {CUE_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          title={c.label}
                          onClick={() => updateMission(idx, 'color', c.id as CueColorId)}
                          className={`w-5 h-5 rounded-full border ${c.bg} ${c.border} ${
                            (m.color || 'teal') === c.id ? 'ring-2 ring-slate-700' : ''
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 4: Rewards */}
          <div className="border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h4 className="text-sm font-bold text-slate-800">
                  獎勵兌換機制 (Incentives / Rewards)
                </h4>
                <p className="text-xs text-slate-500">設定病人可用積分兌換的正向強化獎勵</p>
              </div>
              <button
                type="button"
                onClick={addReward}
                className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold transition inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                新增獎勵
              </button>
            </div>
            <div className="space-y-3">
              {draft.rewards.map((r, idx) => (
                <div
                  key={r.id}
                  className="p-3.5 rounded-xl bg-amber-50/40 border border-amber-200/70 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                >
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      value={r.icon}
                      onChange={(e) => updateReward(idx, 'icon', e.target.value)}
                      placeholder="🎁"
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-center text-base outline-none"
                    />
                  </div>
                  <div className="sm:col-span-6 space-y-1.5">
                    <input
                      type="text"
                      value={r.name}
                      onChange={(e) => updateReward(idx, 'name', e.target.value)}
                      placeholder="獎勵名稱 (如：繪畫時間 15 分鐘)"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold outline-none"
                    />
                    <input
                      type="text"
                      value={r.desc}
                      onChange={(e) => updateReward(idx, 'desc', e.target.value)}
                      placeholder="獎勵說明 (選填)"
                      className="w-full px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3 flex items-center gap-1">
                    <input
                      type="number"
                      min={1}
                      value={r.cost}
                      onChange={(e) =>
                        updateReward(idx, 'cost', Math.max(1, Number(e.target.value)))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-center outline-none"
                    />
                    <span className="text-xs text-slate-500 shrink-0">分兌換</span>
                  </div>
                  <div className="sm:col-span-1 text-right">
                    <button
                      type="button"
                      onClick={() => removeReward(idx)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-sm font-semibold transition"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2.5 rounded-xl bg-clinical-600 hover:bg-clinical-700 text-white text-sm font-semibold shadow-xs transition inline-flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            儲存計劃 (Save Plan)
          </button>
        </div>
      </div>
    </div>
  );
}
