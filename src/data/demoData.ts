import type { ActivityLog, Mission, PatientPlan, Reward, ShiftId } from '../types/bmp';
import { getLocalDateStr, uid } from '../utils/helpers';

function generateLogs(missions: Mission[], rewards: Reward[], seedBias: number): ActivityLog[] {
  const logs: ActivityLog[] = [];
  const shifts: ShiftId[] = ['A', 'P', 'N'];

  for (let d = -6; d <= 0; d++) {
    const dateStr = getLocalDateStr(d);
    missions.forEach((m, idx) => {
      if (m.points < 0) {
        if (d === -5 || d === -2) {
          logs.push({
            id: uid('log'),
            type: 'mission',
            refId: m.id,
            title: m.title,
            points: m.points,
            date: dateStr,
            shift: 'P',
            note: '因爭執拍打桌面，經輔導後平靜',
            timestamp: new Date(Date.now() + d * 86400000).toISOString(),
          });
        }
        return;
      }

      const count =
        d === 0 && idx > 1
          ? 0
          : Math.abs(d + idx + seedBias) % 3 === 0
            ? 2
            : 1;

      for (let c = 0; c < count; c++) {
        logs.push({
          id: uid('log'),
          type: 'mission',
          refId: m.id,
          title: m.title,
          points: m.points,
          date: dateStr,
          shift: shifts[(idx + c) % 3],
          note: c === 0 ? '主動完成，表現合作' : '需口頭提示一次後完成',
          timestamp: new Date(Date.now() + d * 86400000 + c * 3600000).toISOString(),
        });
      }
    });
  }

  if (rewards.length > 0) {
    logs.push({
      id: uid('log'),
      type: 'redemption',
      refId: rewards[0].id,
      title: `兌換獎勵：${rewards[0].name}`,
      points: -rewards[0].cost,
      date: getLocalDateStr(-2),
      shift: 'P',
      note: '病人感到非常開心，正向強化效果良好',
      timestamp: new Date(Date.now() - 2 * 86400000 + 7200000).toISOString(),
    });
  }

  return logs;
}

export function createDemoPatients(): PatientPlan[] {
  const p1Missions: Mission[] = [
    {
      id: 'm1_1',
      cue: '🧘',
      color: 'teal',
      title: '感到憤怒時使用冷靜角 / 深呼吸',
      criteria: '無需身體約束，能依口頭提示到冷靜角休息5分鐘',
      points: 3,
      frequency: 'shift',
    },
    {
      id: 'm1_2',
      cue: '🗣️',
      color: 'sky',
      title: '以適當言語表達需要',
      criteria: '不擲物、不罵人，能舉手或向護士講出需要',
      points: 2,
      frequency: 'shift',
    },
    {
      id: 'm1_3',
      cue: '💊',
      color: 'indigo',
      title: '準時服藥並配合檢查',
      criteria: '主動配合早晚服藥程序',
      points: 2,
      frequency: 'daily',
    },
    {
      id: 'm1_4',
      cue: '⚠️',
      color: 'rose',
      title: '攻擊行為 (扣分項 Response Cost)',
      criteria: '蓄意推撞他人或破壞病房設施',
      points: -3,
      frequency: 'prn',
    },
  ];
  const p1Rewards: Reward[] = [
    { id: 'r1_1', name: '額外 15 分鐘繪畫/手工時間', cost: 10, icon: '🎨', desc: '於活動室自由使用畫具' },
    { id: 'r1_2', name: '自選故事書或漫畫一本', cost: 15, icon: '📚', desc: '由病房圖書閣借閱' },
    { id: 'r1_3', name: '週末桌遊特權 (自選一款)', cost: 25, icon: '🎲', desc: '與職業治療師或護士玩桌遊' },
  ];

  const p2Missions: Mission[] = [
    {
      id: 'm2_1',
      cue: '🛏️',
      color: 'sky',
      title: '早上 7:30 前完成個人梳洗與整理床鋪',
      criteria: '自行刷牙洗面並摺好被鋪',
      points: 3,
      frequency: 'daily',
    },
    {
      id: 'm2_2',
      cue: '🍽️',
      color: 'amber',
      title: '完成三餐進食 (達 80% 以上)',
      criteria: '於指定用餐時間內完成',
      points: 2,
      frequency: 'shift',
    },
    {
      id: 'm2_3',
      cue: '🎨',
      color: 'indigo',
      title: '參與小組治療 / 職業治療活動',
      criteria: '全程參與並完成當日練習',
      points: 4,
      frequency: 'session',
    },
    {
      id: 'm2_4',
      cue: '😴',
      color: 'teal',
      title: '晚上 10:00 準時上床休息',
      criteria: '熄燈後保持安靜，無離床遊蕩',
      points: 2,
      frequency: 'daily',
    },
  ];
  const p2Rewards: Reward[] = [
    { id: 'r2_1', name: '收聽自選音樂 20 分鐘', cost: 12, icon: '🎵', desc: '使用病房專用耳機及播放器' },
    { id: 'r2_2', name: '精美貼紙 / 文具套裝', cost: 20, icon: '✨', desc: '於獎勵庫自選一份' },
    { id: 'r2_3', name: '延長家屬探訪/視像通話 10 分鐘', cost: 30, icon: '📞', desc: '需配合病房探訪時段安排' },
  ];

  const p3Missions: Mission[] = [
    {
      id: 'm3_1',
      cue: '📚',
      color: 'indigo',
      title: '病房課堂保持安坐專注 (每節 30 分鐘)',
      criteria: '不隨意離座，能完成老師指派工作紙',
      points: 3,
      frequency: 'hourly',
    },
    {
      id: 'm3_2',
      cue: '🤝',
      color: 'emerald',
      title: '與同輩友善輪流玩遊戲',
      criteria: '遵守遊戲規則，輸掉時保持禮貌',
      points: 2,
      frequency: 'session',
    },
    {
      id: 'm3_3',
      cue: '⭐',
      color: 'amber',
      title: '主動收拾個人物品及玩具',
      criteria: '活動完結後將物品放回原處',
      points: 1,
      frequency: 'shift',
    },
  ];
  const p3Rewards: Reward[] = [
    { id: 'r3_1', name: '領取勇氣貼紙一張', cost: 5, icon: '⭐', desc: '貼於個人榮譽榜' },
    { id: 'r3_2', name: '砌積木 / Lego 自由時間 20 分鐘', cost: 15, icon: '🧱', desc: '於遊戲角進行' },
    { id: 'r3_3', name: '擔任當日「病房小幫手」', cost: 20, icon: '🏅', desc: '協助派發茶點或整理圖書' },
  ];

  return [
    {
      id: 'demo_p1',
      isDemo: true,
      caseCode: 'K2-01',
      avatar: '🦊',
      ageGroup: '兒童 (6-12歲)',
      wardZone: 'K2 (女童病房)',
      purpose: '情緒調節與衝動控制：減少發脾氣及肢體衝突，學習使用冷靜技巧表達不滿。',
      timeframe: '2 星期檢討 (Ward Round Review)',
      active: true,
      missions: p1Missions,
      rewards: p1Rewards,
      logs: generateLogs(p1Missions, p1Rewards, 1),
    },
    {
      id: 'demo_p2',
      isDemo: true,
      caseCode: 'K2-04',
      avatar: '🌸',
      ageGroup: '青少年 (13-17歲)',
      wardZone: 'K2 (女童病房)',
      purpose: '建立日常作息與自我照顧：改善睡眠衛生、準時起居及提升參與治療小組的動機。',
      timeframe: '4 星期階段性目標',
      active: true,
      missions: p2Missions,
      rewards: p2Rewards,
      logs: generateLogs(p2Missions, p2Rewards, 2),
    },
    {
      id: 'demo_p3',
      isDemo: true,
      caseCode: 'L2-02',
      avatar: '🚀',
      ageGroup: '兒童 (6-12歲)',
      wardZone: 'L2 (男童病房)',
      purpose: '社交技巧與課堂專注：延長安坐學習時間，學習與同輩輪流合作及遵守遊戲規則。',
      timeframe: '2 星期檢討',
      active: true,
      missions: p3Missions,
      rewards: p3Rewards,
      logs: generateLogs(p3Missions, p3Rewards, 3),
    },
  ];
}
