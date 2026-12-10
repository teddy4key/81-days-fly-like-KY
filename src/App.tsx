import { useEffect, useState } from 'react';
import { type User } from 'firebase/auth';
import {
  Activity,
  CalendarRange,
  Cloud,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Play,
  Target,
} from 'lucide-react';
import {
  type AthleteProfile,
  type CustomGymPlanMap,
  type CustomGymPlanOverride,
  type GymDayKey,
  type MetricLog,
  type NavTab,
  type PhaseNumber,
  type RecoveryLog,
  type ShootingLog,
  type WorkoutLog,
  DEFAULT_PROFILE,
  clampNumber,
  computeRecommendedSprintCap,
  getGymPlanKey,
} from './types';
import {
  addMetricLogCloud,
  addRecoveryLogCloud,
  addShootingLogCloud,
  addWorkoutLogCloud,
  deleteCustomGymPlanCloud,
  deleteUserLogCloud,
  ensureAndLoadProfile,
  loadAllUserLogs,
  saveCustomGymPlanCloud,
  saveProfileCloud,
  signInWithGoogle,
  signOutUser,
  subscribeAuth,
} from './firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OverviewView } from './components/OverviewView';
import { GymPlanView } from './components/GymPlanView';
import { GymSessionView, type WorkoutFeedbackPayload } from './components/GymSessionView';
import { CourtHubView } from './components/CourtHubView';
import { ProgressRehabView } from './components/ProgressRehabView';

const STORAGE_KEYS = {
  profile: 'rimline_profile_v1',
  workouts: 'rimline_workouts_v1',
  shooting: 'rimline_shooting_v1',
  metrics: 'rimline_metrics_v1',
  recovery: 'rimline_recovery_v1',
  customGymPlans: 'rimline_custom_gym_plans_v1',
};

const SEED_WORKOUTS: WorkoutLog[] = [
  {
    id: 'baseline_2026_12_10',
    ownerId: 'local_athlete',
    date: '2026-12-10',
    weekNumber: 1,
    dayKey: 'thu',
    sessionTitle: '[健身房] 下肢最大肌力日（IMG_6581 波浪第 1 次：110 kg 3×3）',
    completedSets: 3,
    totalSets: 3,
    durationMin: 65,
    rpe: 8.5,
    painScore: 1,
    topLoadKg: 110,
    notes: '[e1RM:122.3] [STR:3] · 12.10 初始基准已完成，下周二 12.15 切入波浪第 2 次 105 kg 4×4。',
  },
];

const SEED_METRICS: MetricLog[] = [
  {
    id: 'baseline_metric_2026_12_10',
    ownerId: 'local_athlete',
    date: '2026-12-10',
    bodyWeightKg: 77,
    touchHeightCm: 306,
    takeoffType: 'oneFoot',
    squatEst1RmKg: 120,
    bench5x5Kg: 60,
    pullUpReps: 12,
    notes: '181 cm / 77 kg 起始基准（70 kg 时期历史峰值 315 cm，目标 2027.02.15 稳控 80 kg + 摸高 325 cm）',
  },
];

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues in private browsing
  }
}

function RimlineShell() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [selectedPhase, setSelectedPhase] = useState<PhaseNumber>(1);
  const [selectedGymDay, setSelectedGymDay] = useState<GymDayKey>('sat');
  const [selectedWaveIndex, setSelectedWaveIndex] = useState<number>(2);

  const [profile, setProfile] = useState<AthleteProfile>(() =>
    readLocal<AthleteProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE),
  );
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLog[]>(() =>
    readLocal<WorkoutLog[]>(STORAGE_KEYS.workouts, SEED_WORKOUTS),
  );
  const [shootingLogs, setShootingLogs] = useState<ShootingLog[]>(() =>
    readLocal<ShootingLog[]>(STORAGE_KEYS.shooting, []),
  );
  const [metricLogs, setMetricLogs] = useState<MetricLog[]>(() =>
    readLocal<MetricLog[]>(STORAGE_KEYS.metrics, SEED_METRICS),
  );
  const [recoveryLogs, setRecoveryLogs] = useState<RecoveryLog[]>(() =>
    readLocal<RecoveryLog[]>(STORAGE_KEYS.recovery, []),
  );
  const [customGymPlans, setCustomGymPlans] = useState<CustomGymPlanMap>(() =>
    readLocal<CustomGymPlanMap>(STORAGE_KEYS.customGymPlans, {}),
  );

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  useEffect(() => {
    const unsub = subscribeAuth((firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;
    const syncFromCloud = async () => {
      setSyncing(true);
      try {
        const cloudProfile = await ensureAndLoadProfile(user.uid, profile);
        const cloudLogs = await loadAllUserLogs(user.uid);
        if (cancelled) return;
        setProfile(cloudProfile);
        writeLocal(STORAGE_KEYS.profile, cloudProfile);

        if (cloudLogs.workoutLogs.length > 0) {
          setWorkoutLogs(cloudLogs.workoutLogs);
          writeLocal(STORAGE_KEYS.workouts, cloudLogs.workoutLogs);
        }
        if (cloudLogs.shootingLogs.length > 0) {
          setShootingLogs(cloudLogs.shootingLogs);
          writeLocal(STORAGE_KEYS.shooting, cloudLogs.shootingLogs);
        }
        if (cloudLogs.metricLogs.length > 0) {
          setMetricLogs(cloudLogs.metricLogs);
          writeLocal(STORAGE_KEYS.metrics, cloudLogs.metricLogs);
        }
        if (cloudLogs.recoveryLogs.length > 0) {
          setRecoveryLogs(cloudLogs.recoveryLogs);
          writeLocal(STORAGE_KEYS.recovery, cloudLogs.recoveryLogs);
        }
        if (Object.keys(cloudLogs.customGymPlans).length > 0) {
          setCustomGymPlans(cloudLogs.customGymPlans);
          writeLocal(STORAGE_KEYS.customGymPlans, cloudLogs.customGymPlans);
        }
      } catch (err) {
        console.error(err);
        showToast(profile.language === 'zh' ? '云端同步失败，已保留本地数据' : 'Cloud sync error; local data kept.');
      } finally {
        if (!cancelled) setSyncing(false);
      }
    };
    void syncFromCloud();
    return () => {
      cancelled = true;
    };
  }, [authReady, user?.uid]);

  const isZh = profile.language === 'zh';

  const updateProfile = async (patch: Partial<AthleteProfile>) => {
    const next: AthleteProfile = { ...profile, ...patch };
    setProfile(next);
    writeLocal(STORAGE_KEYS.profile, next);
    if (user) {
      try {
        await saveProfileCloud(user.uid, next);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleToggleLanguage = () => {
    void updateProfile({ language: isZh ? 'en' : 'zh' });
  };

  const handleUpdateStandingReach = async (reachCm: number) => {
    const clamped = clampNumber(Math.round(reachCm), 180, 280);
    await updateProfile({ standingReachCm: clamped });
    showToast(isZh ? `站立摸高已校准为 ${clamped} cm，摸高预测已刷新` : `Standing reach set to ${clamped} cm.`);
  };

  const handleGoogleSignIn = async () => {
    try {
      await signInWithGoogle();
      showToast(isZh ? '已登录 Google，正在同步云端档案与自定义课表' : 'Signed in with Google; syncing cloud logs.');
    } catch (err) {
      console.error(err);
      showToast(isZh ? '登录已取消或失败，您仍可继续本地使用' : 'Sign-in cancelled; local mode active.');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    showToast(isZh ? '已退出云端账号，切回本机存储模式' : 'Signed out; local mode active.');
  };

  const handleSaveCustomPlan = async (override: CustomGymPlanOverride) => {
    const next: CustomGymPlanMap = {
      ...customGymPlans,
      [override.planKey]: override,
    };
    setCustomGymPlans(next);
    writeLocal(STORAGE_KEYS.customGymPlans, next);
    if (user) {
      try {
        await saveCustomGymPlanCloud(user.uid, override);
      } catch (err) {
        console.error(err);
      }
    }
    showToast(isZh ? '当日动作调整已保存并同步至打卡页' : 'Custom gym drills saved & synced.');
  };

  const handleResetCustomPlan = async (phase: PhaseNumber, day: GymDayKey) => {
    const key = getGymPlanKey(phase, day);
    const next: CustomGymPlanMap = { ...customGymPlans };
    delete next[key];
    setCustomGymPlans(next);
    writeLocal(STORAGE_KEYS.customGymPlans, next);
    if (user) {
      try {
        await deleteCustomGymPlanCloud(user.uid, key);
      } catch (err) {
        console.error(err);
      }
    }
    showToast(isZh ? '已还原该日默认科学课表' : 'Restored default gym plan for this day.');
  };

  const handleSaveWorkout = async (
    entry: Omit<WorkoutLog, 'id' | 'ownerId'>,
    feedback?: WorkoutFeedbackPayload,
  ) => {
    if (user) {
      const created = await addWorkoutLogCloud(user.uid, entry);
      const next = [created, ...workoutLogs];
      setWorkoutLogs(next);
      writeLocal(STORAGE_KEYS.workouts, next);
    } else {
      const localEntry: WorkoutLog = {
        ...entry,
        id: `local_wk_${Date.now()}`,
        ownerId: 'local_athlete',
      };
      const next = [localEntry, ...workoutLogs];
      setWorkoutLogs(next);
      writeLocal(STORAGE_KEYS.workouts, next);
    }

    // Automatic feedback loop from Gym Check-In -> Athlete Profile & Progress/Rehab model!
    const profilePatch: Partial<AthleteProfile> = {};
    if (feedback?.est1RmKg && feedback.est1RmKg > profile.squat1RmKg) {
      profilePatch.squat1RmKg = Math.round(feedback.est1RmKg);
    }
    if (entry.painScore >= 2) {
      const safeCap = computeRecommendedSprintCap(
        profile.sprintCapPct,
        entry.painScore,
        selectedPhase,
      );
      if (safeCap !== profile.sprintCapPct) {
        profilePatch.sprintCapPct = safeCap;
      }
    }
    if (Object.keys(profilePatch).length > 0) {
      await updateProfile(profilePatch);
    }

    const isCourt = entry.sessionTitle.includes('[球场自主]');
    if (isCourt) {
      showToast(isZh ? '球场自主练打卡已保存' : 'Court session saved.');
    } else if (feedback?.est1RmKg) {
      showToast(
        isZh
          ? `打卡已保存！本课推算深蹲 1RM ≈ ${feedback.est1RmKg} kg，已反馈至「进度与康复」预测模型`
          : `Saved! Est. 1RM ≈ ${feedback.est1RmKg} kg synced to Progress projections.`,
      );
    } else {
      showToast(
        isZh
          ? '健身房打卡已保存，训练负荷与痛感已反馈至「进度与康复」'
          : 'Gym session saved & synced to Progress & Rehab.',
      );
    }
  };

  const handleSaveShooting = async (entry: Omit<ShootingLog, 'id' | 'ownerId'>) => {
    if (user) {
      const created = await addShootingLogCloud(user.uid, entry);
      const next = [created, ...shootingLogs];
      setShootingLogs(next);
      writeLocal(STORAGE_KEYS.shooting, next);
    } else {
      const localEntry: ShootingLog = {
        ...entry,
        id: `local_sh_${Date.now()}`,
        ownerId: 'local_athlete',
      };
      const next = [localEntry, ...shootingLogs];
      setShootingLogs(next);
      writeLocal(STORAGE_KEYS.shooting, next);
    }
    showToast(
      isZh
        ? `6 区投篮已保存（FG ${entry.fgPct}% · eFG ${entry.efgPct}%）`
        : `Shooting saved (${entry.fgPct}% FG · ${entry.efgPct}% eFG).`,
    );
  };

  const handleSaveMetric = async (entry: Omit<MetricLog, 'id' | 'ownerId'>) => {
    if (user) {
      const created = await addMetricLogCloud(user.uid, entry);
      const next = [created, ...metricLogs];
      setMetricLogs(next);
      writeLocal(STORAGE_KEYS.metrics, next);
    } else {
      const localEntry: MetricLog = {
        ...entry,
        id: `local_mt_${Date.now()}`,
        ownerId: 'local_athlete',
      };
      const next = [localEntry, ...metricLogs];
      setMetricLogs(next);
      writeLocal(STORAGE_KEYS.metrics, next);
    }
    await updateProfile({
      currentWeightKg: entry.bodyWeightKg,
      squat1RmKg: entry.squatEst1RmKg,
      bench5x5Kg: entry.bench5x5Kg,
      pullUpMaxReps: entry.pullUpReps,
    });
    showToast(
      isZh
        ? `测试已保存：摸高 ${entry.touchHeightCm} cm · 体重 ${entry.bodyWeightKg} kg`
        : `Test saved: ${entry.touchHeightCm} cm touch · ${entry.bodyWeightKg} kg.`,
    );
  };

  const handleSaveRecovery = async (
    entry: Omit<RecoveryLog, 'id' | 'ownerId'>,
    nextSprintCap: number,
  ) => {
    if (user) {
      const created = await addRecoveryLogCloud(user.uid, entry);
      const next = [created, ...recoveryLogs];
      setRecoveryLogs(next);
      writeLocal(STORAGE_KEYS.recovery, next);
    } else {
      const localEntry: RecoveryLog = {
        ...entry,
        id: `local_rc_${Date.now()}`,
        ownerId: 'local_athlete',
      };
      const next = [localEntry, ...recoveryLogs];
      setRecoveryLogs(next);
      writeLocal(STORAGE_KEYS.recovery, next);
    }
    await updateProfile({ sprintCapPct: nextSprintCap });
    showToast(
      isZh
        ? `恢复打卡已保存 · 当前冲刺上限更新为 ${nextSprintCap}%`
        : `Recovery logged · Sprint cap set to ${nextSprintCap}%.`,
    );
  };

  const handleDeleteLog = async (
    type: 'workoutLogs' | 'shootingLogs' | 'metricLogs' | 'recoveryLogs',
    id: string,
  ) => {
    if (user && !id.startsWith('local_') && !id.startsWith('baseline_')) {
      await deleteUserLogCloud(user.uid, type, id);
    }
    if (type === 'workoutLogs') {
      const next = workoutLogs.filter((i) => i.id !== id);
      setWorkoutLogs(next);
      writeLocal(STORAGE_KEYS.workouts, next);
    } else if (type === 'shootingLogs') {
      const next = shootingLogs.filter((i) => i.id !== id);
      setShootingLogs(next);
      writeLocal(STORAGE_KEYS.shooting, next);
    } else if (type === 'metricLogs') {
      const next = metricLogs.filter((i) => i.id !== id);
      setMetricLogs(next);
      writeLocal(STORAGE_KEYS.metrics, next);
    } else {
      const next = recoveryLogs.filter((i) => i.id !== id);
      setRecoveryLogs(next);
      writeLocal(STORAGE_KEYS.recovery, next);
    }
    showToast(isZh ? '已删除该条记录' : 'Record removed.');
  };

  const handleStartGymSession = (phase: PhaseNumber, day: GymDayKey, waveIndex?: number) => {
    setSelectedPhase(phase);
    setSelectedGymDay(day);
    if (waveIndex !== undefined) setSelectedWaveIndex(waveIndex);
    setActiveTab('gymSession');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenGymPlan = (phase: PhaseNumber, day?: GymDayKey, waveIndex?: number) => {
    setSelectedPhase(phase);
    if (day) setSelectedGymDay(day);
    if (waveIndex !== undefined) setSelectedWaveIndex(waveIndex);
    setActiveTab('gymPlan');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: { key: NavTab; zh: string; en: string; icon: typeof LayoutDashboard }[] = [
    { key: 'overview', zh: '总览', en: 'Overview', icon: LayoutDashboard },
    { key: 'gymPlan', zh: '健身房周期', en: 'Gym Plan', icon: CalendarRange },
    { key: 'gymSession', zh: '健身房打卡', en: 'Gym Log', icon: Dumbbell },
    { key: 'courtHub', zh: '篮球自主练', en: 'Court Hub', icon: Target },
    { key: 'progress', zh: '进度与康复', en: 'Progress', icon: Activity },
  ];

  const pageHeading = navItems.find((i) => i.key === activeTab)?.[profile.language] ?? 'Rimline';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      {/* Desktop Left Sidebar (248px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[248px] lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="font-display text-2xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Rimline
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label={isZh ? '主导航' : 'Primary Navigation'}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveTab(item.key);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-[#FB923C]' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
                <span>{item[profile.language]}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Athlete Baseline & Cloud Sync Controls */}
        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs font-mono text-slate-500 space-y-1 tabular-nums">
            <div className="text-slate-900 font-semibold">
              {profile.heightCm} cm · {profile.currentWeightKg.toFixed(1)} → {profile.targetWeightKg} kg
            </div>
            <div>
              {isZh ? '目标摸高' : 'Target'}: {profile.targetTouchCm} cm · 2027.02.15
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleLanguage}
              className="px-2.5 py-2 text-xs font-mono font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
            >
              {isZh ? 'EN' : '中文'}
            </button>

            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{syncing ? (isZh ? '同步中...' : 'Syncing') : isZh ? '退出云同步' : 'Sign Out'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-900 border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
              >
                <Cloud className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
                <span>{isZh ? 'Google 云同步' : 'Cloud Sync'}</span>
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-[248px] flex flex-col min-w-0">
        {/* Top Bar — single-row, compact on mobile */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden font-display text-xl font-bold text-slate-900 whitespace-nowrap shrink-0">
              Rimline
            </span>
            <span className="hidden lg:inline text-sm font-semibold text-slate-900 truncate">
              {pageHeading}
            </span>
            <span className="hidden sm:inline text-xs font-mono text-slate-400" aria-hidden="true">
              /
            </span>
            <span className="hidden sm:inline text-xs font-mono text-slate-500 truncate tabular-nums">
              {isZh
                ? `阶段 ${selectedPhase} · 1.20 前健身房与球场分离`
                : `Phase ${selectedPhase} · Gym & Court Separated`}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleLanguage}
              className="lg:hidden px-2.5 py-1.5 text-xs font-mono text-slate-700 bg-slate-100 rounded-md whitespace-nowrap shrink-0 min-h-[36px]"
            >
              {isZh ? 'EN' : '中文'}
            </button>
            <button
              type="button"
              onClick={() => handleStartGymSession(selectedPhase, selectedGymDay, selectedWaveIndex)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isZh ? '进房打卡' : 'Start Gym'}</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12">
          {activeTab === 'overview' && (
            <OverviewView
              profile={profile}
              selectedPhase={selectedPhase}
              workoutLogs={workoutLogs}
              shootingLogs={shootingLogs}
              metricLogs={metricLogs}
              recoveryLogs={recoveryLogs}
              customGymPlans={customGymPlans}
              onStartGymSession={handleStartGymSession}
              onOpenGymPlan={handleOpenGymPlan}
              onOpenCourtHub={() => {
                setActiveTab('courtHub');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenProgress={() => {
                setActiveTab('progress');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {activeTab === 'gymPlan' && (
            <GymPlanView
              profile={profile}
              selectedPhase={selectedPhase}
              selectedGymDay={selectedGymDay}
              selectedWaveIndex={selectedWaveIndex}
              workoutLogs={workoutLogs}
              customGymPlans={customGymPlans}
              onSelectPhase={setSelectedPhase}
              onSelectGymDay={setSelectedGymDay}
              onSelectWaveIndex={setSelectedWaveIndex}
              onStartGymSession={handleStartGymSession}
              onSaveCustomPlan={handleSaveCustomPlan}
              onResetCustomPlan={handleResetCustomPlan}
            />
          )}

          {activeTab === 'gymSession' && (
            <GymSessionView
              profile={profile}
              phaseNumber={selectedPhase}
              dayKey={selectedGymDay}
              waveIndex={selectedWaveIndex}
              customGymPlans={customGymPlans}
              onChangeSelection={(phase, day, waveIdx) => {
                setSelectedPhase(phase);
                setSelectedGymDay(day);
                if (waveIdx !== undefined) setSelectedWaveIndex(waveIdx);
              }}
              onSaveCustomPlan={handleSaveCustomPlan}
              onResetCustomPlan={handleResetCustomPlan}
              onSaveWorkout={handleSaveWorkout}
            />
          )}

          {activeTab === 'courtHub' && (
            <CourtHubView
              profile={profile}
              selectedPhase={selectedPhase}
              workoutLogs={workoutLogs}
              onSaveCourtWorkout={(log) => handleSaveWorkout(log)}
              onSaveShooting={handleSaveShooting}
            />
          )}

          {activeTab === 'progress' && (
            <ProgressRehabView
              profile={profile}
              selectedPhase={selectedPhase}
              workoutLogs={workoutLogs}
              shootingLogs={shootingLogs}
              metricLogs={metricLogs}
              recoveryLogs={recoveryLogs}
              customGymPlans={customGymPlans}
              onUpdateStandingReach={handleUpdateStandingReach}
              onSaveMetric={handleSaveMetric}
              onSaveRecovery={handleSaveRecovery}
              onDeleteLog={handleDeleteLog}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Navigation (h-14 = 56px) */}
      <nav
        aria-label={isZh ? '移动端底部导航' : 'Mobile Navigation'}
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setActiveTab(item.key);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-[#EA580C]' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span className="text-[10px] font-medium whitespace-nowrap">
                {item[profile.language]}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Subtle Toast Confirmation */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-18 lg:bottom-6 right-4 lg:right-6 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg max-w-sm"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RimlineShell />
    </ErrorBoundary>
  );
}
