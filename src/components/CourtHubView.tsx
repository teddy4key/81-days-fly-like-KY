import { useState } from 'react';
import { Check, Info, Save, Target, Undo2 } from 'lucide-react';
import {
  type AthleteProfile,
  type PhaseNumber,
  type ShootingLog,
  type WorkoutLog,
  formatIsoDate,
  getDayKeyFromIsoDate,
} from '../types';
import { COURT_MODULES } from '../data/programData';

interface CourtHubViewProps {
  profile: AthleteProfile;
  selectedPhase: PhaseNumber;
  workoutLogs: WorkoutLog[];
  onSaveCourtWorkout: (log: Omit<WorkoutLog, 'id' | 'ownerId'>) => Promise<void>;
  onSaveShooting: (log: Omit<ShootingLog, 'id' | 'ownerId'>) => Promise<void>;
}

type ZoneKey =
  | 'leftCorner'
  | 'leftWing'
  | 'topKey'
  | 'rightWing'
  | 'rightCorner'
  | 'paintContact';

interface ZoneStats {
  made: number;
  att: number;
}

const INITIAL_ZONES: Record<ZoneKey, ZoneStats> = {
  leftCorner: { made: 0, att: 0 },
  leftWing: { made: 0, att: 0 },
  topKey: { made: 0, att: 0 },
  rightWing: { made: 0, att: 0 },
  rightCorner: { made: 0, att: 0 },
  paintContact: { made: 0, att: 0 },
};

const ZONE_META: { key: ZoneKey; zh: string; en: string; x: number; y: number }[] = [
  { key: 'leftCorner', zh: '左底角三分', en: 'Left Corner 3', x: 46, y: 210 },
  { key: 'leftWing', zh: '左翼 45°', en: 'Left Wing 3', x: 78, y: 112 },
  { key: 'topKey', zh: '弧顶三分', en: 'Top of Key 3', x: 180, y: 66 },
  { key: 'rightWing', zh: '右翼 45°', en: 'Right Wing 3', x: 282, y: 112 },
  { key: 'rightCorner', zh: '右底角三分', en: 'Right Corner 3', x: 314, y: 210 },
  { key: 'paintContact', zh: '篮下对抗终结', en: 'Paint / Contact', x: 180, y: 186 },
];

export function CourtHubView({
  profile,
  selectedPhase,
  workoutLogs,
  onSaveCourtWorkout,
  onSaveShooting,
}: CourtHubViewProps) {
  const isZh = profile.language === 'zh';
  const [activeModuleId, setActiveModuleId] = useState<string>(COURT_MODULES[0].id);
  const activeModule = COURT_MODULES.find((m) => m.id === activeModuleId) ?? COURT_MODULES[0];

  const [checkedDrills, setCheckedDrills] = useState<Record<string, boolean>>({});
  const [courtDate, setCourtDate] = useState<string>(formatIsoDate(new Date()));
  const [durationMin, setDurationMin] = useState<number>(activeModule.durationMin);
  const [rpe, setRpe] = useState<number>(7);
  const [painScore, setPainScore] = useState<number>(0);
  const [notes, setNotes] = useState<string>('');
  const [savingCourt, setSavingCourt] = useState(false);

  // 6-Zone Half-Court SVG Shot Efficiency Logger
  const [activeZone, setActiveZone] = useState<ZoneKey>('topKey');
  const [zones, setZones] = useState<Record<ZoneKey, ZoneStats>>(INITIAL_ZONES);
  const [shotHistory, setShotHistory] = useState<{ zone: ZoneKey; made: boolean }[]>([]);
  const [drillName, setDrillName] = useState<string>(
    activeModule.recommendedShotDrill ?? '球场 6 区投篮与篮下对抗',
  );
  const [savingShots, setSavingShots] = useState(false);

  const handleSelectModule = (modId: string) => {
    const mod = COURT_MODULES.find((m) => m.id === modId) ?? COURT_MODULES[0];
    setActiveModuleId(mod.id);
    setDurationMin(mod.durationMin);
    if (mod.recommendedShotDrill) {
      setDrillName(mod.recommendedShotDrill);
    }
  };

  // Smart fatigue advisory based on latest gym workout
  const latestGymLog = workoutLogs.find((w) => !w.sessionTitle.includes('[球场自主]'));
  const latestWasHeavyLegs =
    latestGymLog &&
    (latestGymLog.dayKey === 'tue' ||
      latestGymLog.dayKey === 'thu' ||
      latestGymLog.sessionTitle.includes('深蹲') ||
      latestGymLog.sessionTitle.includes('深跳') ||
      latestGymLog.sessionTitle.includes('法国反差'));

  const completedCount = activeModule.drills.filter((d) => checkedDrills[d.id]).length;

  const handleSaveCourtSession = async () => {
    setSavingCourt(true);
    try {
      const phaseWeek = selectedPhase === 1 ? 2 : selectedPhase === 2 ? 5 : 9;
      await onSaveCourtWorkout({
        date: courtDate,
        weekNumber: phaseWeek,
        dayKey: getDayKeyFromIsoDate(courtDate),
        sessionTitle: `[球场自主] ${activeModule.code} · ${activeModule.title[profile.language]}`,
        completedSets: completedCount,
        totalSets: activeModule.drills.length,
        durationMin,
        rpe,
        painScore,
        topLoadKg: 0,
        notes: notes.trim() || (isZh ? '球场自主打卡完成' : 'Standalone court session logged'),
      });
      setNotes('');
    } finally {
      setSavingCourt(false);
    }
  };

  const recordShot = (made: boolean) => {
    setZones((prev) => ({
      ...prev,
      [activeZone]: {
        made: prev[activeZone].made + (made ? 1 : 0),
        att: prev[activeZone].att + 1,
      },
    }));
    setShotHistory((prev) => [...prev, { zone: activeZone, made }]);
  };

  const undoShot = () => {
    const last = shotHistory[shotHistory.length - 1];
    if (!last) return;
    setZones((prev) => ({
      ...prev,
      [last.zone]: {
        made: Math.max(0, prev[last.zone].made - (last.made ? 1 : 0)),
        att: Math.max(0, prev[last.zone].att - 1),
      },
    }));
    setShotHistory((prev) => prev.slice(0, -1));
  };

  const totalAtt = Object.values(zones).reduce((s, z) => s + z.att, 0);
  const totalMade = Object.values(zones).reduce((s, z) => s + z.made, 0);
  const threeMade =
    zones.leftCorner.made +
    zones.leftWing.made +
    zones.topKey.made +
    zones.rightWing.made +
    zones.rightCorner.made;
  const fgPct = totalAtt > 0 ? Number(((totalMade / totalAtt) * 100).toFixed(1)) : 0;
  const efgPct =
    totalAtt > 0 ? Number((((totalMade + 0.5 * threeMade) / totalAtt) * 100).toFixed(1)) : 0;

  const handleSaveShooting = async () => {
    if (totalAtt === 0) return;
    setSavingShots(true);
    try {
      await onSaveShooting({
        date: courtDate,
        drillName: drillName.trim() || (isZh ? '球场 6 区投篮记录' : '6-Zone Court Session'),
        leftCornerMade: zones.leftCorner.made,
        leftCornerAtt: zones.leftCorner.att,
        leftWingMade: zones.leftWing.made,
        leftWingAtt: zones.leftWing.att,
        topKeyMade: zones.topKey.made,
        topKeyAtt: zones.topKey.att,
        rightWingMade: zones.rightWing.made,
        rightWingAtt: zones.rightWing.att,
        rightCornerMade: zones.rightCorner.made,
        rightCornerAtt: zones.rightCorner.att,
        paintContactMade: zones.paintContact.made,
        paintContactAtt: zones.paintContact.att,
        totalMade,
        totalAtt,
        fgPct,
        efgPct,
      });
      setZones(INITIAL_ZONES);
      setShotHistory([]);
    } finally {
      setSavingShots(false);
    }
  };

  const impactColor = (lvl: 'zero' | 'low' | 'moderate' | 'high') => {
    if (lvl === 'high') return 'text-[#EA580C]';
    if (lvl === 'moderate') return 'text-[#D97706]';
    return 'text-[#16A34A]';
  };

  return (
    <div className="space-y-8">
      {/* Header + Non-Fixed Schedule Explanation */}
      <section className="space-y-4">
        <div className="space-y-1">
          <div className="text-xs font-mono text-[#EA580C] font-semibold">
            {isZh
              ? '独立球场训练区 · 不绑定固定周几 · 1 月 20 日前不与健身房一天两练'
              : 'Standalone Court Hub · Flexible Schedule · No Two-a-Days Before Jan 20'}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
            {isZh ? '篮球球场自主训练与 6 区效率打卡' : 'On-Demand Basketball Court Hub & 6-Zone Logger'}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
            {isZh
              ? '周三、周五、周日或任意有空去球场的日子，按当天腿部疲劳状态从下方 4 套独立模块中任选 1 套开练并打卡，完全不与健身房四练（周一/二/四/六）冲突。'
              : 'Whenever you have free time to hit the court (Wed/Fri/Sun or any open slot), pick one of the 4 standalone modules below based on leg freshness and log your session.'}
          </p>
        </div>

        {/* Smart Fatigue Pairing Advisory */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex items-start gap-3">
          <Info className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs text-slate-700 leading-relaxed space-y-1">
            <div className="font-semibold text-slate-900">
              {isZh ? '结合你最近一次健身房记录的选课建议' : 'Fatigue-Aware Court Pairing Tip'}
            </div>
            <p>
              {latestWasHeavyLegs
                ? isZh
                  ? `你最近一次健身房打卡为「${latestGymLog.sessionTitle}」（${latestGymLog.date}）。若刚练完深蹲/深跳未满 48 小时，去球场强烈推荐先选【模块 A · 比赛投篮效率】或【模块 D · 零冲击手感恢复】，把【模块 C · 助跑扣篮】留到双腿弹性饱满时再练。`
                  : `Your last gym session was "${latestGymLog.sessionTitle}" (${latestGymLog.date}). If within 48h of heavy legs, stick to Module A (Shooting) or Module D (Zero-Impact Touch).`
                : isZh
                ? `当前阶段冲刺上限 ≤ ${profile.sprintCapPct}%（腘绳肌痛感红线 ≤ 1/10）。任意空闲日均可选【模块 A 投篮】或【模块 B 对抗终结】；【模块 C 助跑扣篮】请确保与周二深蹲、周四爆发间隔 ≥ 48 小时。`
                : `Current sprint cap ≤ ${profile.sprintCapPct}%. Modules A & B fit any open day; keep Module C (Dunk Approach) ≥48h away from heavy gym legs.`}
            </p>
          </div>
        </div>
      </section>

      {/* 4 Standalone Court Modules Selector */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {COURT_MODULES.map((mod) => {
          const active = mod.id === activeModule.id;
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => handleSelectModule(mod.id)}
              className={`text-left p-4 rounded-xl border transition-colors flex flex-col justify-between gap-2.5 min-h-[132px] ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-slate-400'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-mono">
                <span className={active ? 'text-[#FB923C] font-semibold' : 'text-slate-500'}>
                  {mod.code} · {mod.durationMin} min
                </span>
                <span className={active ? 'text-slate-200' : impactColor(mod.impactLevel)}>
                  {mod.impactLabel[profile.language].split('·')[0].trim()}
                </span>
              </div>
              <div className="text-sm font-semibold leading-snug">
                {mod.title[profile.language]}
              </div>
              <div className={`text-xs leading-snug ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                {mod.impactLabel[profile.language]}
              </div>
            </button>
          );
        })}
      </section>

      {/* Active Court Module Drills + Independent Check-In Form */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-6 border-b border-slate-200 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500">
              <span className="text-[#EA580C] font-semibold">{activeModule.code}</span>
              <span aria-hidden="true">·</span>
              <span>{activeModule.impactLabel[profile.language]}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {activeModule.title[profile.language]}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              <span className="font-semibold text-slate-800">
                {isZh ? '最佳安排时机：' : 'Best Timing: '}
              </span>
              {activeModule.bestWhen[profile.language]}
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              <span className="font-semibold text-slate-800">
                {isZh ? '阶段解锁提示：' : 'Phase Guidance: '}
              </span>
              {activeModule.stageProgressionNote[profile.language]}
            </p>
          </div>

          <div className="divide-y divide-slate-200">
            {activeModule.drills.map((drill, idx) => {
              const checked = Boolean(checkedDrills[drill.id]);
              return (
                <div key={drill.id} className="p-5 flex items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500">
                      <span className="text-slate-900 font-semibold">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span>{drill.volume[profile.language]}</span>
                      {drill.useShotTracker && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#EA580C] font-semibold">
                            {isZh ? '下方 6 区图计数' : 'Track in 6-Zone Map below'}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                      {drill.name[profile.language]}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {drill.cue[profile.language]}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setCheckedDrills((prev) => ({ ...prev, [drill.id]: !prev[drill.id] }))
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono rounded-lg border transition-colors min-h-[44px] whitespace-nowrap shrink-0 ${
                      checked
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {checked && <Check className="w-3.5 h-3.5 text-[#4ADE80]" aria-hidden="true" />}
                    <span>{checked ? (isZh ? '已练' : 'Done') : isZh ? '打卡' : 'Check'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Save Standalone Court Session */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-slate-900">
              {isZh ? '球场自主打卡（自选日期）' : 'Log Standalone Court Session'}
            </h2>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {completedCount}/{activeModule.drills.length}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-500">{isZh ? '练球日期' : 'Court Date'}</span>
              <input
                type="date"
                value={courtDate}
                onChange={(e) => setCourtDate(e.target.value)}
                className="w-full px-3 py-2 font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500">{isZh ? '球场时长 (分)' : 'Minutes'}</span>
              <input
                type="number"
                min={10}
                max={240}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                className="w-full px-3 py-2 font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500">RPE (1–10)</span>
              <input
                type="number"
                min={1}
                max={10}
                value={rpe}
                onChange={(e) => setRpe(Number(e.target.value))}
                className="w-full px-3 py-2 font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500">{isZh ? '腘绳肌痛感 (0–10)' : 'Hamstring Pain'}</span>
              <input
                type="number"
                min={0}
                max={10}
                value={painScore}
                onChange={(e) => setPainScore(Number(e.target.value))}
                className="w-full px-3 py-2 font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="text-slate-500">{isZh ? '球场手感 / 对抗 / 扣篮体感备注' : 'Court Notes'}</span>
            <textarea
              rows={2}
              maxLength={400}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                isZh
                  ? '例如：弧顶接球三分连中 7 球 / 80% 助跑单脚抓筐很稳，无拉扯感'
                  : 'e.g., Smooth catch-and-shoot rhythm, zero hamstring tightness...'
              }
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            />
          </label>

          <button
            type="button"
            disabled={savingCourt}
            onClick={handleSaveCourtSession}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 rounded-lg transition-colors min-h-[48px]"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>
              {savingCourt
                ? isZh
                  ? '正在保存球场打卡...'
                  : 'Saving Court Session...'
                : isZh
                ? `保存本次球场训练（${activeModule.code}）`
                : `Save Court Session (${activeModule.code})`}
            </span>
          </button>
        </div>
      </section>

      {/* Interactive 6-Zone Half-Court Shooting Efficiency Tracker */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono text-[#EA580C] font-semibold">
              <Target className="w-4 h-4" aria-hidden="true" />
              <span>{isZh ? '球场得分效率实时记录仪' : 'Courtside Scoring Efficiency Logger'}</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {isZh ? '6 区半场投篮命中率与有效命中率（eFG%）' : '6-Zone Half-Court FG% & eFG% Tracker'}
            </h2>
          </div>

          <div className="flex items-center gap-6 font-mono tabular-nums">
            <div>
              <div className="text-xs text-slate-500">{isZh ? '总命中' : 'Made/Att'}</div>
              <div className="text-lg font-bold text-slate-900">
                {totalMade}/{totalAtt}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">FG%</div>
              <div className="text-lg font-bold text-slate-900">{fgPct.toFixed(1)}%</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">eFG%</div>
              <div className="text-lg font-bold text-[#EA580C]">{efgPct.toFixed(1)}%</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 bg-[#F8FAFC] border border-slate-200 rounded-xl p-4">
            <svg
              viewBox="0 0 360 250"
              className="w-full h-auto max-h-[300px] select-none"
              role="img"
              aria-label={isZh ? '半场 6 区投篮点位图' : 'Interactive 6-zone basketball half court'}
            >
              <rect x="16" y="16" width="328" height="222" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
              <path
                d="M 46 238 L 46 176 A 134 134 0 0 1 314 176 L 314 238"
                fill="none"
                stroke="#94A3B8"
                strokeWidth="2"
              />
              <rect x="128" y="132" width="104" height="106" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2" />
              <circle cx="180" cy="132" r="36" fill="none" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="4 4" />
              <line x1="154" y1="224" x2="206" y2="224" stroke="#0F172A" strokeWidth="3" />
              <circle cx="180" cy="214" r="7" fill="none" stroke="#EA580C" strokeWidth="2.5" />

              {ZONE_META.map((z) => {
                const stat = zones[z.key];
                const isSelected = activeZone === z.key;
                const pct = stat.att > 0 ? Math.round((stat.made / stat.att) * 100) : null;
                return (
                  <g key={z.key} onClick={() => setActiveZone(z.key)} className="cursor-pointer">
                    <circle
                      cx={z.x}
                      cy={z.y}
                      r={isSelected ? 27 : 23}
                      fill={isSelected ? '#EA580C' : stat.att > 0 ? '#0F172A' : '#FFFFFF'}
                      stroke={isSelected ? '#9A3412' : '#475569'}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                    />
                    <text
                      x={z.x}
                      y={z.y - 2}
                      textAnchor="middle"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="700"
                      fill={isSelected || stat.att > 0 ? '#FFFFFF' : '#0F172A'}
                    >
                      {pct !== null ? `${pct}%` : '—'}
                    </text>
                    <text
                      x={z.x}
                      y={z.y + 11}
                      textAnchor="middle"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                      fill={isSelected || stat.att > 0 ? '#E2E8F0' : '#64748B'}
                    >
                      {stat.made}/{stat.att}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="text-center text-xs text-slate-500 mt-2">
              {isZh
                ? '点击半场任意点位切换区域，点右侧“命中 / 打铁”实时记录得分效率'
                : 'Tap any zone on the court diagram, then tally Makes or Misses'}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <label className="block space-y-1 text-xs">
              <span className="text-slate-500">{isZh ? '本次投篮科目名称' : 'Shooting Drill Name'}</span>
              <input
                type="text"
                maxLength={100}
                value={drillName}
                onChange={(e) => setDrillName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              />
            </label>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">
                  {ZONE_META.find((z) => z.key === activeZone)?.[profile.language]}
                </span>
                <span className="font-mono text-xs text-slate-600 tabular-nums">
                  {zones[activeZone].made} / {zones[activeZone].att}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => recordShot(true)}
                  className="py-3 px-4 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors min-h-[48px] whitespace-nowrap"
                >
                  + {isZh ? '命中 (Make)' : 'Make'}
                </button>
                <button
                  type="button"
                  onClick={() => recordShot(false)}
                  className="py-3 px-4 text-sm font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors min-h-[48px] whitespace-nowrap"
                >
                  + {isZh ? '打铁 (Miss)' : 'Miss'}
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  disabled={shotHistory.length === 0}
                  onClick={undoShot}
                  className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 disabled:opacity-40"
                >
                  <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isZh ? '撤销上一球' : 'Undo Last'}</span>
                </button>
                <button
                  type="button"
                  disabled={totalAtt === 0}
                  onClick={() => {
                    setZones(INITIAL_ZONES);
                    setShotHistory([]);
                  }}
                  className="text-xs text-slate-500 hover:text-slate-900 disabled:opacity-40"
                >
                  {isZh ? '清空计数' : 'Reset'}
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={totalAtt === 0 || savingShots}
              onClick={handleSaveShooting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors min-h-[48px]"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>
                {savingShots
                  ? isZh
                    ? '正在保存投篮数据...'
                    : 'Saving Shots...'
                  : isZh
                  ? `保存本次 6 区投篮（${totalMade}/${totalAtt}）`
                  : `Save 6-Zone Shots (${totalMade}/${totalAtt})`}
              </span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
