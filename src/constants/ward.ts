import type {
  AgeGroup,
  AppSettings,
  CueColorId,
  IdleLockMinutes,
  MissionFrequency,
  ShiftId,
  WardZone,
} from '../types/bmp';

export const LEGACY_STORAGE_KEY = 'hk_ward_bmp_v1';
export const DB_NAME = 'hk_ward_bmp_db';
export const DB_VERSION = 1;
export const SCHEMA_VERSION = 2;
export const MAX_PATIENTS = 24;

export const DEFAULT_SETTINGS: AppSettings = {
  requirePin: false,
  staffPin: '0000',
  idleLockMinutes: 0,
};

export const WARD_ZONES: WardZone[] = ['K2 (女童病房)', 'L2 (男童病房)'];

export const AGE_GROUPS: AgeGroup[] = ['兒童 (6-12歲)', '青少年 (13-17歲)'];

export const AVATARS = [
  '🦊', '🐼', '🦁', '🐰', '🐻', '🐨', '🐯', '🐸', '🐧',
  '🦄', '🚀', '⭐', '🌸', '🌈', '⚽', '🎨', '🎵', '🦋',
] as const;

export const FREQUENCIES: Array<{ id: MissionFrequency; label: string }> = [
  { id: 'shift', label: '每更 (A/P/N Shift)' },
  { id: 'hourly', label: '每小時 (Hourly)' },
  { id: 'daily', label: '每日 (Daily)' },
  { id: 'session', label: '每次活動/時段 (Per Session)' },
  { id: 'prn', label: '按需要 (As Needed / PRN)' },
];

export const VISUAL_CUES: Array<{ icon: string; label: string }> = [
  { icon: '🛏️', label: '整理床鋪' },
  { icon: '🍽️', label: '完成進食' },
  { icon: '🗣️', label: '平靜說話' },
  { icon: '🧘', label: '深呼吸冷靜' },
  { icon: '🤝', label: '合作分享' },
  { icon: '📚', label: '課堂學習' },
  { icon: '💊', label: '準時服藥' },
  { icon: '🪥', label: '個人梳洗' },
  { icon: '😴', label: '準時就寢' },
  { icon: '🎨', label: '小組治療' },
  { icon: '📵', label: '限制螢幕' },
  { icon: '🚶', label: '安全行為' },
  { icon: '👂', label: '遵從指示' },
  { icon: '⭐', label: '額外獎勵' },
  { icon: '⚠️', label: '警告/扣分' },
];

export interface CueColorOption {
  id: CueColorId;
  label: string;
  bg: string;
  border: string;
  text: string;
  hex: string;
}

export const CUE_COLORS: CueColorOption[] = [
  { id: 'teal', label: '青綠', bg: 'bg-teal-50', border: 'border-teal-200', text: 'text-teal-700', hex: '#f0fdfa' },
  { id: 'sky', label: '天藍', bg: 'bg-sky-50', border: 'border-sky-200', text: 'text-sky-700', hex: '#f0f9ff' },
  { id: 'amber', label: '暖黃', bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', hex: '#fffbeb' },
  { id: 'indigo', label: '靛藍', bg: 'bg-indigo-50', border: 'border-indigo-200', text: 'text-indigo-700', hex: '#eef2ff' },
  { id: 'emerald', label: '翠綠', bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', hex: '#ecfdf5' },
  { id: 'rose', label: '警示紅', bg: 'bg-rose-50', border: 'border-rose-200', text: 'text-rose-700', hex: '#fff1f2' },
];

export const SHIFTS: Array<{ id: ShiftId; label: string }> = [
  { id: 'A', label: '早更 (A Shift)' },
  { id: 'P', label: '午更 (P Shift)' },
  { id: 'N', label: '夜更 (N Shift)' },
  { id: 'S', label: '指定時段 (Session)' },
];

export const IDLE_LOCK_OPTIONS: Array<{ value: IdleLockMinutes; label: string }> = [
  { value: 0, label: '關閉 (手動鎖屏)' },
  { value: 3, label: '3 分鐘無操作自動鎖屏' },
  { value: 5, label: '5 分鐘無操作自動鎖屏' },
  { value: 10, label: '10 分鐘無操作自動鎖屏' },
];
